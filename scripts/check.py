#!/usr/bin/env python3
"""Secret / privacy scan before upload. Fails on likely credentials or personal data."""
import os, re, sys
ROOT = os.path.join(os.path.dirname(__file__), '..')
PATTERNS = [
    (r'(?i)(api[_-]?key|secret|password|passwd|token)\s*[:=]\s*["\'][^"\']{8,}["\']', 'credential assignment'),
    (r'ghp_[A-Za-z0-9]{20,}', 'github token'),
    (r'sk-[A-Za-z0-9]{20,}', 'openai-style key'),
    (r'AKIA[0-9A-Z]{16}', 'aws key'),
    (r'-----BEGIN [A-Z ]*PRIVATE KEY-----', 'private key'),
    (r'\b[1-9]\d{7}\b(?=.*(?:hkid|身份證))', 'possible HKID context'),
]
SKIP_DIRS = {'.git', 'node_modules', 'screenshots'}
hits = []
for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
    for fn in filenames:
        if fn.endswith(('.png', '.jpg', '.zip', '.ico')):
            continue
        p = os.path.join(dirpath, fn)
        try:
            text = open(p, encoding='utf-8', errors='ignore').read()
        except OSError:
            continue
        for pat, label in PATTERNS:
            if re.search(pat, text):
                hits.append(f'{os.path.relpath(p, ROOT)}: {label}')
if hits:
    print('SECRET SCAN FAILED:')
    print('\n'.join(hits))
    sys.exit(1)
print('Secret/privacy scan: clean (no credentials, tokens, private keys found).')
