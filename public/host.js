/* ═══════════════════════════════════════════════════════
   MÀN HÌNH NGƯỜI DẪN (HOST)
   ═══════════════════════════════════════════════════════ */

const $ = (id) => document.getElementById(id);
const SHAPES = { A: '▲', B: '◆', C: '●', D: '■' };

let ws = null;
let state = null;        // host:state gần nhất
let round = null;        // vòng đang chạy
let deadline = 0;
let tick = null;
let manual = false;
let reconnectDelay = 800;
let lastAnswered = 0;    // số đội đã chốt ở lần host:state trước, để biết lúc nào cần kêu tiếng báo

/* ---------- tiện ích ---------- */

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Định dạng nhẹ cho phần liên hệ giáo trình: **đậm**, > trích dẫn */
function fmt(md) {
  return esc(md)
    .split('\n\n').map(p => {
      p = p.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
           .replace(/\*(.+?)\*/g, '<em>$1</em>');
      return p.startsWith('&gt; ')
        ? `<blockquote>${p.slice(5)}</blockquote>`
        : `<p style="margin:0 0 8px">${p}</p>`;
    }).join('');
}

const sign = (n) => (n > 0 ? '+' + n : String(n));
const efxHtml = (e) =>
  `<span class="efx">💰 ${sign(e[0])}</span><span class="efx">❤️ ${sign(e[1])}</span><span class="efx">📚 ${sign(e[2])}</span>`;

/* Nhạc nền theo màn. `scQuestion` không nằm ở đây vì vòng sự kiện dùng
   bản nhạc khác — chỗ đó do `round:start` tự chọn. */
const MUSIC_FOR = { scSetup: 'lobbyHost', scLobby: 'lobbyHost', scReveal: 'ingame', scOver: 'lobbyHost' };

function show(id) {
  ['scSetup', 'scLobby', 'scQuestion', 'scReveal', 'scOver'].forEach(s => $(s).classList.toggle('hidden', s !== id));
  if (MUSIC_FOR[id]) Sound.music(MUSIC_FOR[id]);
}

function setConn(status, text) {
  $('dot').className = 'dot ' + status;
  $('connTxt').textContent = text;
}

function sendMsg(type, payload = {}) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type, ...payload }));
}

/* ---------- kết nối ---------- */

