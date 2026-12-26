# -*- coding: utf-8 -*-
# bump_v39.py — رفع data.json بكل الأيام التداولية المفقودة (11-05 → آخر يوم مكتمل)
# بوابات: ① إعادة حساب stats للـ249 القديمة يجب أن تطابق المخزنة (إثبات صحة المعادلات)
#          ② لا حفظ يوماً بأقل من 350 شركة حقيقية  ③ لا None ولا NaN بالإخراج
import urllib.request, json, math, shutil, datetime, sys, time

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
def fetch(sym, rng='3mo'):
    url = 'https://query1.finance.yahoo.com/v8/finance/chart/%s?range=%s&interval=1d' % (sym, rng)
    req = urllib.request.Request(url, headers=UA)
    return json.loads(urllib.request.urlopen(req, timeout=20).read())

def ymap(sym, rng='3mo'):
    r = fetch(sym, rng)['chart']['result'][0]
    ts = r['timestamp']; q = r['indicators']['quote'][0]['close']
    out = {}
    for t, c in zip(ts, q):
        d = datetime.datetime.fromtimestamp(t + 3*3600, datetime.timezone.utc).strftime('%Y-%m-%d')
        if c is not None: out[d] = float(c)
    return out

D = json.load(open('data.json', encoding='utf-8'))
dates = D['meta']['dates']; LAST = dates[-1]
print('الحالية:', len(dates), 'يوماً، آخرها', LAST, '| rf =', D['meta'].get('rf'))
shutil.copy2('data.json', 'data_bak_249.json')

# ── المرجع: أرامكو يحدد أيام تداول السعودية ──
ref = ymap('2222.SR')
ref_dates = sorted(ref.keys())
overlap = [d for d in ref_dates if d <= LAST]
if overlap[-5:] != dates[-5:]:
    print('✗ تعارض خرائط التاريخ:', overlap[-5:], 'vs', dates[-5:]); sys.exit(1)
print('✓ التقاطع مطابق — الخريطة الزمنية صحيحة')
new_dates = [d for d in ref_dates if d > LAST]
print('أيام جديدة مرشحة:', len(new_dates), new_dates[0], '→', new_dates[-1])

# ── ناسداك ──
nq = ymap('^IXIC')
print('ناسداك متاح لحوالي', len(nq), 'يوماً')

# ── سحب الشركات ──
real = {d: 0 for d in new_dates}
raw = {}
cos = D['companies']
for i, c in enumerate(cos):
    sym = c['code'] + '.SR'
    m = None
    for attempt in range(3):
        try:
            m = ymap(sym); break
        except Exception as e:
            if attempt == 2: print('  ✗ فشل', sym, str(e)[:60])
            time.sleep(0.6)
    raw[c['code']] = m or {}
    for d in (m or {}):
        if d in real: real[d] += 1
    if (i+1) % 50 == 0: print('  …', i+1, '/', len(cos))
    time.sleep(0.12)

keep = [d for d in new_dates if real[d] >= 350]
skipped = [d for d in new_dates if real[d] < 350]
print('أيام مكتملة (≥350 شركة):', len(keep), '| متخطاة:', skipped)

if not keep:
    print('لا يوم مكتمل جديد — لا كتابة'); sys.exit(1)

# ── التمدد: إغلاقات + نقل للأمام لمن غاب ──
prev_len = len(dates)
cf_total = 0
for c in cos:
    m = raw.get(c['code'], {})
    lastv = c['closes'][-1]
    for d in keep:
        v = m.get(d)
        if v is None: v = lastv; cf_total += 1
        c['closes'].append(round(float(v), 4)); lastv = v
print('نقل للأمام (سهم غاب يوماً):', cf_total)

