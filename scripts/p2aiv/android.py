"""Drive the isolated API 37 Android app without emitting UI trees or credentials."""

import argparse
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import time
from xml.etree import ElementTree

from contracts import MAIL_SEND, ME, MOBILE, Sandbox, case, expect


PACKAGE = "dev.linub.p2aiv"
ADB_PORT = "5038"
SERIAL = "emulator-5554"
DEEPLINK = ("exp+linub-app://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8083"
            "&__expo_disable_onboarding=1&__expo_disable_fab=1&__expo_disable_auto_launch=1")
SECRET_PATTERN = re.compile(r"[\x20-\x7e]{1,254}")


class Android:
    def __init__(self, sandbox):
        self.s = sandbox
        self.adb = Path(os.environ["LOCALAPPDATA"]) / "Android/Sdk/platform-tools/adb.exe"
        self.accounts = self.s.seed()
        assert self.shell("getprop ro.build.version.sdk").strip() == "37", "expected owned API 37 emulator"
        assert self.shell("pm path " + PACKAGE).startswith("package:"), "isolated APK is missing"

    def call(self, *args, timeout=15):
        result = subprocess.run([self.adb, "-P", ADB_PORT, "-s", SERIAL, *args],
                                capture_output=True, timeout=timeout)
        if result.returncode:
            raise AssertionError("ADB operation failed")
        return result.stdout.decode("utf-8", "replace").strip()

    def shell(self, command):
        return self.call("shell", command)

    def nodes(self):
        # The on-device temp file is removed as part of the same command. Never print the tree.
        path = "/data/local/tmp/linub-p2aiv-window.xml"
        output = self.shell(f"uiautomator dump {path} >/dev/null && cat {path}; rm -f {path}")
        try:
            return list(ElementTree.fromstring(output).iter("node"))
        except ElementTree.ParseError:
            return []

    @staticmethod
    def find(nodes, key):
        for node in nodes:
            values = [node.get("resource-id", ""), node.get("text", ""), node.get("content-desc", "")]
            if any(value == key or value.endswith(":id/" + key) for value in values) and Android.bounds(node):
                return node
        return None

    @staticmethod
    def bounds(node):
        values = [int(n) for n in re.findall(r"\d+", node.get("bounds", ""))]
        if len(values) == 4 and values[2] > values[0] and values[3] > values[1]:
            return values
        return []

    def seek(self, key, seconds=18):
        deadline = time.monotonic() + seconds
        while time.monotonic() < deadline:
            nodes = self.nodes()
            match = self.find(nodes, key)
            if match is not None:
                return match
            permission = next((entry for entry in nodes if re.fullmatch(
                r"com\.android\.permissioncontroller:id/permission_deny(?:_and_dont_ask_again)?_button",
                entry.get("resource-id", ""))), None)
            if permission is not None:
                self.touch(permission)
            time.sleep(0.12)
        label = "synthetic email text" if "@" in key else key
        raise AssertionError(f"missing UI element {label}")

    def key(self, code):
        self.shell(f"input keyevent {code}")

    def touch(self, node):
        left, top, right, bottom = self.bounds(node)
        self.shell(f"input tap {(left + right) // 2} {(top + bottom) // 2}")

    def drag(self, down):
        y1, y2 = (520, 1720) if down else (1720, 520)
        self.shell(f"input swipe 570 {y1} 570 {y2} 450")

    def tap(self, key, scroll=False):
        self.touch(self.element(key, scroll))

    def element(self, key, scroll=False):
        if scroll:
            for _ in range(5):
                node = self.find(self.nodes(), key)
                if node is not None:
                    return node
                self.drag(False)
        return self.seek(key)

    def fill(self, key, value, replace=False, scroll=False):
        assert SECRET_PATTERN.fullmatch(value), "only local ASCII test data is accepted"
        self.tap(key, scroll)
        if replace:
            self.key(123)
            self.shell("input keyevent " + " ".join(["67"] * 80))
        self.shell("input text " + shlex.quote(value.replace(" ", "%s")))

    def text(self, key):
        return self.seek(key).get("text", "")

    def assert_text(self, key, expected):
        assert self.text(key) == expected, f"unexpected value in {key}"

    def launch(self, restart=False, deep=True):
        if restart:
            self.shell("am force-stop " + PACKAGE)
        if deep:
            self.shell("am start -W -a android.intent.action.VIEW -d " + shlex.quote(DEEPLINK) + " " + PACKAGE)
        else:
            self.shell("am start -W -a android.intent.action.MAIN -f 0x30020000 -n " + PACKAGE + "/.MainActivity")

    def profile(self, account):
        self.tap("tab-account")
        self.assert_text("member-name", account["nickname"])

    def login(self, account, destination="tab-account", open_form=True):
        if open_form:
            self.tap(destination)
            nodes = self.nodes()
            label = "다시 로그인" if self.find(nodes, "다시 로그인") is not None else "로그인"
            self.tap(label)
        self.fill("login-email", account["email"], replace=True)
        assert self.text("login-email") == account["email"], "the input did not receive the synthetic email"
        self.fill("login-password", account["password"], replace=True)
        self.key(66)

    def logout(self):
        self.tap("tab-account")
        self.tap("로그아웃")
        self.seek("로그아웃할까요?")
        self.tap("로그아웃")
        self.seek("로그인이 필요해요")

    def secure(self, expected):
        self.tap("p2aiv-open")
        self.tap("p2aiv-secure")
        self.seek(f"storage {expected} fixture=empty")
        self.tap("p2aiv-close")

    def rule(self, path, mode, method="GET", tag="", **options):
        self.s.control("/rule", dict(options, path=path, mode=mode, method=method, tag=tag))

    def events(self, path, method=None, tag=None):
        return [data for data in self.s.control("/events") if data["path"] == path
                and (method is None or data["method"] == method) and (tag is None or data["tag"] == tag)]

    def wait_events(self, path, size, method=None, tag=None, seconds=18):
        deadline = time.monotonic() + seconds
        while time.monotonic() < deadline:
            events = [event for event in self.events(path, method, tag) if "status" in event]
            if len(events) >= size:
                return events
            time.sleep(0.15)
        raise AssertionError(f"expected {size} events for {path}")

    def metadata_session(self, account):
        user = self.s.user_id(account)
        sid = self.s.sql(f"SELECT session_id FROM mobile_auth_session WHERE user={user} ORDER BY issued_at DESC LIMIT 1")
        assert re.fullmatch("[a-f0-9-]{36}", sid)
        return sid

    def latest_credential_counts(self, sid):
        return tuple(int(value) for value in self.s.sql(
            f"SELECT COUNT(*),SUM(consumed_at IS NOT NULL) FROM mobile_refresh_credential WHERE session_id='{sid}'"
        ).split())


