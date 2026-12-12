"""Compare every preserved archive member to its extracted source, without modifying it."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import sys
import zipfile

archive = Path(sys.argv[1] if len(sys.argv) > 1 else '.cache/temp-prototype-check/prototypes.zip')
root = Path(sys.argv[2] if len(sys.argv) > 2 else 'qa-tour/simulation-source')
raw = archive.read_bytes()
expected_blob = 'c2a423db7ea3c22d24ec2da49abee76b9fd6f627'
blob = hashlib.sha1(f'blob {len(raw)}\0'.encode() + raw).hexdigest()
assert blob == expected_blob, 'Not the supplied archive Git blob'
files = {}
with zipfile.ZipFile(archive) as zipped:
    assert zipped.testzip() is None, 'Corrupt archive'
    for member in zipped.infolist():
        if member.is_dir():
            continue
        name = PurePosixPath(member.filename)
        assert not name.is_absolute() and '..' not in name.parts
        original = zipped.read(member)
        actual = (root / member.filename).read_bytes()
        assert actual == original, f'Source changed: {member.filename}'
        files[member.filename] = hashlib.sha256(actual).hexdigest()
print(json.dumps({'archiveBytes': len(raw), 'archiveGitBlob': blob,
                  'archiveSHA256': hashlib.sha256(raw).hexdigest(),
                  'filesCompared': len(files), 'allArchiveFilesUnchanged': True,
                  'files': files}, indent=2))
