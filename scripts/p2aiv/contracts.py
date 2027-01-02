"""Check real TLS API and MySQL contracts with disposable synthetic users."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import contextlib
from datetime import datetime, timezone
from http.cookies import SimpleCookie
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import secrets
import ssl
import struct
import subprocess
import time
import urllib.parse
import zlib

from sandbox import ADDRESSES, CONTROL, HOST, HTTPS, WRONG_HOST


MOBILE = "/api/v1/auth/mobile/"
WEB = "/api/v1/auth/"
ME = "/api/v1/users/me"
MAIL_SEND = "/api/v1/email/send/signup"
VERIFY = "/api/v1/email/verify"
ME_FIELDS = {"userId", "nickname", "role", "certificated", "profileUrl", "email", "introduce"}
NOTIFICATIONS = "/api/v1/notifications"


def expect(response, status, code=None):
    actual, _, data = response
    actual_code = data.get("code") if isinstance(data, dict) else None
    if status != actual or (code is not None and code != actual_code):
        safe_code = actual_code if isinstance(actual_code, str) and re.fullmatch("[A-Z]+_[A-Z0-9_]+", actual_code) else None
        raise AssertionError(f"expected {status}/{code}, received {actual}/{safe_code}")
    return data


class Sandbox:
    def __init__(self, run_dir):
        self.path = Path(run_dir).resolve(strict=True)
        if not (self.path / "ready").exists() or (self.path / "stop").exists():
            raise RuntimeError("Start the isolated sandbox first.")
        self.tls = ssl.create_default_context(cafile=self.path / "ca.pem")
        self.key = (self.path / "control.key").read_text(encoding="ascii")
        self.mysql = Path(os.environ["ProgramFiles"]) / "MySQL/MySQL Server 8.0/bin/mysql.exe"
        self.tag = secrets.token_hex(4)

    @staticmethod
    def send(connection, method, path, payload, headers):
        if payload is not None:
            headers["Content-Type"] = "application/json"
        with contextlib.closing(connection) as conn:
            conn.request(method, path, None if payload is None else json.dumps(payload), headers)
            response = conn.getresponse()
            data = response.read()
            return response.status, response.headers, json.loads(data) if data else None

    def request(self, path, payload=None, bearer=None, cookie=None, method=None):
        headers = {}
        if bearer:
            headers["Authorization"] = "Bearer " + bearer
        if cookie:
            headers["Cookie"] = cookie
        return self.send(http.client.HTTPSConnection(HOST, HTTPS, context=self.tls, timeout=8),
                         method or ("POST" if payload is not None else "GET"), path, payload, headers)

    def control(self, path, data=None):
        return expect(self.send(http.client.HTTPConnection(HOST, CONTROL, timeout=3),
                                "GET" if data is None else "POST", path, data,
                                {"Authorization": "Bearer " + self.key}), 200)

    def sql(self, statement):
        run = subprocess.run([self.mysql, f"--defaults-file={self.path / 'client.cnf'}", "--database=linub_verify",
                              "--batch", "--skip-column-names"], input=statement, text=True, encoding="utf-8",
                             capture_output=True, timeout=10)
        if run.returncode:
            raise AssertionError("isolated SQL failed")
        return run.stdout.strip()

    def account(self, label):
        address = f"{label}-{self.tag}@linub-test.invalid"
        assert ADDRESSES.fullmatch(address)
        nickname = f"Linub {label.replace('-', ' ').title()}"[:20]
        return {"email": address, "nickname": nickname, "password": "Linub9" + secrets.token_hex(4) + "!"}

    def inbox(self, address):
        return self.control("/inbox?" + urllib.parse.urlencode({"recipient": address}))

    def await_code(self, address, previous=0):
        for _ in range(24):
            codes = self.inbox(address)["codes"]
            if len(codes) > previous:
                return codes[-1]
            time.sleep(0.25)
        raise AssertionError("no new verification message received")

    def proof(self, account):
        address = account["email"]
        previous = len(self.inbox(address)["codes"])
        expect(self.request(MAIL_SEND, {"email": address}), 200)
        return self.await_code(address, previous)

    def verify(self, account, code):
        return self.request(VERIFY, {"email": account["email"], "code": code, "purpose": "REGISTER"})

    def registration(self, account):
        code = self.proof(account)
        expect(self.verify(account, code), 200)
        return dict(account, confirmPassword=account["password"], verificationCode=code)

    def register(self, account):
        response = self.request(MOBILE + "signup", self.registration(account))
        assert expect(response, 201) is None, "signup unexpectedly returned a body"
        self.no_store(response)
        return self.user_id(account)

    def user_id(self, account):
        return int(self.sql(f"SELECT id FROM user WHERE email='{account['email']}'"))

    def login(self, account):
        return self.request(MOBILE + "login", {key: account[key] for key in ("email", "password")})

    @staticmethod
    def no_store(response):
        assert response[1].get("Cache-Control") == "no-store" and "Set-Cookie" not in response[1]

    def session(self, account):
        response = self.login(account)
        pair = expect(response, 200)
        self.no_store(response)
        assert set(pair) == {"accessToken", "refreshToken", "accessExpiresAt", "refreshExpiresAt"}
        assert re.fullmatch("[A-Za-z0-9_-]{43}", pair["refreshToken"])
        assert pair["accessExpiresAt"].endswith("Z") and pair["refreshExpiresAt"].endswith("Z")
        assert datetime.fromisoformat(pair["accessExpiresAt"]) < datetime.fromisoformat(pair["refreshExpiresAt"])
        return pair

    def refresh(self, pair):
        return self.request(MOBILE + "refresh", {"refreshToken": pair["refreshToken"]})

    def revoke(self, pair):
        return self.request(MOBILE + "logout", {"refreshToken": pair["refreshToken"]})

    def sid(self, pair):
        digest = hashlib.sha256(pair["refreshToken"].encode("ascii")).hexdigest()
        session = self.sql(f"SELECT session_id FROM mobile_refresh_credential WHERE digest='{digest}'")
        assert re.fullmatch("[a-f0-9-]{36}", session), "stored refresh digest lookup failed"
        return session

    def state(self, session):
        return self.sql(f"SELECT status, revoked_at IS NOT NULL FROM mobile_auth_session WHERE session_id='{session}'")

    def seed(self):
        file = self.path / "accounts.json"
        if file.exists():
            return json.loads(file.read_text(encoding="utf-8"))
        accounts = {name: self.account(name) for name in
                    ("a", "b", "inactive", "banned", "withdrawn", "admin", "missing")}
        for name in ("a", "b", "inactive", "banned", "withdrawn", "admin"):
            self.register(accounts[name])
        for name, status in (("inactive", "INACTIVE"), ("banned", "BAN"), ("withdrawn", "WITHDRAWN")):
            self.sql(f"UPDATE user SET status='{status}' WHERE id={self.user_id(accounts[name])}")
        self.sql(f"UPDATE user SET role='ADMIN' WHERE id={self.user_id(accounts['admin'])}")
        self.sql(f"UPDATE user SET certificated=1 WHERE id={self.user_id(accounts['a'])}")
        self.set_public_avatar(accounts["a"])
        file.write_text(json.dumps(accounts), encoding="utf-8")
        return accounts

    def set_public_avatar(self, account):
        directory = self.path / "public/profile"
        directory.mkdir(exist_ok=True)

        def chunk(kind, data):
            return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

        header = struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)
        pixels = zlib.compress(b"\0\x0f\x76\x6e")
        (directory / "p2aiv-a.png").write_bytes(
            b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", pixels) + chunk(b"IEND", b""))
        self.sql(f"UPDATE user SET profile_url='/images/profile/p2aiv-a.png' WHERE id={self.user_id(account)}")


def tls_limits(s):
    for port, context in ((WRONG_HOST, s.tls), (HTTPS, ssl.create_default_context())):
        try:
            with contextlib.closing(http.client.HTTPSConnection(HOST, port, context=context, timeout=4)) as conn:
                conn.request("GET", ME)
        except ssl.SSLCertVerificationError:
            continue
        raise AssertionError("wrong-host or untrusted chain was accepted")


def login_and_roles(s, accounts):
    expect(s.login(dict(accounts["a"], email="invalid")), 400, "GLOBAL_002")
    for key in ("missing", "inactive", "banned", "withdrawn", "admin"):
        expect(s.login(accounts[key]), 401, "MOBILE_AUTH_001")
    expect(s.login(dict(accounts["a"], password=secrets.token_hex(8))), 401, "MOBILE_AUTH_001")
    a, b = (s.session(accounts[key]) for key in ("a", "b"))
    user = expect(s.request(ME, bearer=a["accessToken"]), 200)
    assert set(user) == ME_FIELDS and user["userId"] == s.user_id(accounts["a"]) and user["certificated"] is True
    assert expect(s.request(ME, bearer=b["accessToken"]), 200)["certificated"] is False
    assert s.sql(f"SELECT COUNT(*) FROM mobile_refresh_credential WHERE session_id='{s.sid(a)}' AND LENGTH(digest)=64") == "1"
    expect(s.revoke(a), 204)
    expect(s.revoke(b), 204)


def email_edges(s):
    account = s.account("mail-edge")
    current = s.proof(account)
    wrong = "000000"
    for index in range(5):
        expect(s.verify(account, wrong), 400, "EMAIL_003" if index < 4 else "EMAIL_005")
    assert s.sql(f"SELECT MAX(verify_cnt) FROM email WHERE email='{account['email']}'") == "5"
    expect(s.verify(account, current), 400, "EMAIL_005")
    resent = s.proof(account)
    if current == resent:
        resent = s.proof(account)
    assert current != resent
    expect(s.verify(account, current), 400, "EMAIL_003")
    expect(s.verify(account, resent), 200)
    payload = dict(account, confirmPassword=account["password"], verificationCode=resent)
    expect(s.request(MOBILE + "signup", dict(payload, password="abcdefgh")), 400, "GLOBAL_002")
    mismatch = s.request(MOBILE + "signup", dict(payload, confirmPassword="anotherone"))
    expect(mismatch, 400)
    changed = s.account("changed")
    s.proof(changed)
    expect(s.request(MOBILE + "signup", dict(payload, email=changed["email"])), 400, "EMAIL_009")
    expect(s.request(MOBILE + "signup", payload), 201)
    expect(s.request(MOBILE + "signup", payload), 400, "EMAIL_010")
    expect(s.request(MAIL_SEND, {"email": account["email"]}), 409, "EMAIL_008")
    assert s.sql(f"SELECT COUNT(*) FROM email WHERE email='{account['email']}' AND consumed_at IS NOT NULL") == "1"
    for phase in ("verify", "proof"):
        expired = s.account("expire-" + phase)
        code = s.proof(expired)
        if phase == "proof":
            expect(s.verify(expired, code), 200)
        s.sql(f"UPDATE email SET expired_at='2000-01-01 00:00:00' WHERE email='{expired['email']}'")
        outcome = s.verify(expired, code) if phase == "verify" else s.request(
            MOBILE + "signup", dict(expired, confirmPassword=expired["password"], verificationCode=code))
        expect(outcome, 400, "EMAIL_007")
    conflict = s.registration(s.account("conflict"))
    s.sql(f"CREATE TRIGGER p2aiv_duplicate BEFORE INSERT ON user FOR EACH ROW SET NEW.email='{account['email']}'")
    try:
        expect(s.request(MOBILE + "signup", conflict), 409, "USER_004")
    finally:
        s.sql("DROP TRIGGER p2aiv_duplicate")
    assert s.sql(f"SELECT COUNT(*) FROM email WHERE email='{conflict['email']}' AND consumed_at IS NULL") == "1"


def rotation_and_reuse(s):
    account = s.account("rotation")
    s.register(account)
    initial = s.session(account)
    session = s.sid(initial)
    reply = s.refresh(initial)
    successor = expect(reply, 200)
    s.no_store(reply)
    assert s.sid(successor) == session and successor["refreshToken"] != initial["refreshToken"]
    assert s.sql(f"SELECT COUNT(*),SUM(consumed_at IS NOT NULL) FROM mobile_refresh_credential WHERE session_id='{session}'") == "2\t1"
    expect(s.refresh(initial), 401, "MOBILE_AUTH_002")
    assert s.state(session) == "REVOKED\t1"
    expect(s.refresh(successor), 401, "MOBILE_AUTH_002")
    expect(s.request(ME, bearer=successor["accessToken"]), 401)


def expiry_and_cap(s):
    account = s.account("lifetime")
    s.register(account)
    for column in ("idle_expires_at", "absolute_expires_at"):
        pair = s.session(account)
        sid = s.sid(pair)
        s.sql(f"UPDATE mobile_auth_session SET {column}='2000-01-01 00:00:00' WHERE session_id='{sid}'")
        expect(s.request(ME, bearer=pair["accessToken"]), 401)
        expect(s.refresh(pair), 401, "MOBILE_AUTH_002")
        expect(s.revoke(pair), 204)
    initial = s.session(account)
    first = s.sid(initial)
    s.sql(f"UPDATE mobile_auth_session SET last_rotated_at=last_rotated_at-INTERVAL 1 DAY WHERE session_id='{first}'")
    pairs = [initial, *(s.session(account) for _ in range(5))]
    assert s.state(first) == "REVOKED\t1"
    assert s.sql(f"SELECT COUNT(*) FROM mobile_auth_session WHERE status='ACTIVE' AND user={s.user_id(account)}") == "5"
    expect(s.request(ME, bearer=pairs[0]["accessToken"]), 401)
    expect(s.refresh(pairs[0]), 401, "MOBILE_AUTH_002")
    expect(s.request(ME, bearer=pairs[1]["accessToken"]), 200)
    expect(s.request(ME, bearer=pairs[-1]["accessToken"]), 200)


def expired_access(s, pair, until):
    pause = (until - datetime.now(timezone.utc)).total_seconds()
    if pause > 0:
        time.sleep(pause + 2)
    expect(s.request(ME, bearer=pair["accessToken"]), 401)
    expect(s.refresh(pair), 200)


def web_and_boundaries(s):
    account = s.account("web")
    payload = s.registration(account)
    signup = s.request(WEB + "signup", {key: value for key, value in payload.items() if key != "verificationCode"})
    expect(signup, 200)
    assert "Set-Cookie" in signup[1]
    web = s.request(WEB + "login", {key: account[key] for key in ("email", "password")})
    web_access = expect(web, 200)["token"]
    jar = SimpleCookie()
    jar.load(web[1]["Set-Cookie"])
    value = jar["refresh_token"]
    assert value["secure"] and value["httponly"] and value["samesite"] == "None" and value["path"] == "/"
    cookie = "refresh_token=" + value.value
    expect(s.request(ME, bearer=web_access), 200)
    expect(s.request(WEB + "reissue", {}, cookie=cookie), 200)
    pair = s.session(account)
    assert expect(s.request(ME, bearer=pair["accessToken"]), 200)["email"] == account["email"]
    expect(s.request("/api/v1/admin/certifications/requests/all", bearer=pair["accessToken"]), 403)
    expect(s.request(WEB + "logout", {}, bearer=pair["accessToken"]), 403)
    expect(s.request(WEB + "reissue", {}, bearer=pair["accessToken"], cookie=cookie), 403)
    expect(s.refresh({"refreshToken": value.value}), 400, "GLOBAL_002")
    expect(s.request(ME, bearer=pair["refreshToken"]), 401)
    expect(s.request(ME, bearer=pair["accessToken"] + "invalid"), 401)
    anon = s.request(ME)
    expect(anon, 401)
    assert anon[1].get("WWW-Authenticate") == "Bearer"
    expect(s.request("/api/v1/media/private/certification/1"), 401)
    expect(s.request(WEB + "reissue", {}, cookie=cookie), 200)
    expect(s.revoke(pair), 204)
    expect(s.request(ME, bearer=pair["accessToken"]), 401)
    expect(s.refresh(pair), 401, "MOBILE_AUTH_002")
    expect(s.request(ME, bearer=web_access), 200)
    expect(s.request(WEB + "reissue", {}, cookie=cookie), 200)
    pair = s.session(account)
    logged_out = s.request(WEB + "logout", {}, bearer=web_access)
    expect(logged_out, 200)
    cleared = SimpleCookie()
    cleared.load(logged_out[1]["Set-Cookie"])
    assert cleared["refresh_token"]["max-age"] == "0"
    expect(s.request(ME, bearer=pair["accessToken"]), 200)
    s.sql(f"UPDATE user SET status='INACTIVE' WHERE id={s.user_id(account)}")
    expect(s.request(ME, bearer=pair["accessToken"]), 401)
    assert s.state(s.sid(pair)) == "ACTIVE\t0"
    expect(s.refresh(pair), 401, "MOBILE_AUTH_002")
    assert s.state(s.sid(pair)) == "REVOKED\t1"


def notification_ownership(s, accounts):
    owner = s.user_id(accounts["a"])
    key = s.sql("INSERT INTO notification (user, type, title, content, is_read, created_at, updated_at) "
                f"VALUES ({owner}, 'SYSTEM', 'Local verification', 'Synthetic only', 0, NOW(), NOW()); SELECT LAST_INSERT_ID();")
    route = f"{NOTIFICATIONS}/read/{int(key)}"
    a, b = (s.session(accounts[name]) for name in ("a", "b"))
    expect(s.request(route, bearer=b["accessToken"], method="PATCH"), 403, "NOT_002")
    assert s.sql(f"SELECT is_read+0 FROM notification WHERE id={key}") == "0"
    expect(s.request(route, bearer=a["accessToken"], method="PATCH"), 200)
    assert s.sql(f"SELECT is_read+0 FROM notification WHERE id={key}") == "1"
    for pair in (a, b):
        expect(s.revoke(pair), 204)


def case(label, action):
    try:
        action()
        print(f"PASS {label}", flush=True)
        return True
    except Exception as err:
        detail = str(err) if isinstance(err, AssertionError) else type(err).__name__
        print(f"FAIL {label} {detail}", flush=True)
        return False


def run(s, only_seed=False):
    accounts = s.seed()
    print("PASS synthetic accounts and SMTP deliveries ready", flush=True)
    if only_seed:
        return True
    expiry_account = s.account("access-expiry")
    s.register(expiry_account)
    access = s.session(expiry_account)
    until = datetime.fromisoformat(access["accessExpiresAt"])
    with ThreadPoolExecutor(max_workers=1) as pool:
        expiry = pool.submit(case, "real access expires, refresh still succeeds", lambda: expired_access(s, access, until))
        results = [case(label, action) for label, action in (
            ("trusted loopback API rejects wrong SAN and an untrusted chain", lambda: tls_limits(s)),
            ("login, DTO, digest, certification and login denial contracts", lambda: login_and_roles(s, accounts)),
            ("SMTP code limits, expiry, resend, proof consumption and signup conflict", lambda: email_edges(s)),
            ("refresh commits exactly one successor and consumed credential revokes session", lambda: rotation_and_reuse(s)),
            ("idle, absolute expiry and five-session policy", lambda: expiry_and_cap(s)),
            ("web signup, cookie, reissue, logout and mobile boundaries", lambda: web_and_boundaries(s)),
            ("notification ownership and transaction state", lambda: notification_ownership(s, accounts)),
        )]
        return all([*results, expiry.result()])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_dir", type=Path)
    parser.add_argument("--seed-only", action="store_true")
    args = parser.parse_args()
    raise SystemExit(0 if run(Sandbox(args.run_dir), args.seed_only) else 1)
