/* Chụp ảnh màn hình để soi giao diện.
   Cài rời, KHÔNG ghi vào package.json (xem bẫy #4 trong CLAUDE.md):
     npm i playwright-core --no-save
   Dùng trình duyệt đã có sẵn trên máy nên không phải tải Chromium về. */
const { chromium } = require('playwright-core');
const path = require('path');
const os = require('os');
const w = ms => new Promise(r => setTimeout(r, ms));

const OUT = process.env.SHOTS_DIR || path.join(os.tmpdir(), 'gdhp-shots');
require('fs').mkdirSync(OUT, { recursive: true });
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name), fullPage: false });

/** Ưu tiên trình duyệt hệ thống; chỉ dùng bản Playwright tải về nếu có. */
async function launch() {
  const tries = [
    { channel: 'msedge' },
    { channel: 'chrome' },
    { executablePath: '/opt/pw-browsers/chromium' },
    {}
  ];
  for (const opt of tries) {
    try { return await chromium.launch(opt); } catch { /* thử cách kế tiếp */ }
  }
  throw new Error('Không tìm thấy trình duyệt nào để chạy (thử msedge, chrome, chromium).');
}

(async () => {
  const b = await launch();

  const host = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  host.on('console', m => { if (m.type() === 'error') errs.push('HOST: ' + m.text()); });
  host.on('pageerror', e => errs.push('HOST pageerror: ' + e.message));

  await host.goto('http://localhost:3000/host');
  await host.click('#btnCreate');
  await host.waitForSelector('#bigCode:not(:empty)');
  const code = await host.textContent('#bigCode');

  // 3 đội vào bằng "điện thoại"
  const phones = [];
  for (let i = 1; i <= 3; i++) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true })).newPage();
    p.on('pageerror', e => errs.push(`P${i} pageerror: ` + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(`P${i}: ` + m.text()); });
    await p.goto('http://localhost:3000/play?c=' + code);
    await p.fill('#inName', ['Tổ ấm', 'Nếp nhà', 'Sum vầy'][i - 1]);
    await p.click('#btnJoin');
    phones.push(p);
  }
  await w(600);
  await shot(host, 's1-lobby.png');
  await shot(phones[0], 's2-phone-wait.png');

  await host.click('#btnStart');
  await w(700);
  await shot(host, 's3-question.png');
  await shot(phones[0], 's4-phone-q.png');

  await phones[0].click('[data-opt="C"]');
  await phones[1].click('[data-opt="A"]');
  await w(400);
  await shot(phones[0], 's5-phone-chosen.png');

  await host.click('#btnReveal');
  await w(900);
  await shot(host, 's6-reveal.png');
  await shot(phones[0], 's7-phone-result.png');

  // Nhảy nhanh tới vòng 4 — vòng lý thuyết, có màn công bố câu sự kiện
  for (let i = 0; i < 2; i++) { await host.click('#btnNext'); await w(350); await host.click('#btnReveal'); await w(600); }
  await host.click('#btnNext');
  await w(1400);                       // giữa màn công bố, lúc pháo hoa đang nở
  await shot(host, 's8a-event-intro.png');
  await shot(phones[0], 's8b-phone-event.png');
  await w(2200);                       // overlay vừa tắt
  await shot(host, 's8c-event-question.png');
  await w(4000);                       // giữa vòng: tàn lửa + viền chảy đang chạy
  await shot(host, 's8d-event-ambient.png');
  await shot(phones[0], 's8e-phone-ambient.png');
  await host.click('#btnReveal'); await w(700);
  await shot(host, 's8-theory-reveal.png');

  // Nhảy tới cuối để xem bục trao giải
  for (let i = 0; i < 11; i++) { await host.click('#btnNext'); await w(280); await host.click('#btnReveal'); await w(450); }
  await host.click('#btnNext'); await w(800);
  await shot(host, 's9-podium.png');
  await shot(phones[0], 's10-phone-end.png');

  console.log('Ảnh lưu tại:', OUT);
  console.log('Mã phòng:', code);
  console.log(errs.length ? '❌ LỖI CONSOLE:\n' + errs.join('\n') : '✅ Không có lỗi console nào');
  await b.close();
})();
