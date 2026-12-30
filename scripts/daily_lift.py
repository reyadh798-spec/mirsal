# -*- coding: utf-8 -*-
"""daily_lift.py — الرفعة اليومية الذاتية (تعمل محلياً وعلى GitHub Actions)
يسحب من Yahoo كل الأيام التداولية المكتملة بعد آخر يوم في data.json، ثم:
  1) يمدّ data.json (بوابة ≥350 شركة/يوم + تطابق إحصاءات النافذة القديمة)
  2) يعيد حقن mirsad.html (const DB=) وmirsad-x.html (أول كائن {d,m,c})
  3) يحدّث بوابة التاريخ في smoke.js تلقائياً
يطبع تقريراً ويكتب .lift_report.json — لا يفشل عند «لا جديد» (exit 0).
"""
import json, math, os, re, sys, time, datetime, urllib.request

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}

def ymap(sym, rng='3mo'):
    url = 'https://query1.finance.yahoo.com/v8/finance/chart/%s?range=%s&interval=1d' % (sym, rng)
    req = urllib.request.Request(url, headers=UA)
    r = json.loads(urllib.request.urlopen(req, timeout=20).read())['chart']['result'][0]
    out = {}
    for t, c in zip(r['timestamp'], r['indicators']['quote'][0]['close']):
        if c is not None:
            d = datetime.datetime.fromtimestamp(t + 3*3600, datetime.timezone.utc).strftime('%Y-%m-%d')
            out[d] = float(c)
    return out

def balanced_obj(html, from_idx):
    """يملك أول كائن {…} متوازن بدءاً من أول '{' بعد from_idx — يرجع (j, k+1)."""
    j = html.index('{', from_idx)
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
    assert depth == 0 and not instr, 'فشل استخراج كائن متوازن'
    return j, k + 1

def stats_of(closes, mr, rf):
    n = len(closes)
    rets = [closes[i]/closes[i-1]-1 for i in range(1, n)]
    k = len(rets)
    mu = sum(rets)/k
    var_r = sum((x-mu)**2 for x in rets)/k
    vol = math.sqrt(var_r) * math.sqrt(k)
    ann = mu * k
    mm = sum(mr)/len(mr)
    cov = sum((rets[i]-mu)*(mr[i]-mm) for i in range(k))/k
    var_m = sum((x-mm)**2 for x in mr)/k
    beta = cov/var_m if var_m > 1e-12 else 0.0
    alpha_d = mu - beta*mm
    sd_r = math.sqrt(sum((x-mu)**2 for x in rets)/k)
    sd_m = math.sqrt(var_m)
    corr = cov/(sd_r*sd_m) if sd_r > 1e-12 and sd_m > 1e-12 else 0.0
    r2 = max(0.0, min(1.0, corr*corr))
    mdd, peak = 0.0, closes[0]
    for v in closes:
        peak = max(peak, v)
        if peak > 0: mdd = max(mdd, peak/v - 1)
    sharpe = (ann - rf)/vol if vol > 1e-9 else 0.0
    if vol <= 1e-9: beta = alpha_d = r2 = 0.0
    return {'total': round(closes[-1]/closes[0]-1, 4), 'ann': round(ann, 4), 'vol': round(vol, 4),
            'sharpe': round(sharpe, 3), 'beta': round(beta, 3), 'mdd': round(mdd, 4),
            'alpha_d': round(alpha_d, 6), 'r2': round(r2, 3)}

