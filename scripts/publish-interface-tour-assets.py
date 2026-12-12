"""Publish documentation assets on GitHub's runner when uploads.github.com is
unreachable from the capture sandbox. Temporary, unreferenced Git blob chunks
avoid committing large PDFs to repository history. All assets are SHA-256 checked.
"""
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import urllib.request

REPO = 'nelsonmamudu/GSU-Connect'
ALLOWED = {
    'GSU-Connect-prototype-interaction-atlas.pdf',
    'GSU-Connect-current-app-interface-tour.pdf',
    'prototype-coverage.json', 'current-app-coverage.json',
    'app-refresh-audit.json', 'pdf-validation.json',
    'SHA256SUMS.txt', 'coverage-and-refresh-report.md',
}
manifest = json.loads(Path(sys.argv[1]).read_text())
assert os.environ.get('GITHUB_REPOSITORY') == REPO
assert manifest['tag'] == 'interface-tours-2026-12-10'
assert {asset['name'] for asset in manifest['assets']} == ALLOWED
assert len(manifest['assets']) == len(ALLOWED)


def gh(*args):
    return subprocess.check_output(['gh', *args, '--repo', REPO], text=True)


def release():
    return json.loads(gh('release', 'view', manifest['tag'], '--json', 'assets,isDraft,url'))


def verify_uploaded(state):
    assets = {asset['name']: asset for asset in state['assets']}
    for expected in manifest['assets']:
        assert assets[expected['name']]['size'] == expected['size'], expected['name']


state = release()
if not state['isDraft']:
    verify_uploaded(state)
    print('Documentation release already published with the expected assets:', state['url'])
    sys.exit(0)

out = Path('.cache/interface-tour-publication')
out.mkdir(parents=True, exist_ok=True)
for asset in manifest['assets']:
    name = asset['name']
    assert Path(name).name == name and name in ALLOWED
    assert re.fullmatch(r'[a-f0-9]{64}', asset['sha256'])
    destination = out / name
    digest = hashlib.sha256()
    total = 0
    with destination.open('wb') as stream:
        for sha in asset['blobs']:
            assert re.fullmatch(r'[a-f0-9]{40}', sha)
            request = urllib.request.Request(
                f'https://api.github.com/repos/{REPO}/git/blobs/{sha}',
                headers={'Authorization': 'Bearer ' + os.environ['GH_TOKEN'],
                         'Accept': 'application/vnd.github+json',
                         'User-Agent': 'GSU-Connect-documentation-publisher'},
            )
            with urllib.request.urlopen(request, timeout=120) as response:
                blob = json.load(response)
            assert blob['encoding'] == 'base64' and blob['size'] <= 16 * 1024 * 1024
            content = base64.b64decode(blob['content'])
            assert len(content) == blob['size']
            stream.write(content)
            digest.update(content)
            total += len(content)
    assert total == asset['size'] and digest.hexdigest() == asset['sha256'], name
    print(f'Verified {name}: {total} bytes', flush=True)
    gh('release', 'upload', manifest['tag'], str(destination), '--clobber')
    destination.unlink()
verify_uploaded(release())
# Publish only after every reconstructed file and uploaded asset passed checks.
gh('release', 'edit', manifest['tag'], '--target', os.environ['GITHUB_SHA'],
   '--draft=false', '--latest=false', '--notes-file', 'docs/interface-tours/publication.md')
print('Published:', release()['url'])