def observe(ui):
    nodes = ui.nodes()
    known = ("home-screen", "tab-account", "tab-exam", "tab-community", "login-screen", "signup-screen",
             "p2aiv-open", "p2aiv-state", "p2aiv-result", "member-profile-screen", "member-name",
             "permission_deny_button")
    print("visible IDs", " ".join(key for key in known if ui.find(nodes, key) is not None), flush=True)
    for key in ("p2aiv-state", "p2aiv-result"):
        node = ui.find(nodes, key)
        if node is not None:
            value = node.get("text", "")
            if re.fullmatch(r"[a-z0-9 =-]{0,90}", value):
                print(value, flush=True)


def login_errors(ui):
    ui.s.control("/reset", {})
    if ui.find(ui.nodes(), "login-screen") is None:
        ui.seek("tab-account", 45)
        ui.tap("tab-account")
        ui.seek("로그인이 필요해요")
        ui.tap("로그인")
    ui.login(dict(ui.accounts["a"], email="bad"), open_form=False)
    ui.seek("이메일 형식을 확인해 주세요.")
    assert not ui.events(MOBILE + "login")
    for name in ("missing", "inactive", "banned", "withdrawn", "admin"):
        ui.login(ui.accounts[name], open_form=False)
        ui.seek("이메일 또는 비밀번호를 확인해 주세요.")
    ui.login(dict(ui.accounts["a"], password="IncorrectStaging9!"), open_form=False)
    ui.seek("이메일 또는 비밀번호를 확인해 주세요.")
    assert [event["status"] for event in ui.wait_events(MOBILE + "login", 6)] == [401] * 6
    assert not ui.events(ME)
    for mode, message in (("disconnect", "연결 상태를 확인한 뒤 다시 로그인해 주세요."),
                          ("fail", "서비스가 일시적으로 응답하지 않아요. 잠시 후 다시 시도해 주세요."),
                          ("drop-committed", "연결 상태를 확인한 뒤 다시 로그인해 주세요.")):
        ui.rule(MOBILE + "login", mode, "POST")
        count = len(ui.events(MOBILE + "login"))
        ui.login(ui.accounts["a"], open_form=False)
        ui.seek(message)
        events = ui.wait_events(MOBILE + "login", count + 1)
        assert len(events) == count + 1
        if mode == "drop-committed":
            assert events[-1]["status"] == 200
    ui.key(4)


