/* ═══════════════════════════════════════════════════════
   MÀN HÌNH ĐỘI CHƠI (ĐIỆN THOẠI)
   ═══════════════════════════════════════════════════════ */

const $ = (id) => document.getElementById(id);
const SHAPES = { A: '▲', B: '◆', C: '●', D: '■' };

let ws = null, round = null, myAnswer = null, manual = false;
let me = null, tick = null, deadline = 0, reconnectDelay = 800;

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sign = (n) => (n > 0 ? '+' + n : String(n));

function fmt(md) {
  return esc(md).split('\n\n').map(p => {
    p = p.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
    return p.startsWith('&gt; ') ? `<blockquote>${p.slice(5)}</blockquote>` : `<p style="margin:0 0 8px">${p}</p>`;
  }).join('');
}

function show(id) {
  ['scJoin', 'scWait', 'scAnswer', 'scResult', 'scEnd'].forEach(s => $(s).classList.toggle('hidden', s !== id));
}

function sendMsg(type, payload = {}) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type, ...payload }));
}

function statsHtml(stats, delta) {
  const row = (cls, icon, label, key) => {
    const v = stats[key];
    const d = delta ? delta[key] : 0;
    return `<div class="stat ${cls}">
      <div class="lbl">${icon} ${label}</div>
      <div class="val">${v}${d ? `<span class="delta ${d > 0 ? 'up' : 'down'}">${sign(d)}</span>` : ''}</div>
      <div class="bar"><i style="width:${Math.min(100, v / 3)}%"></i></div>
    </div>`;
  };
  return `<div class="stats">
    ${row('eco', '💰', 'Kinh tế', 'eco')}
    ${row('hap', '❤️', 'Hạnh phúc', 'hap')}
    ${row('edu', '📚', 'Giáo dục', 'edu')}
  </div>`;
}

/** Đặt huy hiệu trạng thái tròn (thay cho emoji cỡ lớn của bản cũ).
 *  tone: '' | 'ok' | 'bad' | 'gold', extra: thêm class ví dụ 'big' */
function setMark(id, glyph, tone = '', extra = '') {
  const el = $(id);
  el.className = ['mark', tone, extra].filter(Boolean).join(' ');
  el.textContent = glyph;
}

/* ---------- kết nối ---------- */

