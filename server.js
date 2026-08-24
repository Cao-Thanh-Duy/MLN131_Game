/**
 * GIA ĐÌNH HẠNH PHÚC TRONG THỜI KỲ QUÁ ĐỘ
 * Server: HTTP tĩnh + WebSocket cùng 1 cổng (không dính CORS)
 *
 * Chạy local:   node server.js     →  http://localhost:3000
 * Trên Render:  Start Command = node server.js
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');
const { ROUNDS, THEORY_BONUS, SPEED_PER_SECOND } = require('./game-data');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const STAT_MIN = 0;
// Trần chỉ số. Nới rộng hơn mức 200 cũ vì thưởng tốc độ theo giây cộng khá
// nhiều ở 6 vòng lý thuyết — đụng trần là các đội hoà điểm nhau hết, mất
// hẳn ý nghĩa xếp hạng.
const STAT_MAX = 300;
const START_STATS = { eco: 50, hap: 50, edu: 50 };
const MAX_TEAMS = 12;              // cho phép dư ra vài đội phòng khi cần
const ROOM_TTL_MS = 4 * 60 * 60e3; // xoá phòng bỏ hoang sau 4 giờ

const AVATARS = ['🏠', '🌾', '🌻', '🎋', '🕊️', '🍚', '🏮', '🌊', '🍀', '⛩️', '🪴', '🧧'];

/* ═══════════════════════ TIỆN ÍCH ═══════════════════════ */

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bỏ I, O, 0, 1 cho dễ đọc
const rooms = new Map();

function makeCode() {
  let code;
  do {
    code = Array.from({ length: 4 }, () =>
      CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]
    ).join('');
  } while (rooms.has(code));
  return code;
}

const makeToken = () => crypto.randomBytes(16).toString('hex');
const clamp = (n) => Math.max(STAT_MIN, Math.min(STAT_MAX, Math.round(n)));

const STAT_LABEL = { eco: 'Kinh tế', hap: 'Hạnh phúc', edu: 'Giáo dục' };

/** Mắt xích yếu nhất: chỉ số thấp nhất và tên của nó.
 *  Hoà thì ưu tiên theo thứ tự eco → hap → edu cho ổn định. */
function weakestOf(s) {
  let key = 'eco';
  for (const k of ['hap', 'edu']) if (s[k] < s[key]) key = k;
  return { key, value: s[key] };
}

/** Điểm tổng kết = CHỈ SỐ THẤP NHẤT × 3.
 *  Gia đình chỉ mạnh bằng mặt yếu nhất của nó — dồn hết vào một chỉ số
 *  không kéo điểm lên được, phải nâng đúng cái đang tụt lại.
 *  Gói các con số luôn đi cùng nhau khi gửi ra client. */
function scoreOf(s) {
  const w = weakestOf(s);
  return {
    score: w.value * 3,
    weakest: w.value,
    weakestKey: w.key,
    weakestLabel: STAT_LABEL[w.key],
    total: s.eco + s.hap + s.edu
  };
}

function send(ws, type, payload = {}) {
  if (ws && ws.readyState === 1) {
    // type đặt SAU cùng để payload không bao giờ đè lên tên message
    try { ws.send(JSON.stringify({ ...payload, type })); } catch { /* ignore */ }
  }
}

/* ═══════════════════════ TRẠNG THÁI PHÒNG ═══════════════════════ */

function createRoom() {
  const code = makeCode();
  const room = {
    code,
    hostToken: makeToken(),
    hostWs: null,
    teams: new Map(),      // teamId -> team
    phase: 'lobby',        // lobby | question | reveal | over
    roundIndex: -1,
    manualMode: false,
    deadline: 0,
    introUntil: 0,         // mốc thời gian màn công bố câu sự kiện kết thúc
    timer: null,
    lastActive: Date.now()
  };
  rooms.set(code, room);
  return room;
}

function newTeam(room, name) {
  const id = 't' + crypto.randomBytes(4).toString('hex');
  const used = new Set([...room.teams.values()].map(t => t.avatar));
  const avatar = AVATARS.find(a => !used.has(a)) || '👪';
  const team = {
    id,
    token: makeToken(),
    name,
    avatar,
    stats: { ...START_STATS },
    answer: null,        // lựa chọn ở vòng hiện tại
    answeredAt: 0,
    correctCount: 0,
    ws: null,
    connected: false
  };
  room.teams.set(id, team);
  return team;
}