def login_verified(ui):
    ui.s.control("/reset", {})
    ui.login(ui.accounts["a"], "tab-exam")
    ui.seek("자유 문제 풀이와 모의시험을 준비하고 있어요.")
    ui.profile(ui.accounts["a"])
    ui.assert_text("member-certification", "자격증 인증 완료")
    ui.tap("프로필 상세")
    ui.seek("member-profile-screen")
    ui.seek(ui.accounts["a"]["email"])
    ui.key(4)
    ui.secure("ready")
    login = ui.wait_events(MOBILE + "login", 1)[0]
    me = ui.wait_events(ME, 1)[0]
    assert login["status"] == 200 and login["no_store"] and not login["set_cookie"]
    assert not login["bearer"] and not login["cookie"] and me["status"] == 200 and me["bearer"] and not me["cookie"]
    assert ui.latest_credential_counts(ui.metadata_session(ui.accounts["a"])) == (1, 0)


def open_signup(ui):
    ui.tap("tab-account")
    ui.tap("회원가입")
    ui.seek("signup-screen")


def signup(ui, lose=False):
    ui.s.control("/reset", {})
    account = ui.s.account("loss" if lose else "new")
    open_signup(ui)
    ui.fill("signup-email", account["email"])
    if lose:
        ui.rule(MAIL_SEND, "drop-committed", "POST")
    ui.key(4)
    ui.tap("signup-send")
    code = ui.s.await_code(account["email"])
    if lose:
        ui.seek("발송 결과를 확인할 수 없어요. 받은 메일함을 확인하거나 코드를 다시 발송해 주세요.")
        assert len(ui.wait_events(MAIL_SEND, 1)) == 1
    else:
        ui.fill("signup-code", "000000")
        ui.key(4)
        ui.tap("signup-verify")
        ui.seek("이메일에 받은 코드와 일치하지 않아요.")
        ui.tap("signup-send")
        code = ui.s.await_code(account["email"], 1)
    ui.fill("signup-code", code, replace=True)
    ui.key(4)
    ui.tap("signup-verify")
    ui.seek("이메일을 확인했어요.")
    ui.fill("signup-nickname", account["nickname"], scroll=True)
    ui.key(66)
    if not lose:
        ui.shell("input text short")
        ui.key(66)
        ui.shell("input text mismatch")
        ui.key(4)
        ui.tap("signup-submit", scroll=True)
        assert not ui.events(MOBILE + "signup")
        for _ in range(4):
            if ui.find(ui.nodes(), "signup-password") is not None:
                break
            ui.drag(True)
    ui.fill("signup-password", account["password"], replace=not lose, scroll=True)
    ui.key(66)
    ui.fill("signup-confirm", account["password"], replace=not lose, scroll=True)
    ui.key(4)
    if not lose:
        ui.tap("signup-submit", scroll=True)
        assert not ui.events(MOBILE + "signup")
        for _ in range(3):
            ui.drag(True)
            if ui.find(ui.nodes(), "이용약관 보기") is not None:
                break
        for document in ("이용약관 보기", "개인정보처리방침 보기"):
            ui.tap(document, scroll=True)
            ui.seek("signup-policy")
            ui.key(4)
    ui.tap("signup-agree-terms", scroll=True)
    ui.tap("signup-agree-privacy", scroll=True)
    if lose:
        ui.rule(MOBILE + "signup", "drop-committed", "POST")
    ui.tap("signup-submit", scroll=True)
    if lose:
        ui.seek("가입 결과를 확인할 수 없어요. 가입이 완료되었을 수 있으니 먼저 로그인해 보세요.")
        ui.tap("로그인 확인하기", scroll=True)
    ui.seek("login-screen")
    assert not ui.events(MOBILE + "login") and not ui.events(ME)
    events = ui.wait_events(MOBILE + "signup", 1)
    assert len(events) == 1 and events[0]["status"] == 201 and events[0]["no_store"]
    assert not events[0]["set_cookie"] and not events[0]["bearer"] and not events[0]["cookie"]
    address = account["email"]
    assert ui.s.sql(f"SELECT COUNT(*) FROM email WHERE email='{address}' AND consumed_at IS NOT NULL") == "1"
    uid = ui.s.user_id(account)
    assert ui.s.sql(f"SELECT COUNT(*) FROM mobile_auth_session WHERE user={uid}") == "0"
    ui.login(account, open_form=False)
    ui.profile(account)
    ui.logout()


