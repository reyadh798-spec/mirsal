# -*- coding: utf-8 -*-
"""بوابة الفحص الثابت لمِرصاد — تدمج كل سكربتات mirsad.html بترتيب المستند (واقع المتصفح)
وتشغل ESLint عليها كملف واحد. الأخطاء توقف البوابة، التحذيرات تُعرض للمراجعة.
الاستخدام: python3 /home/user/mirsad/lint_mirsad.py
"""
import io, os, re, shutil, subprocess, sys

SRC = '/home/user/mirsad/mirsad.html'
CFG = '/home/user/mirsad/eslint.config.mjs'
WORK = '/home/user/.cache/lint'

html = io.open(SRC, encoding='utf-8').read()
blocks = re.findall(r'<script>([\s\S]*?)</script>', html)
if not blocks:
    print('لا سكربتات!'); sys.exit(1)

os.makedirs(WORK, exist_ok=True)
shutil.copy(CFG, os.path.join(WORK, 'eslint.config.mjs'))
# دمج بترتيب المستند — نفس واقع المتصفح (نطاق واحد مشترك)
with io.open(os.path.join(WORK, 'mirsad-all.js'), 'w', encoding='utf-8') as f:
    f.write('\n;\n'.join(blocks))

r = subprocess.run(['eslint', 'mirsad-all.js'],
                   cwd=WORK, capture_output=True, text=True, timeout=120)
out = (r.stdout or '').strip()
# تنسيق stylish الافتراضي: "  5:3  error  الرسالة  no-undef"
import re as _re
msgs = [l for l in out.split('\n') if _re.match(r'\s*\d+:\d+\s+(error|warning)\s', l)]
msgs = [l for l in msgs if ' error ' in l] + [l for l in msgs if ' warning ' in l]  # الأخطاء أولاً لا تنخفي
errs = len([l for l in msgs if ' error ' in l])
warns = len([l for l in msgs if ' warning ' in l])
if r.returncode == 2:
    print('✗ البوابة نفسها معطلة (خطأ eslint):'); print(r.stderr[:400]); sys.exit(1)

print('مِرصاد lint — السكربتات: %d · السطور المدمجة: %d' % (len(blocks), out.count('\n') or 1))
if not msgs:
    print('✓ صفر ملاحظات — نظيف')
else:
    print('أخطاء: %d · تحذيرات: %d' % (errs, warns))
    for l in msgs[:40]:
        # اختصر المسار
        print(' ', l.replace('/home/user/.cache/lint/mirsad-all.js', 'L').strip())
    if len(msgs) > 40:
        print('  … و%d ملاحظة أخرى' % (len(msgs) - 40))
sys.exit(1 if errs else 0)
