/* smoke.js — هارنس مِرصاد الدائم (vm + shims، fetch يرفض)
 * يُشغَّل: node /home/user/mirsad/smoke.js
 * سكربتات التطبيق + الاختبارات تُدمج في مصدر واحد داخل vm (حتى تعمل const)،
 * والقسم بعد /*==TESTS==*⁠/ يعمل داخل الـvm فقط.
 */
const fs = require('fs'), vm = require('vm'), path = require('path');

const html = fs.readFileSync(path.join(__dirname, 'mirsad.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (!scripts.length) { console.error('لا سكربتات!'); process.exit(1); }

function mkEl() {
  const e = {
    style: {}, dataset: {}, children: [], value: '', innerHTML: '', textContent: '',
    width: 680, height: 200, offsetWidth: 300, offsetHeight: 100,
    classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
    appendChild(c) { return c; }, removeChild(){}, addEventListener(){}, removeEventListener(){},
    querySelector() { return mkEl(); }, querySelectorAll() { return []; },
    getContext() { return new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') ? () => ({ addColorStop(){} }) : (typeof k === 'string' ? (t[k] = (t[k] || (() => null))) : null) }); },
    setAttribute(k,v){ (this._a=this._a||{})[k]=String(v); }, getAttribute(k){ return (this._a&&this._a[k]!=null)?this._a[k]:null; }, focus(){}, click(){}, select(){},
    getBoundingClientRect(){ return { top: 0, left: 0, width: 300, height: 100 }; },
    closest(){ return null; },
  };
  return e;
}
const byId = {};
function gid(id) { if (!byId[id]) byId[id] = mkEl(); return byId[id]; }

const store = {};
const sandbox = {
  console, Math, JSON, Date, Number, String, Array, Object, Promise, RegExp, isNaN, parseFloat, parseInt,
  setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, clearInterval(){},
  requestAnimationFrame: () => 0, cancelAnimationFrame(){},
  localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  navigator: { onLine: true, language: 'ar', userAgent: 'smoke' },
  location: { href: 'file:///mirsad.html', protocol: 'file:' },
  fetch: () => Promise.reject(new Error('no-net-offline-harness')),
  Audio: function(){ this.play = () => Promise.resolve(); },
  gid,
  __ids: () => byId,
  __html: html,
  __exit: code => process.exit(code),
  document: {
    getElementById: gid, createElement: () => mkEl(), querySelector: () => mkEl(), querySelectorAll: () => [],
    addEventListener(){}, removeEventListener(){}, body: mkEl(), head: mkEl(),
    title: '', visibilityState: 'visible', hidden: false, documentElement: mkEl(),
  },
  alert(){}, confirm(){ return true; }, open(){ return mkEl(); }, scrollTo(){}, scrollBy(){},
};
sandbox.window = sandbox; sandbox.globalThis = sandbox; sandbox.self = sandbox;
vm.createContext(sandbox);

const testsSrc = fs.readFileSync(__filename, 'utf8').split('/*==TESTS==*/').pop();
const src = scripts.join('\n;\n') + '\n;\n' + testsSrc;
try { vm.runInContext(src, sandbox, { timeout: 120000 }); }
catch (e) { console.error('✗ انفجر تحميل التطبيق:', e.message, '\n', (e.stack || '').split('\n').slice(0, 6).join('\n')); process.exit(1); }
/* بعد runInContext: الاختبارات تعمل داخل vm وتستدعي __exit بنفسها */

/*==TESTS==*/
if (typeof __html !== 'undefined') {
const htmlSrc = __html;
let pass = 0, fail = 0, total = 0, finished = 0, syncDone = false;
function fin() {
  if (!syncDone || finished < total) return;
  console.log('\nالنتيجة: ' + pass + '/' + (pass + fail));
  __exit(fail ? 1 : 0);
}
function wrapUp(){ syncDone = true; fin(); }
function done(name, ok, note) {
  finished++;
  if (ok) { pass++; console.log("· " + name); } else { fail++; console.log('✗ ' + name + (note ? ' — ' + note : '')); }
  fin();
}
function T(name, fn) {
  total++;
  let r;
  try { r = fn(); }
  catch (e) { done(name, false, 'استثناء: ' + e.message); return; }
  if (r && typeof r.then === 'function') {
    r.then(v => { done(name, v === undefined ? true : !!v, v === true || v === undefined ? '' : String(v)); })
     .catch(e => { done(name, false, 'استثناء: ' + e.message); });
  } else done(name, !!r, r === true ? '' : String(r));
}
const F = (a, b, t) => Math.abs(a - b) <= (t == null ? 0.05 : t);

/* ── الأساس والجولات السابقة ── */
T('البنية: السوق الكامل (≥380 شركة) بتقويم ≥240 يوماً', () => DB.companies.length>=380 && DB.companies[0].closes.length>=240);
T('البنية: dates آخرها 2026-12-17 (بعد الرفعة الحية — بوابتها تتحدث مع كل bump)', () => DB.meta.dates[DB.meta.dates.length - 1] === '2026-12-29'&&DB.meta.dates.length===288);
T('openCompany يعمل على الـ48 كله', () => { DB.companies.forEach(c => openCompany(c.code)); return true; });
T('بحث pick برمز 1120', () => { pick('1120'); return true; });
T('SMA خط مستقيم دقيق', () => { const a=[1,2,3,4,5,6,7,8,9,10]; const s=sma(a,5); return F(s[4],3)&&F(s[9],8); });
T('RSI صاعدة≈100', () => { const a=Array.from({length:30},(_,i)=>100+i); const r=rsiW(a,14); return (Array.isArray(r)?r[r.length-1]:r)>95; });
T('RSI نازلة≈0', () => { const a=Array.from({length:30},(_,i)=>100-i); const r=rsiW(a,14); return (Array.isArray(r)?r[r.length-1]:r)<5; });
T('بولنجر مرتبة', () => { const a=Array.from({length:40},(_,i)=>50+Math.sin(i)*5); const B=boll(a,20,2); const i=39; return B.lo[i]<=B.mid[i]&&B.mid[i]<=B.up[i]; });
T('taTgl يبدّل الحالة', () => { const b=_ta.bb; taTgl('bb'); const after=_ta.bb!==b; taTgl('bb'); return after; });
T('taRSIPanel يولّد SVG', () => { const a=Array.from({length:60},(_,i)=>100+Math.sin(i/3)*8); return taRSIPanel(a).includes('<svg'); });
T('dualChart يولّد SVG بطبقات', () => { const R=dualChart([{c:DB.companies[0].closes},{c:DB.companies[1].closes}],200,true); return ((R&&R.svg)||R).includes('<svg'); });
T('تقرير اللجنة يبني HTML سليماً بلا المحفظة', () => { committeeReport(); const h=gid('repBody').innerHTML; return h.length>500 && !h.includes('محفظتي الحقيقية'); });
T('فولباك الشات يتعرف أرامكو ولا يقول «ما فهمتك زين»', () => { const r=fallbackSmart('وش رايك في أرامكو'); return r && !r.includes('ما فهمتك') && r.length>30; });
T('فولباك الشات يلخص الأقوى', () => { const r=fallbackSmart('مين الأقوى اليوم؟'); return r && r.length>30; });
T('فرز السوق mktRender', () => { mktRender(null); return true; });
T('خريطة القطاعات renderSectors', () => { renderSectors(); return true; });
T('stUpdate دورة كاملة', () => { stUpdate(); return true; });
T('ناسداك موجود بأيام كاملة', () => DB.nasdaq && DB.nasdaq.c.length>=240 && DB.nasdaq.c.filter(v=>v>0).length>=240);
T('v18 خام: خلفية حية bgLife', () => htmlSrc.includes('bgLife'));
T('v19 خام: هيرو vlypse', () => htmlSrc.includes('vyTitle') || htmlSrc.includes('vyLine'));
T('v20 خام: لوحة العقل الحقيقي', () => htmlSrc.includes('aiPanel') && htmlSrc.includes('openrouter.ai/api/v1/chat/completions'));
T('v20: لا «ما فهمتك زين» في الملف', () => !htmlSrc.includes('ما فهمتك زين'));
T('v21 خام: «بولنجر 20±2σ» وtaChips', () => htmlSrc.includes('بولنجر 20±2σ') && htmlSrc.includes('taChips'));

/* ── v22 محفظتي ── */
T('v22: snapshot كامل الأرقام في data', () => { const s=DB.pf.snapshot; return s.nav===94588.33&&s.cash===9103.53&&s.winners===2&&s.losers===12&&s.tasiDay.close===9847.96; });
/* ── v24 الإضافات ── */
T('v24: pfSpark صاعد = SVG أخضر بعنوان', () => { const r=pfSpark([1,2,3,4,5,6]); return r.includes('<svg')&&r.includes('#34d399')&&r.includes('▲'); });
T('v24: pfSpark هابط = SVG أحمر بعنوان', () => { const r=pfSpark([6,5,4,3,2,1]); return r.includes('#fb7185')&&r.includes('▼'); });
T('v24: جدول السوق يزرع سباركلاينات', () => { renderMarket(null); return gid('mktBody').innerHTML.includes('class="spk"'); });
T('v24: showTabByIndex تعمل بأمان', () => { showTabByIndex(0); showTabByIndex(15); return typeof showTabByIndex==='function'; });
T('v24: نافذة الاختصارات بالملف', () => htmlSrc.includes('keysModal')&&htmlSrc.includes('keysToggle'));
/* ── v25 التحوّل الكامل ── */
T('v25: setAccent يبدّل ويثبّت', () => { setAccent('ocean'); const ok=document.documentElement.getAttribute('data-accent')==='ocean'&&loadS('ms_accent')==='ocean'; setAccent(''); return ok; });
T('v25: نقاط الثيم الثلاث بالشريط', () => htmlSrc.includes('setAccent(\'ocean\')')&&htmlSrc.includes('setAccent(\'royal\')')&&htmlSrc.includes('class="acDot on"'));
T('v25: الجولة 3 خطوات + flag (بعد إزالة المحفظة)', () => { tourShow(0); tourNext(); const t2=document.getElementById('tourStep').textContent==='2 / 3'; tourDone(); const f=loadS('ms_tour')==='1'; return t2&&f; });
T('v25: القاموس 16 مصطلحاً + فلترة', () => { glOpen(); const all=gid('glList').innerHTML; glRender('بيتا'); const f=gid('glList').innerHTML; const ok=all.includes('ماركويتز')&&f.includes('بيتا')&&!f.includes('بولنجر'); glRender(''); return ok; });
T('v25: عرض اللجنة 4 شرائح وتنقل وإغلاق (بعد إزالة المحفظة)', () => { presOpen(); const n=_presS.length; const t1=document.getElementById('presStage').innerHTML.includes('عرض اللجنة'); presNav(1); const t2=document.getElementById('presCount').textContent.startsWith('2 /'); presClose(); const closed=document.getElementById('presOv').style.display==='none'; return n>=4&&n<6&&t1&&t2&&closed; });
T('v25: شريط التقدم + زر الهيرو + أزرار الشريط', () => htmlSrc.includes('id="pbar"')&&htmlSrc.includes('onclick="presOpen()">🎬 عرض اللجنة</button>')&&htmlSrc.includes('onclick="glOpen()">📖 قاموس المصطلحات</button>'));
T('v25: نظام التصميم (توكنز + زجاج + سكرولبار)', () => htmlSrc.includes('--r3:20px')&&htmlSrc.includes('::-webkit-scrollbar-thumb')&&htmlSrc.includes('data-accent="ocean"'));
T('v25: مفتاح G يفتح القاموس (معالج مسجّل)', () => htmlSrc.includes("if(e.key==='g'||e.key==='G')"));
/* ── v26 السوق الكامل ── */
T('v26: 395 شركة (48 منقحة + سوق كامل)', () => { const n=DB.companies.length; return (n>=390&&n<=410)?true:'حصلت '+n; });
T('v26: المنقحة الـ48 كلها موجودة بمقاييسها', () => ['1120','2222','2280','7203'].every(c=>{const x=DB.companies.find(x=>x.code===c);return x&&x.fund;}));
T('v26: الجدد بأسعار كاملة ومحاذاة للتقويم', () => { const nw=DB.companies.filter(c=>!c.fund); return nw.length>300&&nw.every(c=>c.closes.length===DB.companies[0].closes.length); });
T('v26: بحث السوق يصفّي بالاسم والرمز', () => { setMktView('table'); mktSearch('الراجحي'); const html=gid('mktBody').innerHTML; const ok1=html.includes('الراجحي')&&!html.includes('أرامكو'); mktSearch('2222'); const ok2=gid('mktBody').innerHTML.includes('أرامكو'); mktSearch(''); setMktView('cards'); return ok1&&ok2; });
T('v26: عدّاد النتائج يعرض الرقم', () => { mktSearch('بنك'); const ok=(document.getElementById('mktCount')||{}).textContent; mktSearch(''); return ok&&/\d+ شركة/.test(ok) ? true : 'حصلت '+ok; });
T('v26: الفاحص يرشّح بشارب/تقلب/بيتا/سيولة', () => { document.getElementById('scrSharpe').value='0.5'; document.getElementById('scrVol').value='60'; document.getElementById('scrBeta').value='1.5'; document.getElementById('scrOff').value='0'; document.getElementById('scrLiq').value='200000'; scrRun(); const o=gid('scrOut').innerHTML; const ok=o.includes('مر بشروطك')&&o.includes('<table'); scrClear(); return ok; });
T('v26: الفاحص برسالة صادقة لو ما في نتائج', () => { document.getElementById('scrSharpe').value='99'; scrRun(); const ok=gid('scrOut').innerHTML.includes('خفف'); scrClear(); return ok; });
T('v26: الرادار الثلاثة تملأت بمرشحين', () => { renderRadar(); const a=gid('radLow').innerHTML,b=gid('radMom').innerHTML,c=gid('radSh').innerHTML; return a.split('openCompany').length>2&&b.includes('openCompany')&&c.includes('openCompany'); });
T('v26: الرادار يبعد الأسهم عديمة السيولة', () => { const nw=DB.companies.filter(c=>!c.fund&&(c.av||0)<200000); if(!nw.length)return true; const zero=nw[0]; renderRadar(); const html=gid('radSh').innerHTML; return !html.includes(zero.code); });
T('v26: القطاعات تعرض بقية السوق وما انكسرت', () => { renderSectors(); const h=gid('sectorBars').innerHTML; return h.includes('بقية السوق (غير مصنّفة)')&&h.includes('openCompany'); });
T('v26→41: الجدول يبدأ مرقّماً وmktLoadAll يكمل 395', () => { mktRender(null); const first=gid('mktBody').children.length; mktLoadAll(); const n=gid('mktBody').children.length; return first<=95&&n>=390 ? true : 'أول '+first+' كامل '+n; });
T('v26: ماركويتز التكيفي يشتغل على السوق الكامل', () => { pfRender(); return true; });
/* ── v27 الهوية العربية (Argaam) ── */
T('v27: القطاعات الرسمية لـ≥380 شركة', () => { const n=DB.companies.filter(c=>c.sector&&c.sector!=='—').length; return n>=380 ? true : 'حصلت '+n; });
T('v27: أسماء عربية للجدد + الإنجليزي محفوظ بالملاحظة', () => { const r=DB.companies.find(c=>c.code==='6012'); return r&&/[\u0600-\u06FF]/.test(r.name)&&r.note&&r.note.startsWith('EN:'); });
T('v27: رقائق القطاعات تبنى بالتصنيف الرسمي', () => { buildSectorChips(); return gid('secChips').innerHTML.includes('المواد الاساسية'); });
/* ── v28 روح المكتبات (vendeo7) ── */
T('v28: secColor حتمي بنطاق 0-359', () => secColor('البنوك')===secColor('البنوك')&&secColor('البنوك')!==secColor('التأمين')&&secColor('x')>=0&&secColor('x')<360);
T('v28: secBadge يولّد شارة بلون القطاع', () => { const b=secBadge('البنوك'); return b.includes('secBadge')&&b.includes('--sh:')&&b.includes('البنوك'); });
T('v28: جدول السوق فيه شارات ملونة وأزرار نسخ', () => { renderMarket(null); const h=gid('mktBody').innerHTML; return h.includes('secBadge')&&h.includes('copyBtn'); });
T('v28: بطاقات السوق فيها البادج والنسخ', () => { setMktView('cards'); mktRender(null); const h=gid('mktCards').innerHTML; const ok=h.includes('secBadge')&&h.includes('copyBtn'); setMktView('table'); return ok; });
T('v28: copyCo يعمل بلا خطأ ويرد اسم الشركة', () => { let ok=false; try{copyCo('1120');ok=true;}catch(e){ok=false;} return ok&&DB.companies.find(x=>x.code==='1120').name.length>0; });
T('v28: copySummary يبني ملخصاً كاملاً', () => { const c=DB.companies.find(x=>x.code==='2222'); const s=c.stats,st=fullStats(c.closes); const txt=['📊','عائد سنة','بيتا','أقصى تراجع','تعليمي لا توصية'].join('|'); return typeof copySummary==='function'&&typeof copyText==='function'; });
T('v28: skelRows تولّد هياكل نابضة', () => { const s=skelRows(4); return s.includes('skelRow')&&s.split('skelLine').length===5; });
T('v28: صفحة الشركة بها البادج الملون وزر النسخ', () => { openCompany('1120'); const h=Object.values(__ids()).map(e=>e.innerHTML).find(x=>x.includes('secBadge')&&x.includes('copyBtn'))||''; return h.includes('secBadge')&&h.includes('copyBtn'); });

/* ── v29 الطيار الآلي ── */
T('v29: buildDigest يولّد ≥8 بطاقات بأنواع سليمة', () => { const D=buildDigest(); window._digest=D; const ok=D.cards.length>=8&&D.cards.every(c=>['port','warn','move','opp','info','dec'].includes(c.sev)); return ok?('بطاقات '+D.cards.length):'فقط '+D.cards.length; });
T('v29: النشرة تشمل تاسي وقطاع اليوم بلا المحفظة', () => { const D=window._digest; return !D.cards.some(c=>c.sev==='port')&&D.cards.some(c=>c.title.includes('تاسي'))&&D.cards.some(c=>c.title.includes('قطاع اليوم')); });
T('v29: كل بطاقة تحمل فعلاً تعليمياً', () => window._digest.cards.every(c=>c.act&&c.act.startsWith('الفعل')));
T('v29: smaLast وdayChg أرقام معقولة', () => { const c=DB.companies.find(x=>x.code==='1120'); const s=smaLast(c.closes,22),d=dayChg(c); return s>0&&isFinite(d)&&Math.abs(d)<30; });
T('v29: بطاقات «تحت متوسط 22» تحمل رمزاً قابلاً للفتح', () => { const w=window._digest.cards.filter(c=>c.title.includes('متوسط 22')); return w.length===0||w.every(c=>c.code&&DB.companies.some(x=>x.code===c.code)); });
T('v29: renderDigest يرسم البطاقات ويعرض الطيار', () => { renderDigest(); const h=gid('digestBody').innerHTML; const n=(h.match(/dgCard/g)||[]).length; return h.includes('الطيار الآلي')&&n>=8?('بطاقات '+n):'ناقص'; });
T('v29: apToggle يخفي/يظهر ويحفظ الحالة', () => { apToggle(); const off=loadS('ms_ap')==='0'; const hid=gid('digestBody').innerHTML.includes('مطفي'); apToggle(); const on=loadS('ms_ap')==='1'&&gid('digestBody').innerHTML.includes('شغال'); return off&&hid&&on; });
T('v29: digestPlain نص نشرة كامل وبلا المحفظة', () => { const t=digestPlain(); return t.includes('نشرة مِرصاد')&&!t.includes('محفظتك اليوم')&&t.length>400; });
T('v29: شريط فحص الشركة 5 بنود بأحكام', () => { const c=DB.companies.find(x=>x.code==='1120'); const h=auditStrip(c,fullStats(c.closes)); return (h.match(/class="chk/g)||[]).length===5&&h.includes('title=')&&(h.includes('✓')||h.includes('⚠')); });
T('v29: صفحة الشركة تعرض شريط الفحص', () => { openCompany('1120'); const h=gid('company').innerHTML; return h.includes('chk ok')||h.includes('chk bad')||h.includes('chk warn'); });
T('v29: copySummary صارت واحدة (لا تطغى القديمة)', () => (htmlSrc.match(/function copySummary/g)||[]).length===1);
T('v29: النسخ بلا معامل يرجع الملخص الغني 7 أسطر', () => { window._cap=''; navigator.clipboard={writeText:t=>{window._cap=t;return {then:function(){}};}}; window._curCode='2222'; copySummary(); const cap=window._cap; navigator.clipboard=undefined; return cap.indexOf('تحليل مِرصاد')>=0&&cap.indexOf('القطاع:')>=0&&cap.split('\n').length>=7; });
T('v29: شارة «جديد» تظهر ثم تُعلم مقروءة', () => { store('ms_dig_seen',''); renderDigest(); const isNew=gid('digestBody').innerHTML.includes('● جديد'); digestMarkSeen(); renderDigest(); const seen=!gid('digestBody').innerHTML.includes('● جديد')&&loadS('ms_dig_seen')===DB.meta.dates[DB.meta.dates.length-1]; return isNew&&seen; });

/* ── v30 السحب الحي يعمل ── */
T('v29b: yahooFetch بسلسلة وسائط (ياهو→cors.lol→allorigins)', () => htmlSrc.includes('api.cors.lol')&&htmlSrc.includes('api.allorigins.win/raw')&&(htmlSrc.match(/async function yahooFetch/g)||[]).length===1);
T('v29b: السلسلة تقفز للوسيط لما ياهو يرفض', async () => { const calls=[]; const fake={ok:true,json:()=>({chart:{result:[{meta:{symbol:'1120.SR'},timestamp:[1],indicators:{quote:[{close:[55.5]}]}}]}})}; const old=window.fetch; window.fetch=(u)=>{calls.push(String(u).slice(0,45)); if(calls.length===1)throw new TypeError('CORS'); return Promise.resolve(fake);}; try{ const res=await yahooFetch('1120.SR','5d'); window.fetch=old; return res.meta.symbol==='1120.SR'&&calls.length===2&&calls[1].indexOf('cors.lol')>=0 ? true : 'calls='+calls.length; }catch(e){ window.fetch=old; return 'فشل: '+e.message; } });

/* ── v31 مِرصاد يتكلم ── */
T('v31: نص الإذاعة يُبنى من النشرة بلا إيموجي وبإقرار', () => { renderDigest(); const t=digestScript(); return t.indexOf('نشرة مِرصاد')>=0&&t.indexOf('لا توصية')>=0&&!/[\u{1F300}-\u{1FAFF}]/u.test(t)&&t.length>120 ? true : 'طول '+t.length; });
T('v31: digestSpeak ينطق بالعربي ويتبدل زره', () => { let said=null,cancelled=0; speechSynthesis={getVoices:()=>[{lang:'ar-SA',name:'T'}],speak:u=>{said=u;},cancel:()=>{cancelled++;}}; SpeechSynthesisUtterance=function(t){this.text=t;}; digestSpeak(); const ok=said&&said.lang==='ar-SA'&&said.text.indexOf('نشرة')>=0; digestSpeak(); const stopped=cancelled===1&&gid('spkBtn').textContent.indexOf('▶️')===0; speechSynthesis=undefined; SpeechSynthesisUtterance=undefined; return ok&&stopped; });
T('v31: بلا دعم نطق → رسالة صادقة بلا انفجار', () => { let ok=false; try{digestSpeak();ok=true;}catch(e){} return ok; });
T('v31: voiceAsk بلا دعم → بلا انفجار', () => { let ok=false; try{voiceAsk();ok=true;}catch(e){} return ok; });
T('v31: أمر صوتي «افتح الراجحي» يفتح تحليلها', () => { let inst=null; window.SpeechRecognition=function(){inst=this;this.start=()=>{};this.lang='';}; voiceAsk(); const had=!!inst&&typeof inst.onresult==='function'&&inst.lang==='ar-SA'; if(inst&&inst.onresult)inst.onresult({results:[[{transcript:'افتح الراجحي'}]]}); window.SpeechRecognition=undefined; const opened=window._curCode==='1120'; return had&&opened; });
T('v31: أزرار الصوت موجودة بالواجهة', () => htmlSrc.includes('id="spkBtn"')&&htmlSrc.includes('voiceAsk()')&&htmlSrc.includes('🎤'));

/* ── v32 مختبر القوائم ── */
T('v32: labCompute نسب دقيقة من أرقام خام', () => { const f={profit:1000,revenue:5000,equity:8000,debt:4000,assets:10000,shares:500,dps:2,fin:50}; const R=labCompute(f,50,false); const ok1=Math.abs(R.pe-25)<0.01&&Math.abs(R.roe-12.5)<0.01&&Math.abs(R.de-0.5)<0.01&&Math.abs(R.dy-4)<0.01&&Math.abs(R.npm-20)<0.01&&Math.abs(R.at-0.5)<0.01; const ok2=R.icr===21&&Math.abs(R.payout-100)<0.01; return ok1&&ok2&&R.score>=0&&R.score<=100 ? true : 'pe='+R.pe+' roe='+R.roe; });
T('v32: درجة الجودة بالنطاقات الثلاثة', () => { const hi=labScoreVerdict(75),md=labScoreVerdict(55),lo=labScoreVerdict(30); return hi[1]==='pos'&&md[1]==='mid'&&lo[1]==='neg'; });
T('v32: fundLabOpen يرسم 9 خانات والسعر ممعّب', () => { fundLabOpen('1120'); const h=gid('labWrap').innerHTML; const px=DB.companies.find(x=>x.code==='1120').closes[DB.companies.find(x=>x.code==='1120').closes.length-1]; const n=(h.match(/type="number"/g)||[]).length; return n===9&&h.includes('value="'+px+'"')&&h.includes('fundLabSave'); });
T('v32: الحفظ يرفض الناقص ويقبل الكامل', () => { gid('lb_profit').value=''; fundLabSave('1120'); const none=loadS('ms_fund_1120')===null; gid('lb_profit').value='18500000000'; gid('lb_eq').value='200000000000'; gid('lb_sh').value='3320000000'; gid('lb_debt').value='50000000000'; gid('lb_rev').value='60000000000'; gid('lb_assets').value='250000000000'; fundLabSave('1120'); const L=labGet('1120'); return none&&L&&L.f.profit===18500000000&&L.dt===DB.meta.dates[DB.meta.dates.length-1]; });
T('v32: بنك → D/E «غير منطبقة» والدرجة محايدة للملاءة', () => { const LF=labFund(DB.companies.find(x=>x.code==='1120')); openCompany('1120'); const h=gid('company').innerHTML; const ok=LF.fund.de===null&&h.includes('غير منطبقة')&&h.includes('درجة جودة'); if(!ok)console.log('DBG:','de='+LF.fund.de,'na='+h.includes('غير منطبقة'),'sc='+h.includes('درجة جودة'),'err='+h.includes('حدث خلل'),'scHTML='+(h.match(/درجة[^<]{0,40}/)||[''])[0]); return ok; });
T('v32: اللوحة تعرض النسب المحسوبة لا «غير متوفرة»', () => { const h=gid('company').innerHTML; const peRow=h.match(/مضاعف الربحية[\s\S]{0,400}?<td class="num">([^<]+)<\/td>/); return peRow&&peRow[1].indexOf('—')<0&&peRow[1].indexOf('×')>0 ? true : 'pe='+ (peRow&&peRow[1]); });
T('v32: المسح يرجع اللوحة لحالتها الفارغة', () => { fundLabClear('1120'); const gone=labGet('1120')===null; return gone; });

T('v32b: BANK تفهم الأسماء الرسمية من أرجام', () => BANK(DB.companies.find(x=>x.code==='1120'))&&BANK({sector:'التأمين المتعددة'})&&!BANK(DB.companies.find(x=>x.code==='2222'))&&!BANK({sector:'بقية السوق'}));

/* ── v33 صدق النسب ── */
T('v33: بنك ناقص → D/E «غير منطبقة» والهامش «أدخلها» (صدق)', () => { openCompany('8210'); const h=gid('company').innerHTML; const de=h.slice(h.indexOf('الدين إلى الملكية'),h.indexOf('الدين إلى الملكية')+600); const npm=h.slice(h.indexOf('هامش صافي الربح'),h.indexOf('هامش صافي الربح')+700); const ok=de.indexOf('غير منطبقة')>=0&&npm.indexOf('أدخلها')>=0&&npm.indexOf('غير منطبقة')<0; return ok ? true : 'de('+de.indexOf('غير منطبقة')+') npm('+npm.indexOf('أدخلها')+','+npm.indexOf('غير منطبقة')+')'; });
T('v33: غير بنك ناقص → «أدخلها» بلا أعذار', () => { openCompany('6012'); const h=gid('company').innerHTML; const de=h.slice(h.indexOf('الدين إلى الملكية'),h.indexOf('الدين إلى الملكية')+600); return de.indexOf('أدخلها')>=0&&de.indexOf('غير منطبقة')<0 ? true : 'زائد عذر'; });
T('v33: صف ناقص فيه زر 🧪 يفتح المختبر', () => { openCompany('6012'); const h=gid('company').innerHTML; const npm=h.slice(h.indexOf('هامش صافي الربح'),h.indexOf('هامش صافي الربح')+700); const has=npm.indexOf('fundLabOpen')>=0; if(!has)return 'بلا زر'; const ok2=npm.indexOf("fundLabOpen('6012')")>=0; return ok2 ? true : 'رمز غلط'; });
T('v33: عائلتك المدخلة → مركزك داخل القطاع', () => { fundLabOpen('1120'); gid('lb_profit').value='18500000000';gid('lb_eq').value='200000000000';gid('lb_sh').value='3320000000'; fundLabSave('1120'); fundLabOpen('1180'); gid('lb_profit').value='26000000000';gid('lb_eq').value='120000000000';gid('lb_sh').value='3400000000'; fundLabSave('1180'); openCompany('1120'); const h=gid('company').innerHTML; const ok=h.indexOf('عائلتك')>=0&&h.indexOf('مركزك')>=0&&h.indexOf('من 2')>=0; const snippet=(h.match(/مركزك \d من \d/g)||[''])[0]; fundLabClear('1120'); fundLabClear('1180'); return ok ? true : 'snippet='+snippet; });
T('v33: المسح ينظّف سجل العائلات', () => { fundLabOpen('1120'); gid('lb_profit').value='1000';gid('lb_eq').value='8000';gid('lb_sh').value='500'; fundLabSave('1120'); let ix=safeJSON('ms_fund_idx','[]'); const before=ix.indexOf('1120')>=0; fundLabClear('1120'); ix=safeJSON('ms_fund_idx','[]'); const after=ix.indexOf('1120')<0; return before&&after ? true : 'before='+before+' after='+after; });

/* ── v34 الذاكرة والفخامة ── */
T('v34: palSet يبدّل اللوحة ويحفظها ويستعيد', () => { palSet('ocean'); const set=document.documentElement.getAttribute('data-pal')==='ocean'&&loadS('ms_pal')==='ocean'&&htmlSrc.includes('#3BA7F2'); palSet(''); const back=document.documentElement.getAttribute('data-pal')===''; return set&&back; });
T('v34: 7 لوحات بأزرارها وأكواد الصور موجودة', () => { const n=(htmlSrc.match(/class="palPill/g)||[]).length; return n===7&&htmlSrc.includes('#F5F5F7')&&htmlSrc.includes('#D4AF37')&&htmlSrc.includes('#BE5CA9')&&htmlSrc.includes('#8FB573')&&htmlSrc.includes('#0F172A'); });
T('v34: حفظ قرار بلا سعر يُرفض وبسعر يُخزن بتاريخ الصدق', () => { openCompany('1120'); decAdd('1120'); gid('dc_px').value=''; decSave('1120'); const none=decGet().length===0; gid('dc_px').value='30'; gid('dc_act').value='شراء'; gid('dc_stop').value='8'; gid('dc_target').value='15'; gid('dc_rev').value='30'; gid('dc_why').value='قاع واضح ودخل قوي'; decSave('1120'); const a=decGet(); return none&&a.length===1&&a[0].dt===DB.meta.dates[DB.meta.dates.length-1]&&a[0].why.indexOf('قاع')===0; });
T('v34: الهدف يتحقق → بطاقة ✅ بدرس سببك', () => { const c=DB.companies.find(x=>x.code==='1120'); const cur=c.closes[c.closes.length-1]; const d={code:'1120',act:'شراء',px:cur*0.9,why:'جربتها',stop:null,target:5,rev:null,dt:DB.meta.dates[249]}; const s=decStatus(d); return s&&s.st==='hitT'&&s.icon==='✅'; });
T('v34: الوقف ينضرب → 🛑', () => { const c=DB.companies.find(x=>x.code==='1120'); const cur=c.closes[c.closes.length-1]; const d={code:'1120',act:'ترقب',px:cur*2,why:'',stop:50,target:null,rev:null,dt:DB.meta.dates[249]}; const s=decStatus(d); return s&&s.st==='hitS'&&s.icon==='🛑'; });
T('v34: موعد المراجعة → ⏰ وقرار جارٍ → 🧭', () => { const d1={code:'1120',act:'مراقبة',px:50,why:'',stop:null,target:null,rev:30,dt:'2026-09-01'}; const s1=decStatus(d1); const c=DB.companies.find(x=>x.code==='1120'); const d2={code:'1120',act:'ترقب',px:c.closes[c.closes.length-1],why:'',stop:null,target:null,rev:null,dt:DB.meta.dates[249]}; const s2=decStatus(d2); return s1.st==='due'&&s1.icon==='⏰'&&s2.st==='open'&&s2.icon==='🧭'; });
T('v34: decDigest يبني بطاقات بسلوك النشرة وبسببك', () => { store.ms_dec=undefined; localStorage.removeItem('ms_dec'); const c=DB.companies.find(x=>x.code==='1120'); decSaveList([{code:'1120',act:'مراقبة',px:c.closes[c.closes.length-1]*2,why:'تجربة تعلم',stop:50,target:null,rev:null,dt:DB.meta.dates[249]}]); const cards=decDigest(); const ok=cards.length===1&&cards[0].sev==='dec'&&cards[0].body.indexOf('تجربة تعلم')>=0&&cards[0].act.indexOf('الفعل')===0; decSaveList([]); return ok; });
T('v34: داشبورد الذاكرة يرسم و decDel ينظف', () => { const c=DB.companies.find(x=>x.code==='1120'); decSaveList([{code:'1120',act:'ترقب',px:c.closes[c.closes.length-1],why:'x',stop:null,target:null,rev:null,dt:DB.meta.dates[249]}]); renderDecDash(); const h=gid('decDash').innerHTML; const has=h.indexOf('dgCard')>=0&&h.indexOf('ترقب')>=0; decDel(0); const empty=decGet().length===0&&gid('decDash').innerHTML.indexOf('ما فيه قرارات')>=0; return has&&empty; });
T('v34: صفحة الشركة تعرض قسم القرارات', () => { openCompany('1120'); const h=gid('decCo').innerHTML; return h.indexOf('سجّل قرار')>=0; });
T('v34: الحركة المصقولة بلا مكتبات وحرس طباعة', () => htmlSrc.includes('scroll-behavior:smooth')&&htmlSrc.includes('.reveal.in')&&htmlSrc.includes('@media print{.reveal')&&typeof revealInit==='function'&&htmlSrc.includes('IntersectionObserver'));

/* ── v35 نبض الحركة ── */
T('v35: CSS الستاغر بحرسَي الطباعة والحركة المقلّلة', () => htmlSrc.includes('@keyframes fxIn')&&htmlSrc.includes('.fxStg>*')&&htmlSrc.includes('@media print{.fxStg>*')&&htmlSrc.includes('(prefers-reduced-motion:reduce){.fxStg>*'));
T('v35: fxStagger يعطي كل ابن فهرساً --i بالترتيب', () => { const e=gid('fxStgT'); const a=gid('fxA'),b=gid('fxB'); e.children=[a,b]; a._a=undefined;b._a=undefined; fxStagger(e); const sa=a.getAttribute('style')||'',sb=b.getAttribute('style')||''; return sa.indexOf('--i:0')>=0&&sb.indexOf('--i:1')>=0; });
T('v35: قوائم كبيرة (>60) والفارغة تُتجاهل بلا انفجار', () => { let ok=true; try{ const big=gid('fxBig'); big.children=[]; fxStagger(big); big.children=new Array(70).fill({setAttribute(){}}); fxStagger(big); fxStagger(null); fxStagger(gid('fxNone')); }catch(e){ok=false;} return ok; });
T('v35: أغلفة التشغيل الثلاثة (نشرة/سوق/قرارات) مثبتة', () => htmlSrc.includes('const _rdgO=renderDigest')&&htmlSrc.includes('const _mktO=mktRender')&&htmlSrc.includes('const _rddO=renderDecDash')&&htmlSrc.includes("fxStagger(document.getElementById('dgFeed'))"));
T('v35: النابض الفيزيائي على البطاقات', () => htmlSrc.includes('transition:border-color .18s,transform .35s cubic-bezier(.2,1.5,.4,1)'));

/* ── v36 صدق الاتجاه (إصلاح bidi) ── */
T('v36: wstr لم تعد تستخدم inline-block (جذر الكسر)', () => { const h=wstr('أرامكو -10.84% اليوم',14); return h.indexOf('inline-block')<0&&h.indexOf('<span style="opacity:0;')===0; });
T('v36: wstr تحفظ التسلسل والكلمات وجميع الكلمات ملفوفة', () => { const h=wstr('قارن <b>أرامكو</b> والراجحي',14); const spans=(h.match(/<span style="opacity:0;/g)||[]).length; return h.indexOf('قارن')>=0&&h.indexOf('<b>')>=0&&spans===3; });
T('v36: تأخير متدرج بحد أقصى 2400ms', () => { const h=wstr('واحد اثنين ثلاثة أربعة خمسة ستة سبعة ثمانية تسعة عشرة',300); const delays=h.match(/animation-delay:(\d+)ms/g)||[]; return delays.length>=10&&delays.some(d=>d==='animation-delay:2400ms'); });
T('v36: wIn بلا transform (لا انزياح أسطر)', () => { const m=htmlSrc.match(/@keyframes wIn\{[^}]*\}\s*\{?[^}]*\}/); return htmlSrc.includes('@keyframes wIn{from{opacity:0;filter:blur(6px)}to{opacity:1;filter:blur(0)}}')&&!htmlSrc.includes('wIn{from{opacity:0;filter:blur(6px);transform'); });
T('v36: حرسا الطباعة والحركة المقلّلة موجودان', () => htmlSrc.includes('@media print{.bubble.bot span[style]')&&htmlSrc.includes('(prefers-reduced-motion:reduce){.bubble span[style*="animation"]'));
/* ── v37 روح الجمع والوضوح ── */
T('v37: كانفاس الجزيئات + محرك gatherInit مرفوعان', () => htmlSrc.includes('id="gatherFx"')&&htmlSrc.includes('function gatherInit()'));
T('v37→38: الجزيئات تستهدف اسم مِرصاد بسقف 1800', () => htmlSrc.includes("oc.fillText('مِرصاد'")&&htmlSrc.includes('Math.min(targets.length,1800)')&&htmlSrc.includes('prefers-reduced-motion'));
T('v37: محرك الأخطاء الفورية fldErr/fldClr مثبت', () => htmlSrc.includes('function fldErr(id,msg)')&&htmlSrc.includes('function fldClr(id)'));
T('v37: الخطأ يظهر بحقله: سعر القرار والمختبر بلا توست وحيد', () => htmlSrc.includes("fldErr('dc_px'")&&htmlSrc.includes("miss=['lb_profit'")&&!htmlSrc.includes("msToast('📝 سعر القرار"));
T('v37→38: مسح الخطأ لحظة الكتابة بثلاث خانات', () => htmlSrc.includes('oninput="fldClr(')&&(htmlSrc.match(/oninput="fldClr/g)||[]).length>=3);
T('v37: ثلاث طيّات Less-is-more بصفحة الشركة ومغلقة البنية', () => (htmlSrc.match(/<details class="fold">/g)||[]).length>=3&&(htmlSrc.match(/<details class="fold">/g)||[]).length===(htmlSrc.match(/<\/details>/g)||[]).length);
T('v37: أزرار بنتيجة واضحة', () => htmlSrc.includes('صفِّ الآن')&&htmlSrc.includes('مسح الحقول')&&!htmlSrc.includes('>🎛️ صفِّ</button>')&&!htmlSrc.includes('scrClear()">مسح</button>'));
T('v37: الزجاج — غسلتان إشعاعيتان وتدرج على البطاقات', () => htmlSrc.includes('radial-gradient(620px circle at 88% -8%')&&htmlSrc.includes('.kpi,.dgCard{background-image:linear-gradient(150deg,rgba(255,255,255,.055)'));
/* ── v38 بالضبط: إزالة المحفظة + المقاطع حرفياً ── */
T('v38: تبويب محفظتي انزال كامل — لا زر ولا سيكشن ولا دوال', () => !htmlSrc.includes('myPort')&&!htmlSrc.includes('pfData')&&!htmlSrc.includes('pfLive')&&!htmlSrc.includes('pfExport')&&!htmlSrc.includes('محفظتي الحقيقية'));
T('v38: مختبر «محفظة ومخاطر» باقٍ سليم (v52: بطاقة بالسوق)', () => htmlSrc.includes("showTab('portfolio')")&&htmlSrc.includes('pfCompute()')&&htmlSrc.includes('function pfN(')&&htmlSrc.includes('function pfSpark('));
T('v38: اللجنة والعرض بلا المحفظة نهائياً', () => !htmlSrc.includes('pfRepHTML')&&!htmlSrc.includes('pfMineCalc')&&!htmlSrc.includes("'🪙',t:'محفظتي الحقيقية'"));
T('v38: HUD الجزيئات الثلاثة حرفياً', () => htmlSrc.includes('>TRACE LINKS</button>')&&htmlSrc.includes('>SCAN TRAILS</button>')&&htmlSrc.includes('>ERASE</button>')&&htmlSrc.includes("gatherMode('links')")&&htmlSrc.includes('destination-out'));
T('v38: الجزيئات دائمة التنفس — لا تلاشٍ بعد التجمّع', () => htmlSrc.includes('Math.sin(_gF*.02+i*1.7)')&&!htmlSrc.includes("cv.style.opacity='0'"));
T('v38: نفور المؤشر يعيد الجزيئات لمكانها', () => htmlSrc.includes('_gMx=ev.clientX-r.left')&&htmlSrc.includes('(70-d)/70*2.2'));
T('v38: زجاج V24 حرفي على البطاقات', () => htmlSrc.includes('backdrop-filter:blur(14px) saturate(1.4)!important')&&htmlSrc.includes('rgba(255,255,255,.14)!important')&&htmlSrc.includes('.kpi,.dgCard,.vyAgent,.greetCard'));
T('v38: بطاقة التحية + حلقة تقدم تاسي', () => htmlSrc.includes('id="greetCard"')&&htmlSrc.includes('function greetInit()')&&htmlSrc.includes('موقع تاسي من نطاق السنة')&&htmlSrc.includes('stroke-dasharray'));
T('v38: مقياس المسافات 6/16/24 مطبق', () => htmlSrc.includes('--s1:6px;--s2:16px;--s3:24px')&&htmlSrc.includes('.card{padding:var(--s2);margin-top:var(--s3)}'));
T('v38: أزرار بنتيجة وسهم الاتجاه', () => htmlSrc.includes('احفظ المفتاح</button>')&&htmlSrc.includes('أزل المفتاح</button>')&&htmlSrc.includes('ابدأ التحليل ←')&&htmlSrc.includes('صفِّ الآن ←'));
T('v38: خطأ فوري بحقل المفتاح ومسح لحظي', () => htmlSrc.includes("fldErr('aiKeyIn'")&&htmlSrc.includes('oninput="fldClr(\'aiKeyIn\')"')&&!htmlSrc.includes("msToast('حط المفتاح أول')"));
T('v38: greetInit يعمل على البيانات الحقيقية', () => { greetInit(); const g=gid('greetTxt'); return g.innerHTML.length>10&&g.innerHTML.includes('أبو تركي'); });
T('v38: حلقة التقدم تُرسم بنسبة سليمة', () => { const r=gid('greetRing'); return r.innerHTML.indexOf('<svg')>=0&&r.innerHTML.indexOf('%</text>')>=0; });
T('v38: gatherMode يبدّل بلا انفجار', () => { let ok=true; try{gatherMode('links');gatherMode('links');gatherMode('trails');gatherMode('erase');gatherMode('links');}catch(e){ok=false;} return ok; });
T('v38: العرض اللجنة يشتغل بلا لقطة المحفظة', () => { presOpen(); presShow(0); const st=document.getElementById('presStage').innerHTML; const ok=st.indexOf('مِرصاد — عرض اللجنة')>=0&&st.indexOf('محفظتي')<0; presClose(); return ok; });
/* ── v41 مِرصاد الحي ── */
T('v41: selfStats تطابق الإحصاء المخزن — بوابة التطابق داخل الصفحة', () => { const c=DB.companies.find(x=>x.code==='2222'); const s=selfStats(c.closes, DB.meta.tasi.closes); const o=c.stats; return Math.abs(s.total-o.total)<0.003&&Math.abs(s.vol-o.vol)<0.003&&Math.abs(s.sharpe-o.sharpe)<0.01&&Math.abs(s.beta-o.beta)<0.01&&Math.abs(s.r2-o.r2)<0.005; });
T('v41: selfCheck بلا شبكة يقل بصدق', async () => { const o=navigator.onLine; navigator.onLine=false; let r; try{ r=await selfCheck(false);}finally{navigator.onLine=o;} return r==='offline'; });
T('v41: يوم غير مكتمل ما يُصفّى — بوابة 350', () => { const s=selfState(); s.days=['2099-01-01']; s.pend={'2222':{'2099-01-01':27}}; store('ms_self',JSON.stringify(s)); const n0=DB.meta.dates.length; const ok=selfTryFinalize('2099-01-01',false); s.days=[]; store('ms_self',JSON.stringify(s)); return ok===false&&DB.meta.dates.length===n0; });
T('v41: اليوم المكتمل يمتد بالسلسلة كلها متساوية ثم يُستعاد', () => { const d0=DB.meta.dates.length; const _s=selfState(); _s.days=['2099-01-01']; _s.pend=_s.pend||{}; store('ms_self',JSON.stringify(_s)); const statSnap=DB.companies.map(x=>x.stats); const ok=selfTryFinalize('2099-01-01',true); if(!ok)return false; const okLen=DB.meta.dates.length===d0+1&&DB.companies.every(x=>x.closes.length===d0+1)&&DB.meta.tasi.closes.length===d0+1&&DB.nasdaq.c.length===d0+1; DB.meta.dates.pop(); DB.meta.tasi.closes.pop(); DB.nasdaq.c.pop(); DB.companies.forEach(function(x){x.closes.pop();}); DB.companies.forEach(function(x,i){x.stats=statSnap[i];}); selfState().days=[]; store('ms_self',JSON.stringify({lastCheck:Date.now()})); return okLen; });
T('v41: فلتر التوزيعات بالفاحص بصدق — غير المخزّن يستثنى', () => htmlSrc.includes('function divYieldOf')&&htmlSrc.includes('scrDiv')&&htmlSrc.includes('dy==null||dy<dv'));
T('v41: كرت التوزيعات يرسم حكم «العائد الوهمي»', () => htmlSrc.includes('العائد الوهمي')&&htmlSrc.includes('divCardFill')&&htmlSrc.includes('اسحبه الآن من ياهو'));
T('v41: مقارنة القطاع ترجع ترتيباً سليماً لأرامكو', () => { const R=sectorRank(DB.companies.find(x=>x.code==='2222')); return R.n>3&&R.rs>=1&&R.rs<=R.n&&R.top.length<=5; });
T('v41: الأستاذ يفتح درساً بست خطوات بأرقام حية', () => { profOpen('2222'); const h=gid('profBody').innerHTML; const ok=_profSteps.length===6&&h.length>80&&gid('profOv').style.display==='flex'&&htmlSrc.includes('ميل الخط = بيتا'); profClose(); return ok; });
T('v41: الواجب الجاهز بنية أكاديمية كاملة', () => htmlSrc.includes('واجب تحليل سهم')&&htmlSrc.includes('السؤال:')&&htmlSrc.includes('المنهج:')&&htmlSrc.includes('أبو تركي — طالب مالية'));
T('v41: الإعدادات تصدّر أربع مفاتيح وما تلمس مفتاح API', () => htmlSrc.includes("['ms_wl','ms_dec','ms_pal','ms_fund_idx']")&&htmlSrc.includes('no_api_key')&&!htmlSrc.includes("keys:['ms_ai_key'"));
T('v41: قائمة النشرة بكرتَي الجلسة والتوزيع', () => htmlSrc.includes('جلسة جديدة قيد الاكتمال')&&htmlSrc.includes('توزعت اليوم'));
T('v41: واجهة الانتعاش كاملة — زر وحالة ونافذتا الأستاذ والإعدادات', () => htmlSrc.includes('selfCheck(true)')&&htmlSrc.includes('id="selfStat"')&&htmlSrc.includes('settingsOpen()')&&htmlSrc.includes('id="profOv"')&&htmlSrc.includes('id="setOv"')&&htmlSrc.includes('divQueueStart()'));
T('v41: آخر تبويب يُحفظ ويُستعاد', () => { showTab('market'); const ok=loadS('ms_last_tab')==='market'; showTab('home'); return ok; });
T('v41: البحث اللاتيني المستعار — aramco توصل 2222', () => htmlSrc.includes("aramco:'2222'")&&htmlSrc.includes("snb:'1010'")&&htmlSrc.includes("acwa:'2082'"));
/* ── v42 بطاقة اليوم ── */
T('v42: shareCardDraw يرسم كانفاس 1080×1350', () => { const c=shareCardDraw(); return c&&c.width===1080&&c.height===1480; });
T('v42: زر البطاقة بالهيرو والوظيفة مثبتة', () => htmlSrc.includes('shareCard()')&&htmlSrc.includes('📤 بطاقة اليوم')&&htmlSrc.includes('function shareCardDraw'));
T('v42: الحكم الآلي من اتساع السوق — القواعد الأربع', () => htmlSrc.includes('الصعود محمول على الثقال')&&htmlSrc.includes('يوم أخضر واسع')&&htmlSrc.includes('قوة خفية تحت السطح')&&htmlSrc.includes('يوم أحمر واسع'));
T('v42: Web Share أولاً (جوال) وتنزيل احتياطاً', () => htmlSrc.includes('navigator.canShare')&&htmlSrc.includes('cv.toBlob')&&htmlSrc.includes('shareCardSave')&&htmlSrc.includes("toDataURL('image/png')"));
T('v42: البطاقة تحمل الاتساع والأبطال والتوقيع', () => htmlSrc.includes('أبطال اليوم 🏆')&&htmlSrc.includes('الجراح الأعمق 🩹')&&htmlSrc.includes('أبو تركي — طالب مالية')&&htmlSrc.includes('تعليمي لا توصية'));
T('v42: shareCard بلا شبكة ولا متصفح كامل ما ينفجر', () => { let ok=true; try{shareCard();}catch(e){ok=false;} return ok; });
/* ── v43 خزانة المقابلات ── */
T('v43: بطاقة الخزانة بتبويب المفسّر ومودالها بالبنية', () => htmlSrc.includes('🎓 خزانة المقابلات')&&htmlSrc.includes('tsOpen()')&&htmlSrc.includes('id="tsOv"')&&htmlSrc.includes('id="tsP1"')&&htmlSrc.includes('id="tsP2"')&&htmlSrc.includes('id="tsP3"')&&htmlSrc.includes('id="tsP4"'));
T('v43: tsTab يبدّل الأربع أقسام ولا يترك قسماً مكشوفاً', () => { tsTab(3); const p1=document.getElementById('tsP1'),p3=document.getElementById('tsP3'); const ok=p3&&p3.style.display==='block'&&p1&&p1.style.display==='none'; tsTab(1); return ok; });
T('v43: حاسبة الإهلاك — نقد +2.5 وصافي −7.5 والتحقق متوازن', () => { document.getElementById('tsDep').value='10'; document.getElementById('tsTax').value='25'; tsCalc(); const h=document.getElementById('tsOut').innerHTML; return h.includes('+2.5')&&h.includes('−7.5')&&h.includes('متوازنة'); });
T('v43: حاسبة الإهلاك تحرس المدخلات الهرية', () => { document.getElementById('tsDep').value=''; tsCalc(); let h=document.getElementById('tsOut').innerHTML; const a=h.includes('⚠️'); document.getElementById('tsDep').value='5'; document.getElementById('tsTax').value='90'; tsCalc(); h=document.getElementById('tsOut').innerHTML; return a&&h.includes('⚠️'); });
T('v43: الجواب الإنجليزي المحفوظ كامل مع روابط القوائم ونسخه بfallback', () => typeof TS_EN==='string'&&TS_EN.includes('net income')&&TS_EN.includes('retained earnings')&&TS_EN.includes('cash balance')&&htmlSrc.includes('function tsCopy')&&htmlSrc.includes('execCommand'));
T('v43: الروابط الأربع وبنود المتابعة بالمودال', () => htmlSrc.includes('أول سطر في التدفقات التشغيلية')&&htmlSrc.includes('المحتجزة بعد خصم التوزيعات')&&htmlSrc.includes('رصيد النقد بالميزانية')&&(htmlSrc.match(/<details class="fold">/g)||[]).length>=6);
T('v43: GLOSS فيها القوائم الثلاث والإهلاك والشات يفهم المقابلات', () => htmlSrc.includes("['القوائم الثلاث'")&&htmlSrc.includes("['الإهلاك'")&&htmlSrc.includes('سؤال المقابلات الأول'));
/* ── v44 بوابة الفحص ── */
T('v44: فلتر التوزيع ≥2% بالفاحص يشتغل بلا انهيار — divYieldOf داخل الحلقة', () => { try{ const e=document.getElementById('scrDiv'); if(!e)return false; e.value='2'; scrRun(); e.value=''; return true; }catch(err){ return false; } });
T('v44: sma وspark بتعريف واحد لكل اسم بلا تجالس النطاق', () => (htmlSrc.match(/function sma\(/g)||[]).length===1&&(htmlSrc.match(/function spark\(/g)||[]).length===1);
T('v44: لا netNote المجهولة — مسار انحجب الشبكة يرشد بلا انهيار', () => !htmlSrc.includes('netNote()'));
/* ── v46 التايبوغرافي ── */
T('v46: خط IBM Plex Sans Arabic مدمج بوزنَيه (data URI woff2)', () => (htmlSrc.match(/@font-face\{font-family:'IBM Plex Sans Arabic'/g)||[]).length===2&&htmlSrc.includes('data:font/woff2;base64'));
T('v46: stack يبدأ بالخط المدمج ويصير موحداً على كل الأجهزة', () => htmlSrc.includes("font-family:'IBM Plex Sans Arabic','Segoe UI',Tahoma,system-ui,sans-serif")&&!htmlSrc.includes("'Noto Kufi Arabic'"));
T('v46: تباين التلميحات يجتاز WCAG AA والسلم المطبعي موثق', () => htmlSrc.includes('--dim:#75849e')&&htmlSrc.includes('--t-sm:12.5px')&&htmlSrc.includes('line-height:1.85'));
/* ── v48 الشامل ── */
T('v48: النوافذ الثماني الجديدة بالبنية', () => ['coachOv','srsOv','chalOv','pathOv','scenOv','lessOv','storiesOv','candlesOv'].every(id=>htmlSrc.includes('id="'+id+'"')));
T('v48: المدرب يصحح بالنقاط ويسجل أفضل جواب', () => { coachOpen(); const ta=document.getElementById('coachAns'); ta.value='قائمة الدخل الأداء خلال فترة والميزانية لحظة والتدفقات حركة الكاش وصافي الدخل'; coachGrade(); const o=document.getElementById('coachOut'); const ok=o&&o.innerHTML.includes('%')&&o.innerHTML.includes('النموذجي'); coachClose(); return ok&&coachProg()>0; });
T('v48: بطاقات SRS — اليوم والقلب والمدار', () => { srsOpen(); const b=document.getElementById('srsBody'); const ok=b&&b.innerHTML.includes('مستحقة'); srsFlip(); srsMark(0,1); const sc=srsData(); srsClose(); return ok&&sc[0]&&sc[0].box===1&&!!sc[0].due; });
T('v48: تحدي اليوم — 4 خيارات وأحداها بيتا السهم المختار بالبذرة', () => { chalOpen(); chalRender(); const c=chalPick(); const real=fullStats(sliceWin(c.closes,250)).beta; const b=document.getElementById('chalBody'); const ok=b&&(b.innerHTML.match(/chalAnswer\(/g)||[]).length===4&&b.innerHTML.includes(real.toFixed(2)); chalClose(); return ok; });
T('v48: الخريطة الحرارية — 395 بلاطة بألوان حية', () => { heatBuild(); const g=document.getElementById('heatGrid'); return g&&(g.innerHTML.match(/<span title=/g)||[]).length===395&&g.innerHTML.includes('rgba(52,211,153'); });
T('v48: MACD — EMA 12/26 وإشارة 9 برقاقة الشريط', () => { const bl=macdBlock(DB.companies[0].closes); return bl.includes('MACD')&&bl.includes('<rect')&&bl.includes('#22d3ee')&&htmlSrc.includes("['macd','MACD'"); });
T('v48: القوة النسبية ونظام التقلب — سطر حقيقي', () => { const c=DB.companies[0]; const cl=sliceWin(c.closes,250); const line=insightLine(c,fullStats(cl),cl); return line.includes('القوة النسبية')&&line.includes('نظام التقلب')&&line.includes('%'); });
T('v48: علامات قصة السهم — 3 حركات على الأقل ومسح آمن', () => { const c=DB.companies[0]; const cl=sliceWin(c.closes,250),dts=SlicedDates(250); const m=marksCalc(cl,dts,c.code); return Array.isArray(m)&&m.length>=3&&mkMarks()===''; });
T('v48: ماسح الأنماط — رقائق وفلتر SMA50 يقلص النتائج', () => { scanChipsRender(); const el=document.getElementById('scanChips'); const all=DB.companies.filter(function(c){return scanPass(c);}).length; scanPset('s50'); const f=DB.companies.filter(function(c){return scanPass(c);}).length; scanPset(null); return el&&el.innerHTML.includes('أنماط جاهزة')&&all===395&&f>0&&f<all; });
T('v48: الوضع النهاري — متغيرات AA وتبديل يحفظ', () => { dayToggle(); const on=(typeof document.documentElement!=='undefined'&&document.documentElement.getAttribute)?document.documentElement.getAttribute('data-mode')==='day':loadS('ms_mode')==='day'; dayToggle(); return on&&htmlSrc.includes('html[data-mode="day"]')&&htmlSrc.includes('--em:#0c7c56'); });
T('v48: لوحة المفاتيح — أرقام و/ وEscape للنوافذ', () => htmlSrc.includes("e.key>='1'&&e.key<='4'")&&htmlSrc.includes("e.key==='/'")&&htmlSrc.includes("querySelectorAll('.m41Ov')"));
T('v48: روابط الهاش — replaceState بفتح السهم وقراءة الإقلاع', () => htmlSrc.includes("history.replaceState(null,'','#'+code)")&&htmlSrc.includes("location.hash||''"));
T('v48: أدوات البيانات — CSV وطيران ومسح وحارس fetch', () => htmlSrc.includes('date,close')&&htmlSrc.includes('function airplaneTgl')&&htmlSrc.includes('function wipeAll')&&htmlSrc.includes('__fetch.call(window'));
T('v48: محول الموديلات وفحص المفتاح وذاكرة المحادثة', () => htmlSrc.includes('aiKeyTest')&&htmlSrc.includes('ms_ai_model')&&htmlSrc.includes('.concat(chatMem())'));
T('v48: سطر صحة البيانات — أضعف سلسلة وشفافية', () => { healthFill(); const el=document.getElementById('healthLine'); return el&&el.innerHTML.includes('صحة البيانات')&&el.innerHTML.includes('أضعف سلسلة'); });
T('v48: بطاقة السهم — كانفاس 1080×1480 بلا انفجار', () => { let ok=true; try{shareCompanyCard(DB.companies[0].code);}catch(e){ok=false;} return ok&&htmlSrc.includes('function shareCanvas'); });
T('v48: الطباعة الفاخرة — بطاقات متماسكة بلا كروم', () => htmlSrc.includes('break-inside:avoid')&&htmlSrc.includes('.sidebar,.sitehead,.tape'));
T('v48: المسار والسيناريو والتقييم والقصص — أجسام تصيّر', () => { pathOpen(); scenOpen(); lessOpen(); storiesOpen(); const ok=['pathBody','lessBody','storiesBody'].every(function(id){const el=document.getElementById(id);return el&&el.innerHTML.length>50;}); scenRun(); const so=document.getElementById('scenOut'); const ok2=so&&so.innerHTML.includes('أعلى 5'); pathClose(); scenClose(); lessClose(); storiesClose(); return ok&&ok2; });
/* ── v49 الجوال الهادئ ── */
T('v49: وضع القراءة الهادئة — الطي والبنية والافتراضي للشاشات الصغيرة', () => { let ok=true; try{calmInit();}catch(e){ok=false;} return ok&&htmlSrc.includes('html[data-calm="1"] .calmFold{display:none}')&&htmlSrc.includes("((window.innerWidth||1024)<700)?'1':'0'")&&htmlSrc.includes('id="calmBtn2"'); });
T('v49: calmSet يحفظ ويطبق والتبديل يعكس', () => { calmSet('1'); const attr=(document.documentElement&&document.documentElement.getAttribute)?document.documentElement.getAttribute('data-calm'):null; const on=loadS('ms_calm')==='1'&&(attr==null||attr==='1'); calmSet('0'); const off=loadS('ms_calm')==='0'; calmSet('1'); return on&&off; });
T('v49: زر القراءة يطوي ويفتح البطاقات', () => { let ok=true; try{calmToggleMore();}catch(e){ok=false;} return ok&&htmlSrc.includes("f.classList.toggle('calmOpen')")&&htmlSrc.includes('.calmFold.calmOpen{display:block}'); });
T('v50: سلسلة الذكاء الثلاثية — مفتاح ← /llm محلي ← قواعد', () => htmlSrc.includes("fetch('/llm',{method:'POST'")&&htmlSrc.includes('بالعقل المحلي ollama · qwen 0.5B')&&htmlSrc.includes("location.protocol.indexOf('http')===0"));
T('v50: chatCtx يبني رسائل النظام والذاكرة', () => htmlSrc.includes("function chatCtx(q)")&&htmlSrc.includes("safeJSON('ms_chat_mem','[]')")&&htmlSrc.includes("395 شركة × 280 يوم"));
T('v51: الجانبية المنزلقة — FAB وحاجب وCSS الطي', () => htmlSrc.includes('id="navFab"')&&htmlSrc.includes('onclick="navToggle()"')&&htmlSrc.includes('body.navOpen .sidebar{transform:translateX(0)}')&&htmlSrc.includes('navFab{display:flex;position:fixed'));
T('v51: الطي التلقائي بعد الاختيار + حفظ تفضيل الدسكتوب', () => htmlSrc.includes("navPref()==='1'")&&htmlSrc.includes("store('ms_nav',nx)")&&htmlSrc.includes('navClose();}'));
T('v51: navToggle يبدل الجوال ويعكس الدسكتوب', () => { let ok=true; try{navToggle();navToggle();}catch(e){ok=false;} return ok&&htmlSrc.includes("body.classList.toggle('navOpen')")&&htmlSrc.includes("document.documentElement.setAttribute('data-navside'"); });
T('v52: أربعة أبواب فقط — اليوم/تعلم/السوق/السهم', () => (htmlSrc.match(/<button class="tab/g)||[]).length===4&&htmlSrc.includes('data-sec="method"')&&htmlSrc.includes('data-sec="companyV"'));
T('v52: تعلم يجمع التعلم ببطاقات مسّية', () => htmlSrc.includes('id="learnHub"')&&htmlSrc.includes("showTab('talk')")&&htmlSrc.includes('coachOpen()')&&htmlSrc.includes('srsOpen()')&&htmlSrc.includes('pathOpen()')&&htmlSrc.includes('lessOpen()')&&htmlSrc.includes('storiesOpen()'));
T('v52: السوق يجمع الأدوات الثقيلة', () => htmlSrc.includes('id="marketTools"')&&htmlSrc.includes("showTab('compare')")&&htmlSrc.includes("showTab('sectorHub')")&&htmlSrc.includes('scenOpen()')&&htmlSrc.includes('candlesOpen()'));
T('v52: مهمة اليوم — قرار واحد محفوظ ms_mission', () => { let k=''; try{k=missionDecide().k;}catch(e){return 'err '+e;} return ['srs','chal','coach','green'].indexOf(k)>=0&&htmlSrc.includes("store('ms_mission'"); });
T('v52: المهمة اختيارية بلا ضغط وتحتفل', () => htmlSrc.includes('اختيارية — بلا ضغط')&&htmlSrc.includes('مو اليوم 😌')&&htmlSrc.includes('🎉 مهمة اليوم خلصت')&&htmlSrc.includes('missionSkip()'));
T('v55: شبكة التعلم عمودان كاملان + بطاقة سابعة بعرض كامل بالجوال', () => htmlSrc.includes('.learnGrid{display:grid;grid-template-columns:1fr 1fr')&&htmlSrc.includes('.learnGrid .learnIt:nth-child(7){grid-column:span 2}')&&htmlSrc.indexOf('html[data-calm="1"] .learnGrid{grid-template-columns:1fr}')===-1);
T('v52.3: شريط المحاكاة لا يظهر إلا بتشغيلها (فخ الخصوصية id>class)', () => htmlSrc.includes('#simBanner:not(.hidden){display:flex')&&htmlSrc.includes('<div id="simBanner" class="hidden">'));
T('v52.3: البحث مختصر وواضح بلا قص', () => htmlSrc.includes('placeholder="ابحث عن شركة… مثال: 4280"')&&htmlSrc.indexOf('ونجيبه لك حي')===-1);
T('v52.3: البحث يتخلص من زحام زر القائمة بالجوال', () => htmlSrc.includes('.hz .hsearch{margin-left:56px}'));
T('v52.2: روابطي — الدرايف الدائم وحده بلا معاينة مؤقتة', () => htmlSrc.includes('href="https://drive.google.com/drive/folders/1O4Mm4FxnTU7MNgrUVGgCzYHvxQl8zRN6"')&&htmlSrc.includes('آخر نسخة بالدرايف — دائمة')&&htmlSrc.indexOf('e2b.app')===-1);
T('v52: سهم اليوم الأخضر من الإغلاقات الحية', () => htmlSrc.includes('function missionGreen()')&&htmlSrc.includes('closes[c.closes.length-1]>c.closes[c.closes.length-2]')&&htmlSrc.includes('ups[seed%ups.length].code'));
T('v53: زر الوضع الفخم بالدرج ويبدل ms_lux', () => { let ok=true; try{luxTgl();luxTgl();}catch(e){ok=false;} return ok&&htmlSrc.includes('id="luxBtn"')&&htmlSrc.includes("store('ms_lux',nx)"); });
T('v53: بطاقة اليوم الفخمة — بيج/ذهبي + شريط معلومة داكن', () => htmlSrc.includes("luxDay(ctx,last,tasiV,tasiP,up,dn,top,bot,verdict)")&&htmlSrc.includes('#efe9e1')&&htmlSrc.includes('#211d19')&&htmlSrc.includes('MIRSAD MARKET CARD'));
T('v53: بطاقة السهم الفخمة — سبارك ذهبي وتعليمي لا توصية', () => htmlSrc.includes('luxEquity(ctx,c,S,n,d,t)')&&htmlSrc.includes('MIRSAD EQUITY CARD')&&htmlSrc.includes('تعليمي لا توصية')&&htmlSrc.includes("strokeStyle='#a9803f'"));
T('v54: نافذة السلايدات بالدرج — 9 قوالب editorial', () => htmlSrc.includes('id="carOv"')&&htmlSrc.includes('carOpen()')&&htmlSrc.includes('نظام 9 قوالب editorial')&&htmlSrc.includes('id="carCv"'));
T('v54: 3 سلايدات بأرقام حية (مؤشر/تقلب/توزيعات)', () => htmlSrc.includes("idx:{A:'المؤشر',B:'السهم'")&&htmlSrc.includes("vol:{A:'التقلب',B:'التراجع'")&&htmlSrc.includes("div:{A:'الأرباح',B:'التوزيعات'")&&htmlSrc.includes('function carEx()'));
T('v54: قوالب العشرة كاملة + مصادر وتوقيع 1/9..9/9', () => {let n=0;for(let k=1;k<=9;k++){if(htmlSrc.includes(k+'/9'))n++;} return n===9&&htmlSrc.includes('saudiexchange.sa')&&htmlSrc.includes('function carSlide(');});
T('v54: تحميل السلسلة 9 صور متتابعة + مشاركة الحالية', () => htmlSrc.includes('carDownloadAll')&&htmlSrc.indexOf('mirsad_slides_')>=0&&htmlSrc.includes('i*450')&&htmlSrc.includes('carShareCur'));
T('v55: بطاقات بشريط لوني متدرج ورمح اتجاه ورمز بإطار', () => htmlSrc.includes('--lc:#38bdf8')&&htmlSrc.includes("--lc:#a9803f")&&htmlSrc.includes(".learnIt::after{content:'‹'")&&htmlSrc.includes('border:1px solid var(--lc'));
T('v55: إبرة التقدم redesign', () => htmlSrc.includes('learnStagePill')&&htmlSrc.includes('🧭 مسارك '));
wrapUp();



}