function standingsOf(room) {
  return [...room.teams.values()]
    .map(t => ({
      id: t.id, name: t.name, avatar: t.avatar,
      stats: t.stats, ...scoreOf(t.stats),
      correctCount: t.correctCount, connected: t.connected
    }))
    // Điểm = min×3 nên rất hay hoà; hoà thì đội có tổng 3 chỉ số cao hơn đứng trên
    .sort((a, b) => b.score - a.score || b.total - a.total);
}

/** Gói dữ liệu vòng gửi cho client — CẮT BỎ đáp án đúng và điểm số
 *  để không ai xem source trên điện thoại mà biết trước. */
function publicRound(idx) {
  const r = ROUNDS[idx];
  if (!r) return null;
  // Câu lý thuyết nằm trong cụm nhiều câu liền nhau (chặng cuối) được client
  // đổi sang tông cam đào, cho khác với câu lý thuyết lẻ xen giữa ván.
  const near = (d) => ROUNDS[idx + d] && ROUNDS[idx + d].type === 'theory';
  return {
    index: idx,
    total: ROUNDS.length,
    type: r.type,
    finalBlock: r.type === 'theory' && (near(-1) || near(1)),
    tag: r.tag,
    title: r.title,
    text: r.text,
    seconds: r.seconds,
    options: r.options.map(o => ({ key: o.key, text: o.text }))
  };
}

function hostState(room) {
  return {
    code: room.code,
    phase: room.phase,
    roundIndex: room.roundIndex,
    totalRounds: ROUNDS.length,
    manualMode: room.manualMode,
    teams: [...room.teams.values()].map(t => ({
      id: t.id, name: t.name, avatar: t.avatar, stats: t.stats,
      ...scoreOf(t.stats), connected: t.connected,
      answered: t.answer !== null, answer: room.phase === 'question' ? null : t.answer
    }))
  };
}

function broadcastHost(room) {
  send(room.hostWs, 'host:state', { state: hostState(room) });
}

function broadcastTeams(room, type, payload) {
  for (const t of room.teams.values()) send(t.ws, type, payload);
}

function sendTeamSelf(room, team) {
  send(team.ws, 'player:self', {
    team: {
      id: team.id, name: team.name, avatar: team.avatar,
      stats: team.stats, ...scoreOf(team.stats)
    },
    phase: room.phase,
    rank: standingsOf(room).findIndex(s => s.id === team.id) + 1,
    totalTeams: room.teams.size
  });
}

/* ═══════════════════════ VÒNG CHƠI ═══════════════════════ */

const INTRO_MS = 3200;   // thời lượng màn công bố câu sự kiện

/** Vòng nào được mở màn bằng hiệu ứng công bố?
 *  Chỉ vòng lý thuyết MỞ ĐẦU một cụm — tức vòng lý thuyết mà vòng ngay trước
 *  nó không phải lý thuyết. Với bộ đề hiện tại là vòng 4, 8 và 12.
 *  Vòng 13–15 nằm trong cụm cuối nên không lặp lại màn công bố cho đỡ lê thê. */
function introFor(idx) {
  const r = ROUNDS[idx];
  if (!r || r.type !== 'theory') return null;
  const prev = ROUNDS[idx - 1];
  if (prev && prev.type === 'theory') return null;

  // Cụm cuối gồm nhiều câu lý thuyết liền nhau thì đổi sang tông cam đào và
  // báo trước là còn mấy câu, để cả lớp biết đang vào chặng nước rút.
  let n = 0;
  while (ROUNDS[idx + n] && ROUNDS[idx + n].type === 'theory') n++;
  const isFinal = n > 1;
  const max = THEORY_BONUS + r.seconds * SPEED_PER_SECOND;

  return {
    ms: INTRO_MS,
    kind: isFinal ? 'case' : 'theory',
    eyebrow: isFinal ? `Chặng cuối · ${n} câu liền` : 'Câu sự kiện',
    title: isFinal ? 'Chặng cuối lý thuyết' : 'Câu lý thuyết',
    subtitle: `Trả lời đúng được +${THEORY_BONUS} cho cả ba chỉ số, cộng thêm 1 điểm cho mỗi giây còn lại trên đồng hồ — nhanh nhất được +${max}`
  };
}

