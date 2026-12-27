#!/usr/bin/env python3
"""Stamp a PNG with the capture that produced it, without touching its pixels.

    python3 comparison/tools/signup/png-tag.py shot.png Capture-Theme=dark Capture-Width=375

The chunk is inserted right after IHDR, so every other byte of the file is left
exactly as the browser wrote it: the decoded image is identical, the file is not.
That is the point. A light capture and a dark capture of a screen that is the
same in both themes used to land as byte-identical files, and a copy could pass
for a capture. With the theme recorded in the file, the two can never collide —
and a pixel diff still says, honestly, whether the screen itself changed.
"""
import struct
import sys
import zlib

SIGNATURE = b'\x89PNG\r\n\x1a\n'


def tag(path: str, fields: list[tuple[str, str]]) -> None:
    with open(path, 'rb') as fh:
        raw = fh.read()
    if not raw.startswith(SIGNATURE):
        raise SystemExit(f'{path}: not a PNG')
    # Keep any chunk already written before IHDR (none in practice), then IHDR.
    ihdr_len = struct.unpack('>I', raw[8:12])[0]
    ihdr_end = 8 + 12 + ihdr_len
    if raw[12:16] != b'IHDR':
        raise SystemExit(f'{path}: IHDR is not the first chunk')

    out = bytearray(raw[:ihdr_end])
    for key, value in fields:
        body = b'tEXt' + key.encode('latin-1') + b'\x00' + value.encode('latin-1')
        out += struct.pack('>I', len(body) - 4) + body + struct.pack('>I', zlib.crc32(body) & 0xFFFFFFFF)
    out += raw[ihdr_end:]
    with open(path, 'wb') as fh:
        fh.write(bytes(out))


def main() -> None:
    if len(sys.argv) < 3:
        raise SystemExit('usage: png-tag.py <file.png> Key=value [Key=value ...]')
    fields = []
    for arg in sys.argv[2:]:
        if '=' not in arg:
            raise SystemExit(f'bad field {arg!r}, expected Key=value')
        key, value = arg.split('=', 1)
        fields.append((key, value))
    tag(sys.argv[1], fields)


if __name__ == '__main__':
    main()