def signup_email_errors(ui):
    ui.s.control("/reset", {})
    open_signup(ui)
    ui.fill("signup-email", ui.accounts["a"]["email"])
    ui.key(4)
    ui.tap("signup-send")
    ui.seek("이미 가입한 이메일이에요.")
    assert ui.wait_events(MAIL_SEND, 1)[0]["status"] == 409

    account = ui.s.account("ui-edges")
    ui.fill("signup-email", account["email"], replace=True)
    ui.key(4)
    ui.tap("signup-send")
    code = ui.s.await_code(account["email"])
    ui.fill("signup-code", "000000")
    ui.key(4)
    for attempt in range(5):
        ui.tap("signup-verify")
        ui.wait_events("/api/v1/email/verify", attempt + 1)
        message = "코드 확인 횟수를 초과했어요. 새 코드를 발송해 주세요." if attempt == 4 else "이메일에 받은 코드와 일치하지 않아요."
        ui.seek(message)
    ui.tap("signup-send")
    current = ui.s.await_code(account["email"], 1)
    if current == code:
        ui.tap("signup-send")
        current = ui.s.await_code(account["email"], 2)
    assert current != code
    ui.fill("signup-code", code, replace=True)
    ui.key(4)
    ui.tap("signup-verify")
    ui.seek("이메일에 받은 코드와 일치하지 않아요.")
    ui.s.sql(f"UPDATE email SET expired_at='2000-01-01 00:00:00' WHERE email='{account['email']}'")
    ui.fill("signup-code", current, replace=True)
    ui.key(4)
    ui.tap("signup-verify")
    ui.seek("인증 시간이 만료됐어요. 새 코드를 발송해 주세요.")
    assert len(ui.wait_events("/api/v1/email/verify", 7)) == 7 and not ui.events(MOBILE + "signup")
    ui.key(4)


def signup_proof_errors(ui):
    for mode, status, message in (
        ("expired", 400, "인증 시간이 만료됐어요. 새 코드를 발송해 주세요."),
        ("consumed", 400, "이 인증은 이미 사용됐어요. 가입했다면 로그인해 주세요."),
        ("conflict", 409, "이미 가입한 이메일이에요."),
    ):
        ui.s.control("/reset", {})
        account = ui.s.account("ui-" + mode)
        open_signup(ui)
        ui.fill("signup-email", account["email"])
        ui.key(4)
        ui.tap("signup-send")
        code = ui.s.await_code(account["email"])
        ui.fill("signup-code", code)
        ui.key(4)
        ui.tap("signup-verify")
        ui.seek("이메일을 확인했어요.")
        ui.fill("signup-nickname", account["nickname"], scroll=True)
        ui.key(66)
        ui.fill("signup-password", account["password"], scroll=True)
        ui.key(66)
        ui.fill("signup-confirm", account["password"], scroll=True)
        ui.key(4)
        ui.tap("signup-agree-terms", scroll=True)
        ui.tap("signup-agree-privacy", scroll=True)
        if mode == "expired":
            ui.s.sql(f"UPDATE email SET expired_at='2000-01-01 00:00:00' WHERE email='{account['email']}'")
        if mode == "consumed":
            expect(ui.s.request(MOBILE + "signup", dict(
                account, confirmPassword=account["password"], verificationCode=code)), 201)
        if mode == "conflict":
            existing = ui.accounts["a"]["email"]
            ui.s.sql("CREATE TRIGGER p2aiv_ui_duplicate BEFORE INSERT ON user FOR EACH ROW "
                     f"SET NEW.email='{existing}'")
        ui.s.control("/reset", {})
        try:
            ui.rule(MOBILE + "signup", "delay", "POST", delay=2)
            submit = ui.element("signup-submit", scroll=True)
            ui.touch(submit)
            ui.touch(submit)
            ui.seek(message)
            events = ui.wait_events(MOBILE + "signup", 1)
            assert len(events) == 1 and events[0]["status"] == status
        finally:
            if mode == "conflict":
                ui.s.sql("DROP TRIGGER p2aiv_ui_duplicate")
        ui.key(4)