function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}/ws`);

  ws.onopen = () => {
    reconnectDelay = 800;
    setConn('on', 'Đã kết nối');
    const code = sessionStorage.getItem('hostCode');
    const token = sessionStorage.getItem('hostToken');
    if (code && token) sendMsg('host:resume', { code, hostToken: token, origin: location.origin });
  };

  ws.onclose = () => {
    setConn('off', 'Mất kết nối — đang thử lại…');
    clearInterval(tick);
    setTimeout(connect, reconnectDelay);
    reconnectDelay = Math.min(reconnectDelay * 1.6, 8000);
  };

  ws.onerror = () => setConn('off', 'Lỗi kết nối');

  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    const fn = handlers[m.type];
    if (fn) fn(m);
  };
}

const handlers = {
  'room:created'(m) {
    sessionStorage.setItem('hostCode', m.code);
    sessionStorage.setItem('hostToken', m.hostToken);
    $('codeChip').classList.remove('hidden');
    $('codeChip').textContent = m.code;
    $('bigCode').textContent = m.code;
    $('qrImg').src = m.qr;
    $('joinUrl').textContent = m.joinUrl.replace(/^https?:\/\//, '');
    applyState(m.state);
    if (m.state.phase === 'lobby') show('scLobby');
  },

  'host:state'(m) { applyState(m.state); },

  async 'round:start'(m) {
    round = m.round;
    deadline = m.deadline;
    renderQuestion();
    // Hiện câu hỏi TRƯỚC rồi mới phủ overlay lên, để lúc overlay mờ đi là lộ ra
    // câu hỏi mới luôn — không loé thấy màn công bố của vòng trước.
    show('scQuestion');
    // Đồng hồ chỉ chạy sau khi màn công bố tắt. Server đã cộng intro.ms vào
    // hạn chót nên các đội không bị mất giây trả lời nào.
    if (m.intro) {
      Sound.music(null);        // im nhạc nền để tiếng thông báo nghe rõ hẳn
      Sound.sfx('event');
      await playEventIntro(m.intro);
    }
    const isEvent = round.type !== 'situation';
    Sound.music(isEvent ? 'eventTime' : 'ingame');
    // Giấy vụn rơi SUỐT vòng sự kiện, không chỉ lúc công bố
    if (isEvent) startEventAmbient(round.finalBlock ? 'case' : 'theory');
    else stopEventAmbient();
    startTimer();
  },

  'round:reveal'(m) { clearInterval(tick); stopEventAmbient(); renderReveal(m); show('scReveal'); },

  'game:over'(m) { clearInterval(tick); stopEventAmbient(); renderOver(m.standings, m); show('scOver'); },

  'game:reset'() { stopEventAmbient(); show('scLobby'); },

  'error'(m) {
    if ($('scSetup').classList.contains('hidden')) alert(m.message);
    else $('setupErr').textContent = m.message;
    // Token cũ không dùng được nữa → về màn tạo phòng
    if (/khôi phục/i.test(m.message)) {
      sessionStorage.removeItem('hostCode');
      sessionStorage.removeItem('hostToken');
      show('scSetup');
    }
  }
};

/* ---------- áp trạng thái ---------- */

function applyState(s) {
  state = s;
  manual = s.manualMode;
  $('chkManual').checked = manual;
  $('manualBanner').classList.toggle('hidden', !manual);
  $('manualPanel').classList.toggle('hidden', !manual);
  $('roundLbl').classList.toggle('hidden', s.roundIndex < 0);
  if (s.roundIndex >= 0) $('roundLbl').textContent = `Vòng ${s.roundIndex + 1}/${s.totalRounds}`;

  renderTeams();
  if (s.phase === 'question') {
    const done = s.teams.filter(t => t.answered).length;
    // Kêu một tiếng mỗi khi có thêm đội chốt đáp án. So với lần trước chứ không
    // phát theo từng host:state, vì server gửi state cả khi có đội vào/ra.
    if (done > lastAnswered) Sound.sfx('notify');
    lastAnswered = done;
    $('qCount').textContent = `${done}/${s.teams.length}`;
    if (manual) renderManual();
  } else {
    lastAnswered = 0;
  }
}

function renderTeams() {
  const g = $('teamGrid');
  const teams = state ? state.teams : [];
  $('teamCount').textContent = `(${teams.length})`;
  $('teamEmpty').classList.toggle('hidden', teams.length > 0);
  $('btnStart').disabled = teams.length === 0;

  g.innerHTML = teams.map(t => `
    <div class="team ${t.answered ? 'answered' : ''} ${t.connected ? '' : 'off'}">
      <span class="av">${t.avatar}</span>
      <div>
        <div class="nm">${esc(t.name)}</div>
        <div class="sc">${t.connected ? 'Sẵn sàng' : 'Ngoại tuyến'}</div>
      </div>
      <button class="x" data-remove="${t.id}" title="Xoá đội">✕</button>
    </div>`).join('');

  g.querySelectorAll('[data-remove]').forEach(b => {
    b.onclick = () => {
      if (confirm('Xoá đội này khỏi phòng?')) sendMsg('host:removeTeam', { teamId: b.dataset.remove });
    };
  });
}

/* ---------- câu hỏi ---------- */

/* Câu lý thuyết lẻ giữa ván tô tím, cụm lý thuyết chặng cuối tô cam đào. */
const pillClass = (r) => r.type !== 'theory' ? '' : (r.finalBlock ? 'case' : 'theory');

function renderQuestion() {
  // Vòng sự kiện giữ viền nét đứt + nền ngả màu suốt vòng, để cả lớp còn nhận ra
  // sau khi overlay tắt. .ev-case đổi sang tông cam đào cho case ông Hùng.
  $('scQuestion').classList.toggle('ev-on', round.type !== 'situation');
  $('scQuestion').classList.toggle('ev-case', !!round.finalBlock);
  $('qTag').className = 'pill ' + pillClass(round);
  $('qTag').textContent = round.tag;
  $('qTitle').textContent = round.title;
  $('qText').textContent = round.text;
  $('roundLbl').classList.remove('hidden');
  $('roundLbl').textContent = `Vòng ${round.index + 1}/${round.total}`;

  $('qOptions').innerHTML = round.options.map(o => `
    <div class="opt opt-${o.key}">
      <span class="kk">${o.key}</span>
      <span class="shape">${SHAPES[o.key]}</span>
      <span>${esc(o.text)}</span>
    </div>`).join('');

  if (manual) renderManual();
}

function renderManual() {
  if (!round) return;
  $('manualGrid').innerHTML = state.teams.map(t => `
    <div class="mrow ${t.answered ? 'done' : ''}">
      <div class="nm">${t.avatar} ${esc(t.name)} ${t.answered ? '<span style="color:var(--ok);font-weight:800">✓</span>' : ''}</div>
      <div class="mbtns">
        ${['A', 'B', 'C', 'D'].map(k =>
          `<button class="mb ${k}" data-team="${t.id}" data-opt="${k}">${k}</button>`).join('')}
      </div>
    </div>`).join('');

  $('manualGrid').querySelectorAll('[data-team]').forEach(b => {
    b.onclick = () => sendMsg('host:answer', { teamId: b.dataset.team, option: b.dataset.opt });
  });
}

function startTimer() {
  clearInterval(tick);
  const total = round.seconds;
  const CIRC = 238.8;   // 2π×38, khớp với r="38" trong host.html
  const paint = () => {
    const left = Math.max(0, (deadline - Date.now()) / 1000);
    $('timerNum').textContent = Math.ceil(left);
    $('timerFill').style.strokeDashoffset = CIRC * (1 - left / total);
    $('timerBox').classList.toggle('warn', left <= 5);
    if (left <= 0) clearInterval(tick);
  };
  paint();
  tick = setInterval(paint, 250);
}

/* ---------- công bố kết quả ---------- */

function renderReveal(m) {
  const isSit = m.roundType === 'situation';
  $('rTag').className = 'pill ' + pillClass(round || { type: m.roundType });
  // speedMax = 0 ở vòng tình huống và ở chế độ thủ công (xem speedBonusOf trong server.js)
  const fast = m.speedMax ? ` · thêm 1 điểm mỗi giây còn lại (tối đa +${m.speedMax})` : '';
  $('rTag').textContent = isSit
    ? 'Tác động của từng phương án'
    : `Đáp án đúng · +${m.bonus} cả 3 chỉ số${fast}`;
  $('rTitle').textContent = round ? round.title : '';

  $('rOptions').innerHTML = round.options.map(o => {
    const eff = isSit ? m.effects.find(x => x.key === o.key) : null;
    const isRight = !isSit && m.correctKey === o.key;
    const isBest = isSit && m.best === o.key;
    const cls = (!isSit && !isRight) ? 'dim' : '';
    return `
      <div class="opt opt-${o.key} ${cls} ${(isRight || isBest) ? 'right' : ''} pop">
        <span class="kk">${o.key}</span>
        <span style="flex:1">${esc(o.text)}${isBest ? ' <span class="tagmark gold">Tối ưu</span>' : ''}${isRight ? ' <span class="tagmark">Đáp án đúng</span>' : ''}</span>
        ${eff ? `<span class="efxwrap">${efxHtml(eff.e)}</span>` : ''}
      </div>`;
  }).join('');

  $('rLesson').innerHTML = '<span class="lh">Liên hệ lý thuyết</span>' + fmt(m.lesson);

  $('rankBody').innerHTML = m.standings.map((s, i) => {
    const r = m.results.find(x => x.id === s.id) || {};
    const d = r.delta || { eco: 0, hap: 0, edu: 0 };
    const dd = (v) => v === 0 ? '' : `<span class="delta ${v > 0 ? 'up' : 'down'}">${sign(v)}</span>`;
    return `<tr class="${i < 3 ? 'top' : ''}">
      <td><b>${i + 1}</b></td>
      <td style="white-space:nowrap">${s.avatar} <b>${esc(s.name)}</b>${r.answer ? ` <small style="color:var(--ink-2)">(${r.answer})</small>` : ' <small class="noans">(bỏ lượt)</small>'}${r.speed ? ` <span class="fast">⚡+${r.speed}</span>` : ''}</td>
      <td><div class="mini">
        <span class="e">💰${s.stats.eco}${dd(d.eco)}</span>
        <span class="h">❤️${s.stats.hap}${dd(d.hap)}</span>
        <span class="d">📚${s.stats.edu}${dd(d.edu)}</span>
      </div></td>
      <td style="text-align:right"><span class="scorebig">${s.score}</span></td>
    </tr>`;
  }).join('');

  $('btnNext').textContent = m.isLast ? 'Xem kết quả chung cuộc' : 'Vòng tiếp theo';
}

/* ---------- kết thúc ---------- */

function renderOver(st, m = {}) {
  $('overNote').textContent = m.early
    ? `Kết thúc sớm ở vòng ${m.stoppedAt}/${m.totalRounds}.`
    : '';
  const order = [1, 0, 2]; // hạng 2 - 1 - 3 cho đẹp bục
  $('podium').innerHTML = order.filter(i => st[i]).map(i => {
    const s = st[i];
    return `<div class="pod p${i + 1} pop">
      <div class="av">${s.avatar}</div>
      <div class="col">${i + 1}</div>
      <div class="nm">${esc(s.name)}</div>
      <div class="sc">${s.score} điểm</div>
    </div>`;
  }).join('');

  $('finalBody').innerHTML = st.map((s, i) => `
    <tr class="${i < 3 ? 'top' : ''}">
      <td><b>${i + 1}</b></td>
      <td>${s.avatar} <b>${esc(s.name)}</b></td>
      <td style="color:var(--eco);font-weight:800">${s.stats.eco}</td>
      <td style="color:var(--hap);font-weight:800">${s.stats.hap}</td>
      <td style="color:var(--edu);font-weight:800">${s.stats.edu}</td>
      <td><b style="color:var(--${s.weakestKey})">${s.weakest}</b> <small style="color:var(--ink-2)">${s.weakestLabel}</small></td>
      <td style="text-align:right"><span class="scorebig">${s.score}</span></td>
    </tr>`).join('');
}

/* ---------- nút bấm ---------- */

$('btnCreate').onclick = () => {
  $('setupErr').textContent = '';
  sessionStorage.removeItem('hostCode');
  sessionStorage.removeItem('hostToken');
  sendMsg('host:create', { origin: location.origin });
};

$('btnStart').onclick = () => sendMsg('host:start');
$('btnReveal').onclick = () => sendMsg('host:reveal');
$('btnNext').onclick = () => sendMsg('host:next');
$('btnReset').onclick = () => { if (confirm('Xoá toàn bộ điểm và chơi lại từ đầu?')) sendMsg('host:reset'); };

// Kết thúc ngay: dùng khi bị nhắc giờ. Vòng đang dở sẽ không được tính điểm.
document.querySelectorAll('.btn-end').forEach(b => {
  b.onclick = () => {
    const n = state ? state.roundIndex + 1 : 0;
    if (confirm(`Dừng ở vòng ${n} và công bố kết quả chung cuộc luôn?\n\nVòng đang dở sẽ không được tính điểm.`)) sendMsg('host:end');
  };
});
$('chkManual').onchange = (e) => sendMsg('host:manual', { on: e.target.checked });

$('btnAddTeam').onclick = () => {
  const n = prompt('Tên đội:', `Đội ${(state ? state.teams.length : 0) + 1}`);
  if (n && n.trim()) sendMsg('host:addTeam', { name: n.trim() });
};

/* Phím tắt cho người dẫn: Space = chốt / vòng tiếp theo */
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.target.tagName === 'INPUT') return;
  e.preventDefault();
  if (!$('scQuestion').classList.contains('hidden')) sendMsg('host:reveal');
  else if (!$('scReveal').classList.contains('hidden')) sendMsg('host:next');
});

Sound.mount($('sndBtn'));
Sound.mountVolume($('sndVol'));
connect();
