"""Run the disposable P2-A-IV services exclusively on loopback."""

import argparse
import base64
import contextlib
from email import policy
from email.parser import BytesParser
import http.client
import http.server
import json
import os
from pathlib import Path
import re
import secrets
import socket
import socketserver
import ssl
import subprocess
import threading
import time
import urllib.parse


HOST = "127.0.0.1"
API, DB, SMTP, HTTPS, WRONG_HOST, REDIRECT_TARGET, CONTROL = 18782, 33318, 11026, 19443, 19444, 19445, 19880
ADDRESSES = re.compile(r"[a-z0-9-]+@linub-test\.invalid")
ROUTE = re.compile(r"/api/v1/[a-z0-9/_-]+")
TAG = re.compile(r"[a-z0-9-]{1,30}")
MAX_BODY = 65536
HOP_HEADERS = {"connection", "keep-alive", "transfer-encoding", "te", "trailer", "upgrade",
               "content-length", "proxy-connection", "proxy-authorization", "accept-encoding", "host"}
OPEN_ROUTES = {"/error", "/images/profile/p2aiv-a.png"}


def tls_context(run_dir, certificate):
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.minimum_version = ssl.TLSVersion.TLSv1_2
    context.load_cert_chain(run_dir / f"{certificate}.pem", run_dir / f"{certificate}.key")
    return context


def prepare_tls(run_dir, openssl):
    if (run_dir / "ca.pem").exists():
        raise RuntimeError("Generate the test CA only in a new run directory.")
    with (run_dir / "openssl.log").open("wb") as log:
        def run(*args):
            subprocess.run([openssl, *args], cwd=run_dir, check=True, stdout=log, stderr=log)

        run("req", "-x509", "-newkey", "rsa:2048", "-noenc", "-days", "2",
            "-subj", "/CN=Linub P2-A-IV local verification",
            "-addext", "basicConstraints=critical,CA:true,pathlen:0",
            "-addext", "keyUsage=critical,keyCertSign,cRLSign", "-keyout", "ca.key", "-out", "ca.pem")
        for name, san in (("api", "IP:127.0.0.1"), ("wrong-host", "DNS:wrong-host.invalid")):
            extensions = f"{name}.ext"
            (run_dir / extensions).write_text(
                f"basicConstraints=critical,CA:false\nkeyUsage=critical,digitalSignature,keyEncipherment\n"
                f"extendedKeyUsage=serverAuth\nsubjectAltName={san}\n", encoding="ascii")
            run("req", "-new", "-newkey", "rsa:2048", "-noenc", "-subj", f"/CN={name}.linub-test.invalid",
                "-keyout", f"{name}.key", "-out", f"{name}.csr")
            run("x509", "-req", "-in", f"{name}.csr", "-CA", "ca.pem", "-CAkey", "ca.key", "-CAcreateserial",
                "-out", f"{name}.pem", "-days", "2", "-extfile", extensions)
        run("verify", "-CAfile", "ca.pem", "-verify_ip", HOST, "api.pem")