def wait_access_expiry(ui, sid):
    ttl = int((ui.s.path / "ready").read_text(encoding="ascii") or "120")
    seconds = int(ui.s.sql(
        f"SELECT GREATEST(0, {ttl}-TIMESTAMPDIFF(SECOND,last_rotated_at,UTC_TIMESTAMP())) "
        f"FROM mobile_auth_session WHERE session_id='{sid}'"))
    if seconds:
        print("Waiting for the isolated access credential to expire", flush=True)
        time.sleep(seconds + 2)


def connection_and_rotation(ui):
    sid = ui.metadata_session(ui.accounts["a"])
    counts = ui.latest_credential_counts(sid)
    ui.tap("p2aiv-open")
    stamp = ui.text("p2aiv-state")
    wait_access_expiry(ui, sid)
    ui.s.control("/reset", {})
    ui.rule(ME, "delay", tag="burst-late", delay=11)
    ui.rule(MOBILE + "refresh", "delay", method="POST", delay=8)
    ui.tap("p2aiv-burst")
    ui.wait_events(MOBILE + "refresh", 1)
    ui.tap("p2aiv-cancel")
    ui.tap("p2aiv-secure")
    ui.seek("storage pending fixture=empty")
    ui.seek("burst ok ok ok cancelled", 23)
    result = ui.text("p2aiv-state")
    assert re.fullmatch(r"phase=authenticated reason=- g=\d+ v=\d+", result)
    before, after = (re.search(r"g=(\d+) v=(\d+)", value).groups() for value in (stamp, result))
    assert before[0] == after[0] and int(after[1]) == int(before[1]) + 1
    assert len(ui.events(MOBILE + "refresh")) == 1
    assert ui.latest_credential_counts(sid) == (counts[0] + 1, counts[1] + 1)
    for tag in ("burst-a", "burst-b", "burst-late", "burst-cancel"):
        statuses = [event.get("status") for event in ui.events(ME, tag=tag)]
        assert statuses == ([401] if tag == "burst-cancel" else [401, 200]), "unexpected 401/replay counts"
    ui.tap("p2aiv-secure")
    ui.seek("storage ready fixture=empty")
    ui.s.control("/reset", {})
    ui.rule(ME, "fail", tag="single")
    ui.tap("p2aiv-read")
    ui.seek("read server")
    assert not ui.events(MOBILE + "refresh")
    assert ui.text("p2aiv-state") == result
    ui.rule(ME, "redirect", tag="single")
    ui.tap("p2aiv-read")
    nodes = ui.nodes()
    if ui.find(nodes, "read configuration") is None:
        ui.seek("read network")
    assert not any(event["source"] == "redirect" for event in ui.events(ME))
    ui.tap("p2aiv-close")