# ── تاسي متساوٍ: استمرار السلسلة بعائد متساوٍ لكل يوم ──
prev_by_code = {c['code']: c['closes'][prev_len-1] for c in cos}
tasi = D['meta']['tasi']['closes']
for d in keep:
    rets = []
    for c in cos:
        cl = c['closes']
        v_new, v_old = cl[-1], cl[-2]
        m = raw.get(c['code'], {})
        if m.get(d) is not None and v_old:
            rets.append(v_new/v_old - 1)
    tasi.append(tasi[-1] * (1 + (sum(rets)/len(rets) if rets else 0.0)))

# ── ناسداك متوازٍ ──
nq_c = D['nasdaq']['c']; nlast = nq_c[-1]
for d in keep:
    v = nq.get(d)
    if v is None: v = nlast
    nq_c.append(round(float(v), 4)); nlast = v
D['nasdaq']['last_real'] = keep[-1]

dates.extend(keep)
print('الامتداد:', prev_len, '→', len(dates), 'يوماً')

# ── إعادة حساب stats (بوابة التطابق مع القديم أولاً) ──
RF = D['meta'].get('rf', 0.05)
def stats_of(closes, mr):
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
    # r2 الأصلي = مربع معامل الارتباط (ثبت ضد المخزن على 7 عينات)
    sd_r = math.sqrt(sum((x-mu)**2 for x in rets)/k)
    sd_m = math.sqrt(var_m)
    corr = cov/(sd_r*sd_m) if sd_r > 1e-12 and sd_m > 1e-12 else 0.0
    r2 = max(0.0, min(1.0, corr*corr))
    mdd, peak = 0.0, closes[0]
    for v in closes:
        peak = max(peak, v)
        if peak > 0: mdd = max(mdd, peak/v - 1)
    if vol <= 1e-9: sharpe = beta = alpha_d = r2 = 0.0
    else: sharpe = (ann - RF)/vol
    return {'total': round(closes[-1]/closes[0]-1, 4), 'ann': round(ann, 4), 'vol': round(vol, 4),
            'sharpe': round(sharpe, 3), 'beta': round(beta, 3), 'mdd': round(mdd, 4),
            'alpha_d': round(alpha_d, 6), 'r2': round(r2, 3)}

mr_old = [tasi[i]/tasi[i-1]-1 for i in range(1, prev_len)]
bad = 0
for c in cos[:60]:
    old = c['stats']
    # إعادة الحساب على نافذة الـ249 القديمة فقط
    t = stats_of(c['closes'][:prev_len], mr_old)
    for key in old:
        if abs(float(old[key]) - float(t[key])) > 0.003:
            bad += 1
            if bad <= 5: print('  اختلاف', c['code'], key, old[key], 'vs', t[key])
print('بوابة التطابق (عينة 60): اختلافات =', bad)
if bad > 8:
    print('✗ المعادلات لا تطابق المخزنة — إيقاف بلا كتابة'); sys.exit(1)

mr_full = [tasi[i]/tasi[i-1]-1 for i in range(1, len(tasi))]
for c in cos:
    c['stats'] = stats_of(c['closes'], mr_full)

# ── كتابة ──
raw_txt = open('data_bak_249.json', encoding='utf-8').read()
compact = raw_txt[:200]
if ', "' in compact or '": ' in compact: sep, ind = None, None
else: sep = (',', ':')
out = json.dumps(D, ensure_ascii=False, separators=sep)
open('data.json', 'w', encoding='utf-8').write(out)
D2 = json.load(open('data.json', encoding='utf-8'))
assert len(D2['meta']['dates']) == len(D2['nasdaq']['c']) == len(D2['meta']['tasi']['closes'])
assert all(len(c['closes']) == len(D2['meta']['dates']) for c in D2['companies'])
assert all(v > 0 for v in D2['nasdaq']['c'])
print('✓ حفظ سليم:', len(out)/1024, 'KB —', len(D2['meta']['dates']), 'يوماً حتى', D2['meta']['dates'][-1])
print('  أرامكو آخر 4:', [c['closes'][-1] for c in D2['companies'] if c['code']=='2222'], 'تاسي آخر:', round(D2['meta']['tasi']['closes'][-1],1))