class Evidence:
    def __init__(self, control_key):
        self.key = control_key
        self.lock = threading.Lock()
        self.rules = []
        self.events = []
        self.inbox = {}

    def receive(self, recipient, message):
        parsed = BytesParser(policy=policy.default).parsebytes(message)
        part = parsed.get_body(preferencelist=("html", "plain"))
        body = part.get_content() if part else ""
        match = re.search(r">\s*(\d{6})\s*<", body)
        with self.lock:
            record = self.inbox.setdefault(recipient, {"messages": 0, "codes": []})
            record["messages"] += 1
            if match:
                record["codes"].append(match[1])

    def start(self, method, path, tag, headers, source):
        with self.lock:
            event = {"method": method, "path": path, "tag": tag, "source": source,
                     "bearer": "Authorization" in headers, "cookie": "Cookie" in headers}
            self.events.append(event)
            for rule in self.rules:
                if rule["remaining"] and rule["method"] == method and rule["path"] == path and rule["tag"] == tag:
                    rule["remaining"] -= 1
                    return event, dict(rule)
            return event, {}

    def complete(self, event, status, headers, mode):
        with self.lock:
            event.update(status=status, mode=mode, no_store="no-store" in headers.get("Cache-Control", ""),
                         set_cookie="Set-Cookie" in headers)

    def add_rule(self, rule):
        mode, path, method = rule.get("mode"), rule.get("path", ""), rule.get("method", "")
        tag, count, delay = rule.get("tag", ""), rule.get("count", 1), rule.get("delay", 0)
        if (mode not in {"drop-committed", "delay", "fail", "disconnect", "redirect"}
                or not ROUTE.fullmatch(path) or method not in {"GET", "POST", "PATCH"}
                or (tag and not TAG.fullmatch(tag)) or not 1 <= count <= 10 or not 0 <= delay <= 30):
            raise ValueError
        with self.lock:
            self.rules.append({"mode": mode, "method": method, "path": path, "tag": tag,
                               "remaining": count, "delay": delay})