function startRound(room, idx) {
  if (idx >= ROUNDS.length) return endGame(room);

  clearTimeout(room.timer);
  room.roundIndex = idx;
  room.phase = 'question';
  for (const t of room.teams.values()) { t.answer = null; t.answeredAt = 0; }

  // Màn công bố cộng thêm vào hạn chót, để các đội không bị ăn bớt giây trả lời
  const intro = introFor(idx);
  const introMs = intro ? intro.ms : 0;
  const totalMs = introMs + ROUNDS[idx].seconds * 1000;
  room.deadline = Date.now() + totalMs;
  room.introUntil = Date.now() + introMs;

  const round = publicRound(idx);
  const payload = { round, deadline: room.deadline, intro };
  send(room.hostWs, 'round:start', payload);
  broadcastTeams(room, 'round:start', payload);
  broadcastHost(room);

  room.timer = setTimeout(() => revealRound(room), totalMs + 400);
}

function maybeAutoReveal(room) {
  if (room.phase !== 'question') return;
  const active = [...room.teams.values()];
  if (active.length === 0) return;
  if (active.every(t => t.answer !== null)) {
    clearTimeout(room.timer);
    room.timer = setTimeout(() => revealRound(room), 900);
  }
}

/**
 * Thưởng tốc độ ở vòng lý thuyết — MỖI GIÂY CÒN LẠI TRÊN ĐỒNG HỒ LÀ 1 ĐIỂM:
 *
 *     speed = giây_còn_lại × SPEED_PER_SECOND
 *
 * Đồng hồ tụt 1 giây thì phần thưởng tụt đúng 1 điểm, nên con số đội đang nhìn
 * trên đồng hồ CHÍNH LÀ số điểm thưởng còn lại. Không cần giải thích công thức
 * gì thêm với cả lớp.
 *
 * Làm tròn LÊN số giây cho khớp đúng con số hiện trên đồng hồ lúc bấm (host.js
 * và play.js đều dùng `Math.ceil`). Đổi sang mili-giây là số thưởng hết khớp
 * với thứ đang hiện trên màn hình.
 *
 * Cửa sổ trả lời bắt đầu ở `introUntil` chứ không phải lúc vòng bắt đầu, vì
 * `deadline` đã cộng sẵn INTRO_MS của màn công bố. Kẹp trên bằng `r.seconds` là
 * đúng bằng độ dài cửa sổ đó — thiếu chỗ kẹp này thì đội bấm ngay lúc overlay
 * vừa tắt sẽ ăn thêm cả mấy giây overlay.
 *
 * Chế độ thủ công trả về 0: lúc đó dấu thời gian là tốc độ BẤM CỦA HOST chứ
 * không phải tốc độ nghĩ của đội, đội nào được bấm trước sẽ ăn oan.
 */
function speedBonusOf(room, r, team) {
  if (r.type !== 'theory' || room.manualMode || !team.answeredAt) {
    return { speed: 0, secondsLeft: 0 };
  }
  const raw = Math.ceil((room.deadline - team.answeredAt) / 1000);
  const secondsLeft = Math.min(r.seconds, Math.max(0, raw));
  return { speed: secondsLeft * SPEED_PER_SECOND, secondsLeft };
}