def app_restore_and_outage(ui):
    ui.s.control("/reset", {})
    sid = ui.metadata_session(ui.accounts["a"])
    prior = ui.latest_credential_counts(sid)
    pid = ui.shell("pidof " + PACKAGE)
    for _ in range(3):
        ui.key(3)
        ui.launch(deep=False)
    assert ui.shell("pidof " + PACKAGE) == pid
    assert not ui.events(MOBILE + "refresh")
    ui.rule(ME, "fail", count=5)
    ui.launch(restart=True)
    ui.wait_events(MOBILE + "refresh", 1, "POST", seconds=40)
    assert ui.shell("pidof " + PACKAGE) != pid
    ui.tap("tab-account")
    ui.seek("회원 정보를 확인하지 못했어요. 잠시 후 다시 확인해 주세요.")
    assert ui.find(ui.nodes(), "member-name") is None
    failures = ui.wait_events(ME, 1)
    assert all(event["status"] == 503 for event in failures)
    ui.secure("ready")
    ui.s.control("/reset", {})
    ui.tap("다시 확인")
    ui.assert_text("member-name", ui.accounts["a"]["nickname"])
    assert not ui.events(MOBILE + "refresh") and ui.latest_credential_counts(sid) == (prior[0] + 1, prior[1] + 1)
    assert [event["status"] for event in ui.wait_events(ME, 1)] == [200]
    ui.s.control("/reset", {})
    ui.rule(ME, "disconnect", count=4)
    ui.launch(restart=True)
    ui.wait_events(MOBILE + "refresh", 1, "POST", seconds=38)
    ui.tap("tab-account")
    ui.seek("회원 정보를 확인하지 못했어요. 잠시 후 다시 확인해 주세요.")
    assert ui.find(ui.nodes(), "member-name") is None and ui.wait_events(ME, 1)[0]["status"] is None
    ui.s.control("/reset", {})
    ui.tap("다시 확인")
    ui.assert_text("member-name", ui.accounts["a"]["nickname"])
    assert not ui.events(MOBILE + "refresh") and ui.wait_events(ME, 1)[0]["status"] == 200


def network_state(ui, enabled):
    state = "enable" if enabled else "disable"
    for interface in ("wifi", "data"):
        ui.shell(f"svc {interface} {state}")
    time.sleep(2)


def offline_restore_and_logout(ui):
    ui.s.control("/reset", {})
    try:
        network_state(ui, False)
        pid = ui.shell("pidof " + PACKAGE)
        ui.launch(restart=True)
        ui.tap("tab-account")
        assert ui.shell("pidof " + PACKAGE) != pid
        ui.seek("오프라인 상태예요")
        assert ui.find(ui.nodes(), "member-name") is None and not ui.events(MOBILE + "refresh")
        ui.key(3)
        network_state(ui, True)
        ui.launch(deep=False)
        ui.profile(ui.accounts["a"])
        assert len(ui.wait_events(MOBILE + "refresh", 1)) == 1
        ui.s.control("/reset", {})
        sid = ui.metadata_session(ui.accounts["a"])
        network_state(ui, False)
        ui.logout()
        ui.seek("이 기기에서는 로그아웃됐어요. 서버 세션 종료는 아직 확인되지 않았어요.")
        ui.secure("missing")
        ui.launch(restart=True)
        ui.tap("tab-account")
        ui.seek("로그인이 필요해요")
        network_state(ui, True)
        ui.seek("로그인이 필요해요")
        assert not ui.events(MOBILE + "logout") and not ui.events(MOBILE + "refresh")
        assert ui.s.state(sid) == "ACTIVE\t0"
    finally:
        network_state(ui, True)


def outgoing_account_isolation(ui):
    ui.s.control("/reset", {})
    ui.profile(ui.accounts["a"])
    sid = ui.metadata_session(ui.accounts["a"])
    ui.tap("p2aiv-open")
    ui.tap("p2aiv-cache")
    ui.seek("cache ok")
    ui.tap("p2aiv-cache-summary")
    ui.seek("public=true private=1")
    ui.rule(ME, "delay", tag="cache", delay=22)
    ui.rule("/api/v1/notifications/read/all", "delay", method="PATCH", tag="mutation", delay=22)
    ui.tap("p2aiv-mutation")
    ui.tap("p2aiv-cache")
    ui.wait_events(ME, 2, tag="cache")
    assert ui.wait_events("/api/v1/notifications/read/all", 1)[0]["status"] == 200
    ui.tap("p2aiv-close")
    ui.logout()
    ui.tap("p2aiv-open")
    ui.tap("p2aiv-cache-summary")
    ui.seek("public=true private=0")
    ui.tap("p2aiv-close")
    ui.key(4)
    assert ui.find(ui.nodes(), "member-profile-screen") is None
    assert ui.wait_events(MOBILE + "logout", 1)[0]["status"] == 204 and ui.s.state(sid) == "REVOKED\t1"
    ui.secure("missing")
    ui.login(ui.accounts["b"], "tab-community")
    ui.seek("학습 질문과 이야기를 나눌 공간을 준비하고 있어요.")
    ui.profile(ui.accounts["b"])
    ui.assert_text("member-certification", "자격증 미인증")
    ui.seek("기본 프로필 이미지")
    assert ui.find(ui.nodes(), ui.accounts["a"]["nickname"]) is None
    ui.tap("p2aiv-open")
    ui.tap("p2aiv-cache-summary")
    ui.seek("public=true private=0")
    ui.tap("p2aiv-close")
    ui.logout()
    ui.launch(restart=True)
    ui.tap("tab-account")
    ui.seek("로그인이 필요해요")