class QuietTCP(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

    def handle_error(self, request, client_address):
        # Socket and SMTP errors can include request data. Keep tool output metadata-only.
        pass


class Mail(socketserver.StreamRequestHandler):
    def handle(self):
        self.request.settimeout(10)
        recipient = None
        self.wfile.write(b"220 Linub local test inbox\r\n")
        while (line := self.rfile.readline(4096)):
            command = line.split(None, 1)[0].upper()
            if command == b"QUIT":
                self.wfile.write(b"221 bye\r\n")
                break
            if command == b"MAIL":
                recipient = None
            if command == b"RCPT":
                address = re.search(r"<([^>]+)>", line.decode("ascii", "ignore"))
                if not address or not ADDRESSES.fullmatch(address[1]) or recipient is not None:
                    self.wfile.write(b"550 Test recipient only\r\n")
                    continue
                recipient = address[1]
            if command == b"DATA":
                if not recipient:
                    self.wfile.write(b"503 Recipient required\r\n")
                    continue
                self.wfile.write(b"354 End with dot\r\n")
                body = bytearray()
                while (part := self.rfile.readline(MAX_BODY)) and part != b".\r\n":
                    body.extend(part[1:] if part.startswith(b"..") else part)
                    if len(body) > MAX_BODY:
                        return
                self.server.evidence.receive(recipient, body)
            self.wfile.write(b"250 accepted\r\n")


class WebServer(http.server.ThreadingHTTPServer):
    def get_request(self):
        connection, address = super().get_request()
        if self.context:
            connection = self.context.wrap_socket(connection, server_side=True, do_handshake_on_connect=False)
        connection.settimeout(10)
        return connection, address

    def handle_error(self, request, client_address):
        pass


class WebHandler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def payload(self):
        size = int(self.headers.get("Content-Length", "0"))
        if "Transfer-Encoding" in self.headers or not 0 <= size <= MAX_BODY:
            raise ValueError
        return self.rfile.read(size)

    def reply(self, code, headers=(), data=b""):
        self.send_response(code)
        for key, value in headers:
            if key.lower() not in HOP_HEADERS:
                self.send_header(key, value)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Connection", "close")
        self.end_headers()
        if data:
            self.wfile.write(data)
        self.close_connection = True

    def drop(self):
        self.close_connection = True
        self.connection.shutdown(socket.SHUT_RDWR)


class Proxy(WebHandler):
    def dispatch(self):
        url = urllib.parse.urlsplit(self.path)
        if url.scheme or url.netloc or not (ROUTE.fullmatch(url.path) or url.path in OPEN_ROUTES):
            self.reply(404)
            return
        tag = urllib.parse.parse_qs(url.query).get("p2aivProbe", [""])[0]
        if tag and not TAG.fullmatch(tag):
            self.reply(400)
            return
        evidence = self.server.evidence
        event, rule = evidence.start(self.command, url.path, tag, self.headers, self.server.scope)
        mode = rule.get("mode", "")
        if self.server.scope == "redirect":
            evidence.complete(event, 204, {}, "observer")
            self.reply(204)
            return
        try:
            data = self.payload()
            if mode == "disconnect":
                evidence.complete(event, None, {}, mode)
                self.drop()
                return
            if mode == "fail":
                evidence.complete(event, 503, {}, mode)
                self.reply(503)
                return
            if mode == "redirect":
                evidence.complete(event, 302, {}, mode)
                self.reply(302, [("Location", f"https://{HOST}:{REDIRECT_TARGET}{url.path}")])
                return
            with contextlib.closing(http.client.HTTPConnection(HOST, API, timeout=5)) as upstream:
                headers = {key: value for key, value in self.headers.items() if key.lower() not in HOP_HEADERS}
                headers["X-Forwarded-Proto"] = "https"
                upstream.request(self.command, self.path, body=data or None, headers=headers)
                response = upstream.getresponse()
                result = response.read()
                evidence.complete(event, response.status, response.headers, mode or "forward")
                if mode == "drop-committed" and 200 <= response.status < 300:
                    self.drop()
                    return
                if mode == "delay":
                    time.sleep(rule["delay"])
                self.reply(response.status, response.getheaders(), result)
        except (OSError, http.client.HTTPException):
            # An upstream connection is never retried. If it already responded, preserve that evidence.
            if "status" not in event:
                evidence.complete(event, None, {}, mode or "transport-error")
            self.close_connection = True
        except ValueError:
            self.reply(400)

    do_GET = do_POST = do_PATCH = do_OPTIONS = dispatch


class Control(WebHandler):
    def dispatch(self):
        evidence = self.server.evidence
        if not secrets.compare_digest(self.headers.get("Authorization", ""), "Bearer " + evidence.key):
            self.reply(403)
            return
        try:
            url = urllib.parse.urlsplit(self.path)
            result = None
            if self.command == "GET" and url.path == "/events":
                with evidence.lock:
                    result = [dict(event) for event in evidence.events]
            elif self.command == "GET" and url.path == "/inbox":
                recipient = urllib.parse.parse_qs(url.query).get("recipient", [""])[0]
                if not ADDRESSES.fullmatch(recipient):
                    raise ValueError
                with evidence.lock:
                    result = evidence.inbox.get(recipient, {"messages": 0, "codes": []})
                    result = {"messages": result["messages"], "codes": list(result["codes"])}
            elif self.command == "POST" and url.path == "/rule":
                evidence.add_rule(json.loads(self.payload()))
            elif self.command == "POST" and url.path == "/reset":
                with evidence.lock:
                    evidence.rules.clear()
                    evidence.events.clear()
            else:
                self.reply(404)
                return
            self.reply(200, [("Content-Type", "application/json"), ("Cache-Control", "no-store")],
                       json.dumps(result).encode("utf-8"))
        except (ValueError, TypeError):
            self.reply(400)

    do_GET = do_POST = dispatch


def await_ready(child, query, name):
    deadline = time.monotonic() + 80
    while time.monotonic() < deadline:
        if child.poll() is not None:
            raise RuntimeError(f"{name} exited ({child.returncode})")
        try:
            if query():
                print(f"{name} ready", flush=True)
                return
        except (OSError, subprocess.SubprocessError):
            pass
        time.sleep(0.5)
    raise RuntimeError(f"{name} readiness timed out")


def stop(child):
    if child.poll() is None:
        child.terminate()
        try:
            child.wait(timeout=7)
        except subprocess.TimeoutExpired:
            child.kill()
            child.wait()


def run_services(run_dir, jar, java, mysql, access_ms, openssl):
    repo = Path(__file__).resolve().parents[3]
    if (run_dir.is_relative_to(repo) or jar.is_relative_to(repo) or not jar.is_relative_to(run_dir.parent)
            or (run_dir / "db").exists() or not 60000 <= access_ms <= 900000):
        raise RuntimeError("Use a new disposable run directory and isolated BE archive outside the repositories.")
    if openssl is not None:
        prepare_tls(run_dir, openssl)
    for port in (API, DB, SMTP, HTTPS, WRONG_HOST, REDIRECT_TARGET, CONTROL):
        with socket.socket() as check:
            check.bind((HOST, port))
    with socket.socket() as reserve_lab, socket.socket() as reserve_redis, contextlib.ExitStack() as stack:
        # Reserve unused local ports for unrelated integrations without servicing any connections.
        for reserved in (reserve_lab, reserve_redis):
            reserved.bind((HOST, 0))
        control_key = secrets.token_hex(32)
        (run_dir / "control.key").write_text(control_key, encoding="ascii")
        evidence = Evidence(control_key)

        def start_thread(server):
            stack.enter_context(server)
            server.evidence = evidence
            threading.Thread(target=server.serve_forever, daemon=True).start()
            stack.callback(server.shutdown)

        start_thread(QuietTCP((HOST, SMTP), Mail))
        for port, handler, scope, certificate in (
                (HTTPS, Proxy, "api", "api"), (WRONG_HOST, Proxy, "wrong-host", "wrong-host"),
                (REDIRECT_TARGET, Proxy, "redirect", "api"), (CONTROL, Control, "control", None)):
            server = WebServer((HOST, port), handler)
            server.scope = scope
            server.context = tls_context(run_dir, certificate) if certificate else None
            start_thread(server)

        local_env = {key: os.environ[key] for key in ("PATH", "SystemRoot", "TEMP", "TMP", "WINDIR")
                     if key in os.environ}

        def spawn(args, log):
            return subprocess.Popen([str(arg) for arg in args], cwd=run_dir, env=local_env,
                                    stdout=stack.enter_context((run_dir / log).open("wb")),
                                    stderr=subprocess.STDOUT)

        data = run_dir / "db"
        mysql_bin = mysql / "bin"
        db_options = [mysql_bin / "mysqld.exe", "--no-defaults", f"--basedir={mysql}", f"--datadir={data}"]
        child = spawn([*db_options, "--initialize-insecure", "--console"], "mysql-init.log")
        stack.callback(stop, child)
        if child.wait(timeout=120):
            raise RuntimeError("Isolated MySQL initialization failed.")
        database_key, root_key = secrets.token_hex(24), secrets.token_hex(24)
        init_sql = run_dir / "mysql-init.sql"
        init_sql.write_text(
            f"ALTER USER 'root'@'localhost' IDENTIFIED BY '{root_key}';\n"
            "CREATE DATABASE linub_verify CHARACTER SET utf8mb4;\n"
            f"CREATE USER 'linub_fixture'@'127.0.0.1' IDENTIFIED BY '{database_key}';\n"
            "GRANT ALL ON linub_verify.* TO 'linub_fixture'@'127.0.0.1';\n", encoding="ascii")
        client = run_dir / "client.cnf"
        root = run_dir / "shutdown.cnf"
        for config, user, key in ((client, "linub_fixture", database_key), (root, "root", root_key)):
            config.write_text(f"[client]\nprotocol=TCP\nhost={HOST}\nport={DB}\nuser={user}\npassword={key}\n",
                              encoding="ascii")
        database = spawn([*db_options, f"--bind-address={HOST}", f"--port={DB}", "--mysqlx=OFF",
                          "--skip-log-bin", "--local-infile=0", "--secure-file-priv=NULL",
                          "--default-time-zone=+00:00", f"--init-file={init_sql}", "--console"], "mysql.log")

        def stop_database():
            try:
                if database.poll() is None:
                    subprocess.run([mysql_bin / "mysqladmin.exe", f"--defaults-file={root}", "shutdown"],
                                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=12)
            finally:
                stop(database)

        stack.callback(stop_database)
        stack.callback(lambda: init_sql.unlink(missing_ok=True))

        def db_ready():
            return subprocess.run([mysql_bin / "mysql.exe", f"--defaults-file={client}", "--batch",
                                   "--skip-column-names", "-e", "SELECT VERSION(), @@transaction_isolation"],
                                  capture_output=True, text=True, timeout=4)

        await_ready(database, lambda: not db_ready().returncode, "isolated MySQL")
        print(db_ready().stdout.strip(), flush=True)
        init_sql.unlink()
        public, private = run_dir / "public", run_dir / "private"
        public.mkdir()
        private.mkdir()
        props = {
            "spring.config.import": "classpath:lab.properties", "server.address": HOST, "server.port": API,
            "spring.datasource.url": f"jdbc:mysql://{HOST}:{DB}/linub_verify?sslMode=DISABLED&allowPublicKeyRetrieval=true&connectionTimeZone=UTC",
            "spring.datasource.username": "linub_fixture", "spring.datasource.password": database_key,
            "spring.jpa.hibernate.ddl-auto": "create", "spring.jpa.properties.hibernate.jdbc.time_zone": "Asia/Seoul",
            "spring.jpa.open-in-view": "false", "spring.jackson.time-zone": "Asia/Seoul",
            "spring.data.redis.host": HOST, "spring.data.redis.port": reserve_redis.getsockname()[1],
            "spring.data.redis.repositories.enabled": "false",
            "spring.mail.host": HOST, "spring.mail.port": SMTP, "spring.mail.username": "fixture@linub-test.invalid",
            "spring.mail.properties.mail.smtp.connectiontimeout": 3000, "spring.mail.properties.mail.smtp.timeout": 3000,
            "lab.docker-host": f"tcp://{HOST}:{reserve_lab.getsockname()[1]}",
            "file.public-upload-dir": public.as_posix(), "file.private-upload-dir": private.as_posix(),
            "app.frontend-url": "http://localhost:5173", "jwt.secret": secrets.token_hex(32),
            "jwt.access-token-expiration-ms": 900000, "jwt.refresh-token-expiration-ms": 1209600000,
            "cookie.max-age": 1209600, "jwt.mobile.secret": base64.b64encode(secrets.token_bytes(32)).decode("ascii"),
            "jwt.mobile.access-token-expiration-ms": access_ms, "jwt.mobile.refresh-token-idle-expiration-ms": 1209600000,
            "jwt.mobile.session-expiration-ms": 2592000000, "jwt.mobile.max-sessions": 5,
            "jwt.mobile.cleanup-retention-days": 7, "jwt.mobile.cleanup-interval-ms": 600000,
            "jwt.mobile.cleanup-batch-size": 200, "logging.level.root": "WARN", "server.error.include-message": "never",
        }
        properties = run_dir / "isolated.properties"
        properties.write_text("".join(f"{key}={value}\n" for key, value in props.items()), encoding="ascii")
        app = spawn([java, f"-Duser.home={run_dir}", "-Duser.timezone=Asia/Seoul", "-jar", jar,
                     f"--spring.config.location={properties.as_uri()}"], "app.log")
        stack.callback(stop, app)

        def https_ready():
            ca = ssl.create_default_context(cafile=run_dir / "ca.pem")
            with contextlib.closing(http.client.HTTPSConnection(HOST, HTTPS, timeout=2, context=ca)) as conn:
                conn.request("GET", "/api/v1/users/me")
                return conn.getresponse().status == 401

        await_ready(app, https_ready, "isolated BE through verified TLS")
        (run_dir / "ready").write_text(str(access_ms // 1000), encoding="ascii")
        while not (run_dir / "stop").exists():
            if app.poll() is not None or database.poll() is not None:
                raise RuntimeError("An isolated service exited during verification.")
            time.sleep(0.3)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("run_dir", "jar", "java", "mysql"):
        parser.add_argument(name, type=lambda value: Path(value).resolve(strict=True))
    parser.add_argument("--access-ms", type=int, default=120000)
    parser.add_argument("--openssl", type=lambda value: Path(value).resolve(strict=True),
                        help="generate new loopback leaf and wrong-host certificates in the run directory")
    options = parser.parse_args()
    run_services(options.run_dir, options.jar, options.java, options.mysql, options.access_ms, options.openssl)