function revealRound(room) {
  if (room.phase !== 'question') return;
  clearTimeout(room.timer);

  const r = ROUNDS[room.roundIndex];
  room.phase = 'reveal';

  const correctKey = (r.options.find(o => o.correct) || {}).key || null;
  const bonus = THEORY_BONUS;
  // 0 ở vòng tình huống và ở chế độ thủ công — client dựa vào đây để biết có
  // nên hiện phần "trả lời nhanh" hay không
  const speedMax = (r.type !== 'theory' || room.manualMode) ? 0 : r.seconds * SPEED_PER_SECOND;
  const results = [];

  for (const t of room.teams.values()) {
    let delta = { eco: 0, hap: 0, edu: 0 };
    let correct = null;
    let speed = 0;         // phần thưởng tốc độ đội này ăn được ở vòng này
    let secondsLeft = 0;   // đồng hồ còn bao nhiêu giây lúc đội bấm
    let gained = 0;        // tổng cộng vào mỗi chỉ số = bonus + speed

    if (t.answer !== null) {
      const opt = r.options.find(o => o.key === t.answer);
      if (r.type === 'situation') {
        delta = { eco: opt.e[0], hap: opt.e[1], edu: opt.e[2] };
      } else {
        correct = !!(opt && opt.correct);
        if (correct) {
          ({ speed, secondsLeft } = speedBonusOf(room, r, t));
          gained = bonus + speed;
          delta = { eco: gained, hap: gained, edu: gained };
          t.correctCount++;
        }
      }
    } else if (r.type === 'situation') {
      // Không trả lời = không quyết định gì, gia đình trì trệ
      delta = { eco: -3, hap: -5, edu: -3 };
    }

    t.stats = {
      eco: clamp(t.stats.eco + delta.eco),
      hap: clamp(t.stats.hap + delta.hap),
      edu: clamp(t.stats.edu + delta.edu)
    };

    results.push({
      id: t.id, name: t.name, avatar: t.avatar,
      answer: t.answer, correct, delta, speed, secondsLeft, gained,
      stats: t.stats, ...scoreOf(t.stats)
    });
  }

  const payload = {
    index: room.roundIndex,
    roundType: r.type,
    correctKey,
    best: r.best || null,
    bonus,
    speedMax,
    lesson: r.lesson,
    effects: r.type === 'situation'
      ? r.options.map(o => ({ key: o.key, e: o.e }))
      : null,
    results,
    standings: standingsOf(room),
    isLast: room.roundIndex === ROUNDS.length - 1
  };

  send(room.hostWs, 'round:reveal', payload);
  for (const t of room.teams.values()) {
    const mine = results.find(x => x.id === t.id);
    send(t.ws, 'round:reveal', {
      ...payload,
      results: undefined,
      standings: payload.standings.slice(0, 3),
      me: mine,
      myRank: payload.standings.findIndex(s => s.id === t.id) + 1
    });
  }
  broadcastHost(room);
}

function endGame(room, early = false) {
  clearTimeout(room.timer);
  room.phase = 'over';
  const standings = standingsOf(room);
  // Kết thúc sớm: vòng đang dở không được tính, báo cho host biết đã dừng ở đâu
  const stoppedAt = early ? room.roundIndex + 1 : ROUNDS.length;
  send(room.hostWs, 'game:over', { standings, early, stoppedAt, totalRounds: ROUNDS.length });
  for (const t of room.teams.values()) {
    send(t.ws, 'game:over', {
      early, stoppedAt, totalRounds: ROUNDS.length,
      standings: standings.slice(0, 3),
      myRank: standings.findIndex(s => s.id === t.id) + 1,
      me: standings.find(s => s.id === t.id)
    });
  }
  broadcastHost(room);
}

function resetGame(room) {
  clearTimeout(room.timer);
  room.phase = 'lobby';
  room.roundIndex = -1;
  room.introUntil = 0;
  for (const t of room.teams.values()) {
    t.stats = { ...START_STATS };
    t.answer = null;
    t.correctCount = 0;
    sendTeamSelf(room, t);
  }
  broadcastTeams(room, 'game:reset', {});
  broadcastHost(room);
}

/* ═══════════════════════ HTTP TĨNH ═══════════════════════ */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg'
};

const ROUTES = { '/': 'index.html', '/host': 'host.html', '/play': 'play.html' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let rel = ROUTES[url.pathname] || url.pathname.slice(1);

  // Chặn path traversal
  const filePath = path.join(PUBLIC_DIR, rel);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  if (url.pathname === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
        .end('<h1 style="font-family:sans-serif">404 — Không tìm thấy trang</h1><p><a href="/">Về trang chủ</a></p>');
      return;
    }
    // Nhạc nền nặng (Background_Lobby_01 gần 6MB) nên phải cho cache lâu, không
    // thì mỗi lần F5 màn host lại tải lại từ đầu — trên Render gói Free rất chậm.
    // Các file còn lại vẫn no-cache để sửa giao diện là thấy ngay.
    const isAudio = path.extname(filePath) === '.mp3';
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
      'Cache-Control': isAudio ? 'public, max-age=604800' : 'no-cache'
    }).end(data);
  });
});