def abandoned_profile(ui):
    ui.s.control("/reset", {})
    ui.rule(ME, "delay", delay=12)
    ui.login(ui.accounts["a"])
    ui.wait_events(ME, 1)
    assert ui.find(ui.nodes(), "member-name") is None
    ui.key(4)
    ui.tap("tab-account")
    ui.seek("로그인이 필요해요")
    ui.login(ui.accounts["b"], "tab-community")
    ui.seek("학습 질문과 이야기를 나눌 공간을 준비하고 있어요.")
    ui.profile(ui.accounts["b"])
    assert ui.find(ui.nodes(), ui.accounts["a"]["nickname"]) is None
    ui.logout()


def lost_rotation(ui):
    ui.profile(ui.accounts["a"])
    sid = ui.metadata_session(ui.accounts["a"])
    before = ui.latest_credential_counts(sid)
    ui.tap("p2aiv-open")
    wait_access_expiry(ui, sid)
    ui.s.control("/reset", {})
    ui.rule(MOBILE + "refresh", "drop-committed", "POST")
    ui.tap("p2aiv-read")
    ui.wait_events(MOBILE + "refresh", 1, "POST")
    ui.seek("read cancelled")
    assert "reason=refresh-uncertain" in ui.text("p2aiv-state")
    ui.tap("p2aiv-close")
    ui.seek("다시 로그인해 주세요")
    ui.secure("pending")
    events = ui.events(MOBILE + "refresh")
    assert len(events) == 1 and events[0]["status"] == 200 and events[0]["mode"] == "drop-committed"
    assert not events[0]["bearer"] and not events[0]["cookie"] and events[0]["no_store"]
    assert ui.latest_credential_counts(sid) == (before[0] + 1, before[1] + 1) and ui.s.state(sid) == "ACTIVE\t0"
    pid = ui.shell("pidof " + PACKAGE)
    ui.launch(restart=True)
    ui.tap("tab-account")
    ui.seek("다시 로그인해 주세요")
    assert ui.shell("pidof " + PACKAGE) != pid
    ui.tap("p2aiv-open")
    ui.tap("p2aiv-recover")
    ui.seek("recover reauthRequired")
    ui.tap("p2aiv-close")
    ui.secure("pending")
    assert len(ui.events(MOBILE + "refresh")) == 1
    assert ui.latest_credential_counts(sid) == (before[0] + 1, before[1] + 1)


def revoked_session(ui):
    ui.profile(ui.accounts["a"])
    sid = ui.metadata_session(ui.accounts["a"])
    ui.s.sql(f"UPDATE mobile_auth_session SET status='REVOKED', revoked_at=UTC_TIMESTAMP() WHERE session_id='{sid}'")
    ui.s.control("/reset", {})
    ui.tap("p2aiv-open")
    ui.tap("p2aiv-read")
    ui.seek("read cancelled")
    assert "reason=rejected" in ui.text("p2aiv-state")
    ui.tap("p2aiv-close")
    ui.seek("다시 로그인해 주세요")
    ui.secure("missing")
    assert ui.wait_events(ME, 1, tag="single")[0]["status"] == 401
    assert ui.wait_events(MOBILE + "refresh", 1)[0]["status"] == 401