def main():
    D = json.load(open('data.json', encoding='utf-8'))
    dates = D['meta']['dates']; LAST = dates[-1]
    rf = D['meta'].get('rf', 0.05)
    print('الحالية:', len(dates), 'يوماً، آخرها', LAST)

    ref = ymap('2222.SR')
    ref_dates = sorted(ref.keys())
    overlap = [d for d in ref_dates if d <= LAST]
    if overlap[-3:] != dates[-3:]:
        print('✗ تعارض خرائط التاريخ:', overlap[-3:], 'vs', dates[-3:]); sys.exit(1)
    new_dates = [d for d in ref_dates if d > LAST]
    print('أيام مرشحة:', len(new_dates), new_dates[:2], '→', new_dates[-1:] if new_dates else [])
    if not new_dates:
        json.dump({'new_days': 0, 'last': LAST, 'status': 'no-new-days'}, open('.lift_report.json', 'w'))
        print('NEW_DAYS=0 — لا جديد'); return

    nq = ymap('^IXIC')
    real = {d: 0 for d in new_dates}; raw = {}
    cos = D['companies']
    for i, c in enumerate(cos):
        m = None
        for attempt in range(3):
            try: m = ymap(c['code'] + '.SR'); break
            except Exception as e:
                if attempt == 2: print('  ✗ فشل', c['code'], str(e)[:50])
                time.sleep(0.6)
        raw[c['code']] = m or {}
        for d in (m or {}):
            if d in real: real[d] += 1
        if (i+1) % 100 == 0: print('  …', i+1, '/', len(cos))
        time.sleep(0.12)

    keep = [d for d in new_dates if real[d] >= 350]
    print('أيام مكتملة (≥350):', len(keep), '| متخطاة:', [d for d in new_dates if d not in keep])
    if not keep:
        json.dump({'new_days': 0, 'last': LAST, 'status': 'no-complete-days'}, open('.lift_report.json', 'w'))
        print('NEW_DAYS=0'); return

    prev_len = len(dates)
    cf_total = 0
    for c in cos:
        m = raw.get(c['code'], {})
        lastv = c['closes'][-1]
        for d in keep:
            v = m.get(d)
            if v is None: v = lastv; cf_total += 1
            c['closes'].append(round(float(v), 4)); lastv = v
    print('نقل أمامي:', cf_total)

    tasi = D['meta']['tasi']['closes']
    for d in keep:
        rets = []
        for c in cos:
            cl = c['closes']; v_old = cl[-2]
            if raw.get(c['code'], {}).get(d) is not None and v_old:
                rets.append(cl[-1]/v_old - 1)
        tasi.append(tasi[-1] * (1 + (sum(rets)/len(rets) if rets else 0.0)))

    nq_c = D['nasdaq']['c']; nlast = nq_c[-1]
    for d in keep:
        v = nq.get(d)
        if v is None: v = nlast
        nq_c.append(round(float(v), 4)); nlast = v
    D['nasdaq']['last_real'] = keep[-1]
    dates.extend(keep)
    assert len(dates) == len(nq_c) == len(tasi) and all(len(c['closes']) == len(dates) for c in cos)

    mr_old = [tasi[i]/tasi[i-1]-1 for i in range(1, prev_len)]
    bad = 0
    for c in cos[:60]:
        old = c['stats']
        t = stats_of(c['closes'][:prev_len], mr_old, rf)
        for key in old:
            if abs(float(old[key]) - float(t[key])) > 0.003:
                bad += 1
                if bad <= 5: print('  اختلاف', c['code'], key)
    print('بوابة التطابق (عينة 60):', bad)
    if bad > 8: print('✗ إيقاف'); sys.exit(1)

    mr_full = [tasi[i]/tasi[i-1]-1 for i in range(1, len(tasi))]
    for c in cos: c['stats'] = stats_of(c['closes'], mr_full, rf)

    compact = json.dumps(D, ensure_ascii=False, separators=(',', ':'))
    json.loads(compact)
    open('data.json', 'w', encoding='utf-8').write(compact)

    # ── حقن mirsad.html ──
    html = open('mirsad.html', encoding='utf-8').read()
    m = re.search(r'const\s+DB\s*=\s*', html); assert m, 'مرساة DB مفقودة'
    j, k = balanced_obj(html, m.start())
    old_obj = json.loads(html[j:k])
    html = html[:j] + compact + html[k:]
    assert html.count('{') == html.count('}')
    open('mirsad.html', 'w', encoding='utf-8').write(html)

    # ── حقن mirsad-x.html ──
    hx = open('mirsad-x.html', encoding='utf-8').read()
    i = hx.index('<script')
    j, k = balanced_obj(hx, i)
    xo = json.loads(hx[j:k])
    assert 'd' in xo and 'm' in xo and 'c' in xo, 'بنية X غير متوقعة'
    xo['d'] = dates; xo['m'] = tasi
    xo['c'] = [{'c': c['code'], 'n': c['name'], 's': c['sector'], 'p': c['closes']} for c in cos]
    xtxt = json.dumps(xo, ensure_ascii=False, separators=(',', ':'))
    hx = hx[:j] + xtxt + hx[k:]
    assert hx.count('{') == hx.count('}')
    open('mirsad-x.html', 'w', encoding='utf-8').write(hx)

    # ── بوابة smoke.js التلقائية ──
    sm = open('smoke.js', encoding='utf-8').read()
    NEW = dates[-1]; N = len(dates)
    sm2 = re.sub(r"DB\.meta\.dates\[DB\.meta\.dates\.length - 1\] === '[\d-]+'&&DB\.meta\.dates\.length===\d+",
                 "DB.meta.dates[DB.meta.dates.length - 1] === '%s'&&DB.meta.dates.length===%d" % (NEW, N), sm)
    assert sm2 != sm, 'بوابة smoke لم تُجد — راجع النمط'
    open('smoke.js', 'w', encoding='utf-8').write(sm2)

    json.dump({'new_days': len(keep), 'last': NEW, 'days': N, 'tasi': round(tasi[-1], 1),
               'forward_fill': cf_total}, open('.lift_report.json', 'w'))
    print('NEW_DAYS=%d — حتى %s (%d يوماً) — تاسي %.1f' % (len(keep), NEW, N, tasi[-1]))

if __name__ == '__main__':
    main()
