# -*- coding: utf-8 -*-
"""رفعة البيانات لv45+ — تستبدل البيانات المدمجة داخل mirsad.html بمحتوى data.json الجديد.
الاستخدام: حدّث data.json أولاً (bump_v39.py) ثم: python3 redata.py
"""
import io, json, os, sys
html = io.open('mirsad.html', encoding='utf-8').read()
new = io.open('data.json', encoding='utf-8').read()
json.loads(new)  # يفشل لو تالف
# البيانات الحالية المدمجة: بين علامة الحقن ونهاية الكائن — نستخدم آخر سلسلة data.json معروفة من backup إن وجد
# الأسلوب الصلب: ابحث عن "const DB=" ثم أول كائن JSON متوازن بعده
import re as _re
m = _re.search(r'const\s+DB\s*=\s*', html)
assert m, 'مرساة DB مفقودة'
i = m.start()
j = html.index('{', i)
depth = 0; k = j; instr = False; esc = False
while k < len(html):
    ch = html[k]
    if instr:
        if esc: esc = False
        elif ch == '\\': esc = True
        elif ch == '"': instr = False
    else:
        if ch == '"': instr = True
        elif ch == '{': depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0: break
    k += 1
assert depth == 0 and not instr, 'فشل استخراج كائن البيانات'
old = html[j:k+1]
try:
    json.loads(old)
except Exception as e:
    print('الكائن المدمج لا يُقرأ JSON كاملاً:', e); sys.exit(1)
html = html[:j] + new + html[k+1:]
assert html.count('{') == html.count('}')
io.open('mirsad.html', 'w', encoding='utf-8').write(html)
print('✓ redata —', os.path.getsize('mirsad.html'), 'bytes — البيانات المدمجة محدثة من data.json')
