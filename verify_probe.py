"""TEMPORARY production verification. Deleted together with its workflow."""

import json
import os
import re
import ssl
import sys
import time
import urllib.error
import urllib.request

BASE = "https://gsuconnect.com"
OUT = open(os.environ["OUT"], "a", encoding="utf-8")
CTX = ssl.create_default_context()


def say(line=""):
    print(line)
    OUT.write(line + "\n")
    OUT.flush()


UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"


def request(url, method="GET", headers=None, data=None, timeout=40):
    merged = {"User-Agent": UA, "Accept": "*/*"}
    merged.update(headers or {})
    req = urllib.request.Request(url, data=data, method=method, headers=merged)
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=CTX) as response:
            return response.status, dict(response.headers), response.read()
    except urllib.error.HTTPError as error:
        return error.code, dict(error.headers), error.read()
    except Exception as error:  # noqa: BLE001 - report, never raise
        return 0, {}, str(error).encode()


def main():
    say("### production verification")
    say("")

    status, _, body = request(BASE + "/")
    index = body.decode("utf-8", "replace")
    asset = re.search(r"/assets/[A-Za-z0-9._-]+\.js", index)
    say(f"- index: {status}, bytes {len(index)}, entry `{asset.group(0) if asset else 'none'}`")
    if not asset:
        return

    blob = ""
    status, _, body = request(BASE + asset.group(0))
    blob += body.decode("utf-8", "replace")
    chunks = sorted(set(re.findall(r"(?:\./)?[A-Za-z0-9._/-]*assets/[A-Za-z0-9._-]+\.js", blob)))
    ok = 0
    for chunk in chunks[:25]:
        url = BASE + chunk if chunk.startswith("/") else BASE + "/" + chunk
        chunk_status, _, chunk_body = request(url)
        if chunk_status == 200 and len(chunk_body) > 200:
            ok += 1
            blob += chunk_body.decode("utf-8", "replace")
    say(f"- chunks fetched: {ok}/{len(chunks)}")

    project = re.search(r"https://([a-z0-9]{15,})\.supabase\.co", blob)
    anon = re.search(r"eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}", blob)
    if not project or not anon:
        say("- could not read client config from the bundle")
        return
    supabase = f"https://{project.group(1)}.supabase.co"
    anon_key = anon.group(0)
    say(f"- browser project: `{project.group(1)}`")
    say("")

    email = f"arena-fix-{int(time.time())}@probe.invalid"
    status, _, body = request(
        supabase + "/auth/v1/signup",
        method="POST",
        headers={"apikey": anon_key, "Content-Type": "application/json"},
        data=json.dumps({"email": email, "password": "Pr0be-" + os.urandom(8).hex() + "!"}).encode(),
    )
    payload = json.loads(body or b"{}") if body[:1] in (b"{", b"[") else {}
    say(f"**signup**: {status} `{payload.get('error_code') or payload.get('msg') or 'ok'}`")
    token = payload.get("access_token")
    if not token:
        say("")
        say("No session can be minted without solving the captcha, so the live"
            " end-to-end check cannot run from CI. Covered by the in-function"
            " test and the unit regression test instead.")
        return

    say("")
    say("| step | result |")
    say("| --- | --- |")
    auth_status, _, _ = request(
        supabase + "/auth/v1/user",
        headers={"apikey": anon_key, "Authorization": f"Bearer {token}"},
    )
    say(f"| `GET /auth/v1/user` with the session | {auth_status} |")

    upload_body = {
        "filename": "verify.png",
        "contentType": "image/png",
        "bucket": "avatars",
        "path": "verify/verify.png",
    }
    status, _, body = request(
        BASE + "/api/media/presign",
        method="POST",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        data=json.dumps(upload_body).encode(),
    )
    say(f"| `POST /api/media/presign` with the session | **{status}** |")
    if status != 200:
        say("")
        say(f"presign body: `{body[:300].decode('utf-8', 'replace')}`")
        return

    presigned = json.loads(body)
    put_status, put_headers, _ = request(
        presigned["uploadUrl"],
        method="PUT",
        headers={"Content-Type": "image/png", "Origin": "https://gsuconnect.com"},
        data=b"probe bytes, not a real image",
    )
    say(f"| `PUT` to B2 with the presigned url | **{put_status}** |")
    say(f"| B2 returned an ETag | {'yes' if any(k.lower() == 'etag' for k in put_headers) else 'no'} |")
    read_status, _, _ = request(presigned["publicUrl"])
    say(f"| `GET` through media.gsuconnect.com | **{read_status}** |")
    say("")
    say(f"object: `{presigned['key']}`")
    say(f"probe user: `{email}`")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:  # noqa: BLE001
        say(f"probe error: {type(error).__name__}")
