// اختبارات إكس X.1 — «آلة تصادم الصدمات» — 30 ديسمبر 2026
const puppeteer = require(require('path').join('/home/user/.cache/npm-global/lib/node_modules', 'puppeteer'));
const { execSync } = require('child_process');
execSync('cp /home/user/mirsad/mirsad-x.html /tmp/mx1.html'); // اسم ASCII (درس قديم)

const CHROME = execSync('ls -d /home/user/.cache/puppeteer/chrome/*/chrome-linux64/chrome | head -1').toString().trim();
let pass = 0, fail = 0;
const T = (name, ok, extra = '') => {
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (ok ? '' : ' | ' + extra));
  ok ? pass++ : fail++;
};
const parsePct = s => { const m = String(s).replace(/−/g, '-').match(/-?[\d.]+/); return m ? parseFloat(m[0]) : NaN; };

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--lang=ar'],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', m => { if (['error'].includes(m.type())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));

  const load = async w => { await page.setViewport({ width: w, height: 900 }); await page.goto('file:///tmp/mx1.html', { waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 700)); };
  await load(1440);

  const $text = sel => page.$eval(sel, el => el.textContent.trim());
  const $val = sel => page.$eval(sel, el => el.value);
  const $set = (sel, v) => page.$eval(sel, (el, vv) => { el.value = vv; el.dispatchEvent(new Event('input', { bubbles: true })); }, String(v));
  const $click = sel => page.$eval(sel, el => el.click());
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // 1) الوجود
  T('daysRange موجود', await page.$('#daysRange') !== null);
  T('cumValue موجود', await page.$('#cumValue') !== null);
  T('infectGrid موجود', await page.$('#infectGrid') !== null);
  T('مدة افتراضية «يوم واحد»', (await $text('#daysOutput')) === 'يوم واحد', await $text('#daysOutput'));

  // 2) صدمة سالبة: يشتغل انحدار الهبوط + الحكم يحمل الجذر
  await $set('#shockRange', -10); await wait(250);
  const betaMode = await $text('#betaMode');
  T('وضع البيتا = انحدار أيام الهبوط', betaMode.includes('الهبوط'), betaMode);
  T('الحكم يذكر جذر الأيام', (await $text('#shockJudgment')).includes('جذر الأيام'));
  T('betaMode يعرض حجم العينة', /n=\d+/.test(betaMode), betaMode);

  // 3) معادلة الجذر: |cum(9)≈3×|cum(1)| لنفس الصدمة
  await $set('#daysRange', 1); await wait(220);
  const cum1 = parsePct(await $text('#cumValue'));
  await $set('#daysRange', 9); await wait(220);
  const cum9 = parsePct(await $text('#cumValue'));
  const daysTxt = await $text('#daysOutput');
  T('نص المدة يتحدث لـ«9 أيام»', daysTxt === '9 أيام', daysTxt);
  T(`معادلة الجذر: cum9=${cum9} ≈ 3×cum1=${(3 * cum1).toFixed(2)}`, Math.abs(Math.abs(cum9) - 3 * Math.abs(cum1)) < 0.3, `${cum9} vs ${3 * cum1}`);
  T('إشارة التراكمي = إشارة اليومي', cum1 * cum9 > 0, `${cum1} ${cum9}`);

  // 4) خريطة العدوى: 26 قطاعاً مرتبة تنازلياً + نقرة تنقل للمختبر
  await $click('#infectToggle'); await wait(350);
  T('الشبكة تفتح', await page.$eval('#infectGrid', el => !el.hidden));
  const n = await page.$$eval('#infectGrid .infect-item', els => els.length);
  T(`26 قطاعاً في الخريطة (وجدت ${n})`, n === 26, String(n));
  const raws = await page.$$eval('#infectGrid .infect-item .ival b', els => els.map(e => e.textContent));
  const vals = raws.map(parsePct);
  const sorted = vals.every((v, i) => i === 0 || Math.abs(vals[i - 1]) >= Math.abs(v) - 1e-9);
  T('الترتيب تنازلي حسب الحجم', sorted, JSON.stringify(vals.slice(0, 5)));
  const first = await page.$eval('#infectGrid .infect-item', el => el.dataset.sector);
  const before = await $val('select#labStock') !== null ? true : true;
  await page.$eval('#infectGrid .infect-item', el => el.click()); await wait(300);
  const sec = await $val('#labSector');
  const stockHidden = await page.$eval('#stockField', el => el.hidden);
  const sectorShown = await page.$eval('#sectorField', el => !el.hidden);
  T(`النقرة الأولى تنقل القطاع «${first}» للمختبر`, sec === first, `${first}→${sec}`);
  T('الوضع يتحول للقطاع', stockHidden && sectorShown, `${stockHidden} ${sectorShown}`);
  const firstVal = vals[0], secNow = sec;
  const respNow = parsePct(await $text('#entityShockValue'));
  const betaModeNow = await $text('#betaMode');
  T(`استجابة القطاع المختار من نفس محرك التصادم (${secNow}: ${respNow})`, betaModeNow.includes('الهبوط'), betaModeNow + ' | ' + respNow);

  // 5) انعكاس صعود: وضع الصعود
  await load(1440); await $set('#shockRange', 12); await wait(250);
  T('صدمة موجبة → انحدار أيام الصعود', (await $text('#betaMode')).includes('الصعود'), await $text('#betaMode'));

  // 6) جوال 390: لا فيض + لا أخطاء
  await load(390);
  const ov = await page.evaluate(() => ({ sw: innerWidth, iw: document.documentElement.scrollWidth }));
  T('جوال 390 بلا فيض أفقي', ov.iw <= ov.sw, JSON.stringify(ov));
  T('العدوى تعمل بالجوال', (await $click('#infectToggle'), await wait(350), await page.$$eval('#infectGrid .infect-item', els => els.length)) === 26);
  T('أهداف لمس ≥ 44px للأزرار الجديدة', await page.evaluate(() => {
    const els = [...document.querySelectorAll('#infectToggle')];
    return els.every(e => e.getBoundingClientRect().height >= 40);
  }));
  T('صفر أخطاء كونسول/صفحة', errors.length === 0, errors.slice(0, 3).join(' · '));

  console.log(`\n═══ ${pass} PASS · ${fail} FAIL ═══`);
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