function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}/ws`);

  ws.onopen = () => {
    reconnectDelay = 800;
    $('dot').className = 'dot on';
    const code = localStorage.getItem('gdCode');
    const token = localStorage.getItem('gdToken');
    if (code && token) sendMsg('player:rejoin', { code, token });
  };

  ws.onclose = () => {
    $('dot').className = 'dot off';
    clearInterval(tick);
    setTimeout(connect, reconnectDelay);
    reconnectDelay = Math.min(reconnectDelay * 1.6, 8000);
  };

  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    (handlers[m.type] || (() => {}))(m);
  };
}

const handlers = {
  'player:joined'(m) {
    localStorage.setItem('gdCode', m.code);
    localStorage.setItem('gdToken', m.token);
    $('who').textContent = `${m.avatar} ${m.name}`;
    if (!m.resumed) {
      setMark('waitIcon', '✓', 'ok');
      $('waitTitle').textContent = 'Đã vào phòng';
      $('waitText').textContent = 'Nhìn lên màn hình lớn và chờ người dẫn bắt đầu nhé.';
      show('scWait');
    }
  },

  'player:self'(m) {
    me = m.team;
    $('waitStats').innerHTML = statsHtml(me.stats);
    $('endStats').innerHTML = statsHtml(me.stats);
    if (m.phase === 'lobby') show('scWait');
  },

  'room:manual'(m) {
    manual = m.on;
    if (manual && !$('scAnswer').classList.contains('hidden')) renderQuestion();
  },

  async 'round:start'(m) {
    round = m.round; deadline = m.deadline; myAnswer = null;
    $('roundLbl').textContent = `Vòng ${round.index + 1}/${round.total}`;
    renderQuestion();
    show('scAnswer');
    // Overlay che luôn các nút nên đội không bấm sớm được; server cũng chặn thêm một lớp nữa
    if (m.intro) await playEventIntro(m.intro);
    // Giấy vụn rơi SUỐT vòng sự kiện, không chỉ lúc công bố
    if (round.type !== 'situation') startEventAmbient(round.finalBlock ? 'case' : 'theory');
    else stopEventAmbient();
    startTimer();
  },

  'player:answered'(m) { myAnswer = m.option; renderQuestion(); },

  'round:reveal'(m) { clearInterval(tick); stopEventAmbient(); renderResult(m); show('scResult'); },

  'game:over'(m) {
    clearInterval(tick); stopEventAmbient();
    const r = m.myRank;
    setMark('endIcon', String(r), r <= 3 ? 'gold' : '', 'big');
    $('endTitle').textContent = r === 1 ? 'Gia đình cân bằng nhất' : `Xếp hạng ${r}`;
    $('endSub').innerHTML = m.me
      ? `Điểm cân bằng cuối cùng: <b>${m.me.score}</b><br>
         <small style="opacity:.8">Yếu nhất: ${m.me.weakestLabel} ${m.me.weakest} × 3</small>
         ${m.early ? `<br><small style="opacity:.7">Kết thúc sớm ở vòng ${m.stoppedAt}/${m.totalRounds}</small>` : ''}`
      : '';
    if (m.me) $('endStats').innerHTML = statsHtml(m.me.stats);
    show('scEnd');
  },

  'game:reset'() {
    myAnswer = null; round = null; stopEventAmbient();
    setMark('waitIcon', '↻');
    $('waitTitle').textContent = 'Đã đặt lại';
    $('waitText').textContent = 'Chỉ số về 50. Chờ người dẫn bắt đầu lại.';
    show('scWait');
  },

  'error'(m) {
    if (!$('scJoin').classList.contains('hidden')) {
      $('joinErr').textContent = m.message;
      $('joinErr').classList.remove('hidden');
      $('btnJoin').disabled = false;
    } else if (/không tìm thấy|không còn tồn tại|bị xoá/i.test(m.message)) {
      localStorage.removeItem('gdCode');
      localStorage.removeItem('gdToken');
      $('joinErr').textContent = m.message;
      $('joinErr').classList.remove('hidden');
      show('scJoin');
    }
  }
};

/* ---------- render ---------- */

const pillClass = (r) => r.type !== 'theory' ? '' : (r.finalBlock ? 'case' : 'theory');

function renderQuestion() {
  $('scAnswer').classList.toggle('ev-on', round.type !== 'situation');
  $('scAnswer').classList.toggle('ev-case', !!round.finalBlock);
  $('pTag').className = 'pill ' + pillClass(round);
  $('pTag').textContent = round.tag;
  $('pTitle').textContent = round.title;
  $('pText').textContent = round.text;

  $('pOptions').innerHTML = round.options.map(o => `
    <button class="opt opt-${o.key} ${myAnswer && myAnswer !== o.key ? 'dim' : ''} ${myAnswer === o.key ? 'chosen' : ''}"
            data-opt="${o.key}" ${myAnswer || manual ? 'disabled' : ''}>
      <span class="kk">${o.key}</span>
      <span>${esc(o.text)}</span>
    </button>`).join('');

  $('pOptions').querySelectorAll('[data-opt]').forEach(b => {
    b.onclick = () => {
      if (myAnswer || manual) return;
      myAnswer = b.dataset.opt;
      renderQuestion();
      sendMsg('player:answer', { option: myAnswer });
      if (navigator.vibrate) navigator.vibrate(40);
    };
  });

  $('pStatus').textContent = manual
    ? 'Chế độ thủ công — giơ bảng đáp án, người dẫn sẽ bấm giúp'
    : myAnswer
      ? `Đã chọn ${myAnswer}. Chờ các đội khác…`
      : 'Chọn một phương án';
}

function startTimer() {
  clearInterval(tick);
  const paint = () => {
    const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    $('roundLbl').textContent = `Vòng ${round.index + 1}/${round.total} · ${left}s`;
    if (left <= 0) clearInterval(tick);
  };
  paint();
  tick = setInterval(paint, 300);
}

function renderResult(m) {
  const r = m.me || {};
  const isSit = m.roundType === 'situation';
  if (round) $('roundLbl').textContent = `Vòng ${round.index + 1}/${round.total}`;

  if (!r.answer) {
    setMark('resIcon', '–', 'bad');
    $('resTitle').textContent = 'Đội chưa kịp trả lời';
    $('resSub').textContent = isSit ? 'Gia đình trì trệ, các chỉ số giảm nhẹ.' : 'Không được cộng điểm vòng này.';
  } else if (isSit) {
    const good = (r.delta.eco + r.delta.hap + r.delta.edu) > 8;
    setMark('resIcon', r.answer, good ? 'ok' : '');
    $('resTitle').textContent = `Đội chọn ${r.answer}${m.best === r.answer ? ' — phương án tối ưu' : ''}`;
    $('resSub').textContent = good ? 'Quyết định này giúp gia đình đi lên.' : 'Quyết định này có cái giá của nó.';
  } else {
    setMark('resIcon', r.correct ? '✓' : '✕', r.correct ? 'ok' : 'bad');
    // r.gained = bonus cơ bản + thưởng tốc độ, đã cộng thật vào cả 3 chỉ số
    $('resTitle').textContent = r.correct
      ? `Chính xác! +${r.gained} cả 3 chỉ số`
      : `Chưa đúng — đáp án là ${m.correctKey}`;
    if (!r.correct) {
      $('resSub').textContent = 'Ghi lại để nhớ nhé.';
    } else if (r.speed) {
      // Nói rõ đồng hồ còn bao nhiêu giây lúc bấm, để đội thấy được cách tính
      $('resSub').innerHTML =
        `Cơ bản +${m.bonus} <b class="fast">⚡ nhanh +${r.speed}</b>` +
        (round ? `<br><small style="opacity:.75">Bấm khi đồng hồ còn ${r.secondsLeft}/${round.seconds} giây</small>` : '');
    } else if (m.speedMax) {
      $('resSub').textContent = 'Đúng rồi, nhưng bấm sát giờ nên không được thưởng tốc độ.';
    } else {
      $('resSub').textContent = 'Kiến thức vững thì gia đình vững.';
    }
  }

  $('resStats').innerHTML = statsHtml(r.stats || (me ? me.stats : { eco: 50, hap: 50, edu: 50 }), r.delta);
  $('resLesson').innerHTML = '<span class="lh">Liên hệ lý thuyết</span>' + fmt(m.lesson);
  $('resRank').textContent = m.myRank ? `Đội đang xếp hạng ${m.myRank}` : '';
}

/* ---------- vào phòng ---------- */

$('btnJoin').onclick = () => {
  const code = $('inCode').value.trim().toUpperCase();
  const name = $('inName').value.trim();
  $('joinErr').classList.add('hidden');
  if (code.length !== 4) { $('joinErr').textContent = 'Mã phòng gồm 4 ký tự.'; $('joinErr').classList.remove('hidden'); return; }
  if (!name) { $('joinErr').textContent = 'Hãy nhập tên đội.'; $('joinErr').classList.remove('hidden'); return; }
  $('btnJoin').disabled = true;
  sendMsg('player:join', { code, name });
  setTimeout(() => { $('btnJoin').disabled = false; }, 2500);
};

$('inName').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); });
$('inCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase(); });

// Mã phòng có sẵn khi quét QR: /play?c=ABCD
const pre = new URLSearchParams(location.search).get('c');
if (pre) $('inCode').value = pre.toUpperCase();

connect();