def wrong_origin(ui):
    ui.s.control("/reset", {})
    ui.launch(restart=True)
    ui.tap("tab-account")
    ui.seek("다시 로그인해 주세요")
    ui.tap("p2aiv-open")
    assert "reason=scope-mismatch" in ui.text("p2aiv-state")
    ui.tap("p2aiv-close")
    assert not ui.events(MOBILE + "refresh") and not ui.events(ME)
    ui.login(ui.accounts["a"])
    ui.seek("연결 상태를 확인한 뒤 다시 로그인해 주세요.")
    assert not ui.events(MOBILE + "login")


def environment_scope(ui):
    ui.s.control("/reset", {})
    ui.launch(restart=True)
    ui.tap("tab-account")
    ui.seek("다시 로그인해 주세요")
    assert not ui.events(MOBILE + "refresh") and not ui.events(ME)


def reinstall(ui):
    apk = ui.s.path.parent / "app/android/app/build/outputs/apk/debug/app-debug.apk"
    assert apk.is_file()
    ui.secure("ready")
    ui.s.control("/reset", {})
    assert ui.call("uninstall", PACKAGE) == "Success"
    assert ui.call("install", str(apk), timeout=60).endswith("Success")
    ui.launch()
    ui.tap("tab-account")
    ui.seek("로그인이 필요해요")
    ui.secure("missing")
    assert not ui.events(MOBILE + "refresh") and not ui.events(ME)


def storage_at_rest(ui):
    prefix = ("exec-out", "run-as", PACKAGE, "cat")
    local = ui.call(*prefix, "databases/RKStorage")
    journal = ui.call(*prefix, "databases/RKStorage-journal")
    secure = ui.call(*prefix, "shared_prefs/SecureStore.xml")
    assert "linub.auth.service.installation" in local, "service installation marker is absent"
    record = next((entry.text for entry in ElementTree.fromstring(secure).findall("string")
                   if entry.get("name", "").endswith("linub.auth.service.record")), None)
    assert record is not None and json.loads(record).get("ct"), "encrypted service record is absent"
    for data in (local, journal, secure):
        assert not re.search(r"eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+", data)
        assert '"refreshToken"' not in data
        for account in ui.accounts.values():
            assert account["password"] not in data and account["email"] not in data


def profile_image_switch(ui):
    ui.s.control("/reset", {})
    ui.login(ui.accounts["a"])
    ui.profile(ui.accounts["a"])
    assert ui.wait_events("/images/profile/p2aiv-a.png", 1)[0]["status"] == 200
    ui.seek("프로필 사진")
    ui.logout()
    ui.s.control("/reset", {})
    ui.login(ui.accounts["b"])
    ui.profile(ui.accounts["b"])
    ui.seek("기본 프로필 이미지")
    assert ui.find(ui.nodes(), "프로필 사진") is None
    assert not ui.events("/images/profile/p2aiv-a.png")
    ui.logout()


def run_selected(ui, names):
    cases = {"observe": lambda: observe(ui), "login": lambda: login_verified(ui),
             "login-errors": lambda: login_errors(ui), "signup": lambda: signup(ui),
             "signup-loss": lambda: signup(ui, True), "signup-email-errors": lambda: signup_email_errors(ui),
             "signup-proof-errors": lambda: signup_proof_errors(ui),
             "secure": lambda: ui.secure("ready"),
             "logout": ui.logout, "launch": ui.launch,
             "restart": lambda: ui.launch(restart=True), "rotation": lambda: connection_and_rotation(ui),
             "restore": lambda: app_restore_and_outage(ui), "offline": lambda: offline_restore_and_logout(ui),
             "account-switch": lambda: outgoing_account_isolation(ui), "late-profile": lambda: abandoned_profile(ui),
             "rotation-loss": lambda: lost_rotation(ui), "revoked": lambda: revoked_session(ui),
             "wrong-origin": lambda: wrong_origin(ui), "reinstall": lambda: reinstall(ui),
             "environment-scope": lambda: environment_scope(ui),
             "at-rest": lambda: storage_at_rest(ui), "profile-image": lambda: profile_image_switch(ui)}
    for name in names:
        if not case("Android " + name, cases[name]):
            return False
    return True


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_dir", type=Path)
    parser.add_argument("scenarios", nargs="+")
    options = parser.parse_args()
    raise SystemExit(0 if run_selected(Android(Sandbox(options.run_dir)), options.scenarios) else 1)