/* ═══════════════════════ WEBSOCKET ═══════════════════════ */

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.ctx = null; // { role:'host'|'player', code, teamId }
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    try { await handle(ws, msg); }
    catch (e) { send(ws, 'error', { message: e.message || 'Lỗi không xác định' }); }
  });

  ws.on('close', () => {
    const ctx = ws.ctx;
    if (!ctx) return;
    const room = rooms.get(ctx.code);
    if (!room) return;
    if (ctx.role === 'host') {
      if (room.hostWs === ws) room.hostWs = null;
    } else {
      const t = room.teams.get(ctx.teamId);
      if (t && t.ws === ws) { t.ws = null; t.connected = false; broadcastHost(room); }
    }
  });
});

async function handle(ws, msg) {
  const t = msg.type;

  /* ---------- HOST ---------- */
  if (t === 'host:create') {
    const room = createRoom();
    room.hostWs = ws;
    ws.ctx = { role: 'host', code: room.code };
    const joinUrl = `${msg.origin || ''}/play?c=${room.code}`;
    const qr = await QRCode.toDataURL(joinUrl, { margin: 1, width: 420, color: { dark: '#12263f', light: '#ffffff' } });
    send(ws, 'room:created', { code: room.code, hostToken: room.hostToken, joinUrl, qr, state: hostState(room) });
    return;
  }

  if (t === 'host:resume') {
    const room = rooms.get((msg.code || '').toUpperCase());
    if (!room || room.hostToken !== msg.hostToken) throw new Error('Không khôi phục được phòng. Hãy tạo phòng mới.');
    room.hostWs = ws;
    ws.ctx = { role: 'host', code: room.code };
    const joinUrl = `${msg.origin || ''}/play?c=${room.code}`;
    const qr = await QRCode.toDataURL(joinUrl, { margin: 1, width: 420, color: { dark: '#12263f', light: '#ffffff' } });
    send(ws, 'room:created', { code: room.code, hostToken: room.hostToken, joinUrl, qr, state: hostState(room), resumed: true });
    if (room.phase === 'question') send(ws, 'round:start', { round: publicRound(room.roundIndex), deadline: room.deadline });
    return;
  }

  const room = ws.ctx ? rooms.get(ws.ctx.code) : null;
  if (room) room.lastActive = Date.now();

  if (ws.ctx && ws.ctx.role === 'host') {
    if (!room) throw new Error('Phòng không còn tồn tại.');

    if (t === 'host:start') {
      if (room.teams.size === 0) throw new Error('Chưa có đội nào vào phòng.');
      startRound(room, 0);
    }
    else if (t === 'host:reveal') revealRound(room);
    else if (t === 'host:next') {
      if (room.phase === 'question') revealRound(room);
      else startRound(room, room.roundIndex + 1);
    }
    else if (t === 'host:end') {
      if (room.phase === 'lobby') throw new Error('Trò chơi chưa bắt đầu.');
      if (room.phase === 'over') throw new Error('Trò chơi đã kết thúc rồi.');
      endGame(room, true);
    }
    else if (t === 'host:reset') resetGame(room);
    else if (t === 'host:manual') {
      room.manualMode = !!msg.on;
      broadcastTeams(room, 'room:manual', { on: room.manualMode });
      broadcastHost(room);
    }
    else if (t === 'host:answer') {           // host bấm hộ đội (chế độ thủ công)
      const team = room.teams.get(msg.teamId);
      if (team && room.phase === 'question' && Date.now() >= room.introUntil) {
        team.answer = msg.option;
        team.answeredAt = Date.now();
        sendTeamSelf(room, team);
        broadcastHost(room);
        maybeAutoReveal(room);
      }
    }
    else if (t === 'host:addTeam') {          // tạo đội thủ công, không cần điện thoại
      const name = (msg.name || '').trim().slice(0, 24) || `Đội ${room.teams.size + 1}`;
      if (room.teams.size >= MAX_TEAMS) throw new Error(`Tối đa ${MAX_TEAMS} đội.`);
      newTeam(room, name);
      broadcastHost(room);
    }
    else if (t === 'host:removeTeam') {
      const team = room.teams.get(msg.teamId);
      if (team) { send(team.ws, 'error', { message: 'Đội của bạn đã bị xoá khỏi phòng.' }); room.teams.delete(msg.teamId); }
      broadcastHost(room);
    }
    else if (t === 'host:renameTeam') {
      const team = room.teams.get(msg.teamId);
      if (team) { team.name = (msg.name || '').trim().slice(0, 24) || team.name; sendTeamSelf(room, team); }
      broadcastHost(room);
    }
    return;
  }

  /* ---------- NGƯỜI CHƠI ---------- */
  if (t === 'player:join') {
    const r = rooms.get((msg.code || '').toUpperCase().trim());
    if (!r) throw new Error('Mã phòng không đúng. Kiểm tra lại 4 ký tự trên màn hình.');
    if (r.phase !== 'lobby') throw new Error('Trò chơi đã bắt đầu, không vào thêm được nữa.');
    if (r.teams.size >= MAX_TEAMS) throw new Error('Phòng đã đủ đội.');
    const name = (msg.name || '').trim().slice(0, 24);
    if (!name) throw new Error('Hãy nhập tên đội.');
    if ([...r.teams.values()].some(x => x.name.toLowerCase() === name.toLowerCase()))
      throw new Error('Tên đội này đã có người dùng. Chọn tên khác nhé.');

    const team = newTeam(r, name);
    team.ws = ws; team.connected = true;
    ws.ctx = { role: 'player', code: r.code, teamId: team.id };
    send(ws, 'player:joined', { code: r.code, teamId: team.id, token: team.token, name: team.name, avatar: team.avatar });
    sendTeamSelf(r, team);
    broadcastHost(r);
    return;
  }

  if (t === 'player:rejoin') {
    const r = rooms.get((msg.code || '').toUpperCase().trim());
    if (!r) throw new Error('Phòng không còn tồn tại.');
    const team = [...r.teams.values()].find(x => x.token === msg.token);
    if (!team) throw new Error('Không tìm thấy đội của bạn trong phòng này.');
    team.ws = ws; team.connected = true;
    ws.ctx = { role: 'player', code: r.code, teamId: team.id };
    send(ws, 'player:joined', { code: r.code, teamId: team.id, token: team.token, name: team.name, avatar: team.avatar, resumed: true });
    sendTeamSelf(r, team);
    if (r.phase === 'question') {
      send(ws, 'round:start', { round: publicRound(r.roundIndex), deadline: r.deadline });
      if (team.answer) send(ws, 'player:answered', { option: team.answer });
    }
    if (r.manualMode) send(ws, 'room:manual', { on: true });
    broadcastHost(r);
    return;
  }

  if (t === 'player:answer') {
    if (!room || !ws.ctx || ws.ctx.role !== 'player') return;
    if (room.phase !== 'question') return;
    if (Date.now() < room.introUntil) return;  // màn công bố câu sự kiện còn đang chạy
    if (room.manualMode) return;               // thủ công thì chỉ host bấm được
    const team = room.teams.get(ws.ctx.teamId);
    if (!team || team.answer !== null) return;  // đã chọn thì không đổi
    const valid = ROUNDS[room.roundIndex].options.some(o => o.key === msg.option);
    if (!valid) return;
    team.answer = msg.option;
    team.answeredAt = Date.now();
    send(ws, 'player:answered', { option: msg.option });
    broadcastHost(room);
    maybeAutoReveal(room);
    return;
  }

  if (t === 'ping') { send(ws, 'pong', { t: Date.now() }); }
}

/* ═══════════════════════ HEARTBEAT & DỌN DẸP ═══════════════════════ */

// Proxy của trường / Render hay cắt kết nối idle — ping đều để giữ sống
setInterval(() => {
  wss.clients.forEach(ws => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    try { ws.ping(); } catch { /* ignore */ }
  });
}, 25000);

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.lastActive > ROOM_TTL_MS) {
      clearTimeout(room.timer);
      rooms.delete(code);
    }
  }
}, 10 * 60e3);

server.listen(PORT, () => {
  console.log(`\n  🏠  Gia Đình Hạnh Phúc — server đang chạy`);
  console.log(`      Máy chiếu (Host):  http://localhost:${PORT}/host`);
  console.log(`      Điện thoại đội:    http://localhost:${PORT}/play`);
  console.log(`      Tổng số vòng:      ${ROUNDS.length}\n`);
});
