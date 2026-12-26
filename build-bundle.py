#!/usr/bin/env python3
"""يعيد بناء bundle.js من bundle.manifest بنفس ترتيب index.html.
الاستخدام: python3 build-bundle.py   (من جذر الريبو)"""
import os
parts = []
for line in open('bundle.manifest', encoding='utf-8'):
    f = line.strip()
    if not f or f.startswith('#'):
        continue
    if not os.path.exists(f):
        raise SystemExit('missing: ' + f)
    parts.append("/* ===== %s ===== */\n%s" % (f, open(f, encoding='utf-8').read()))
out = "\n;\n".join(parts) + "\n"
open('bundle.js', 'w', encoding='utf-8').write(out)
print('bundle.js', os.path.getsize('bundle.js'), 'bytes from', len(parts), 'files')
