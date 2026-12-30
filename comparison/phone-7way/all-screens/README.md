# Every phone screen of the six apps

`build-all.py` makes one PDF per app with every screen from the phone folders (4,029 in total).
It stops with an error if any screen is missing or repeated.

- `sections-a.txt` to `sections-c.txt`: the first screen number and name of each group.
- `tags.txt`: which groups GSU Connect has, has part of, or has built but switched off.
- `stills/`: frames from the one video in the folders that shows one of the six apps.
- `dist/`: the finished PDFs. Git ignores this folder.
