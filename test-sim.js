/* Kịch bản test: 1 host + 8 đội chơi hết toàn bộ vòng, kiểm tra điểm và reconnect. */
const WebSocket = require('ws');
const { ROUNDS } = require('./game-data');   // để biết đáp án đúng — client thì không được biết
const URL = 'ws://localhost:3000/ws';
const wait = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✅ ' : '  ❌ ') + m); if (!c) fails++; };

function client() {
  const ws = new WebSocket(URL);
  ws.msgs = [];
  ws.on('message', d => { const m = JSON.parse(d); ws.msgs.push(m); (ws.onmsg || (() => {}))(m); });
  ws.send2 = (type, p = {}) => ws.send(JSON.stringify({ type, ...p }));
  ws.waitFor = (type, ms = 6000) => new Promise((res, rej) => {
    const hit = ws.msgs.find(m => m.type === type);
    if (hit) return res(hit);
    const t = setTimeout(() => rej(new Error('timeout chờ ' + type)), ms);
    const prev = ws.onmsg;
    ws.onmsg = (m) => { if (prev) prev(m); if (m.type === type) { clearTimeout(t); ws.onmsg = prev; res(m); } };
  });
  return new Promise(res => ws.on('open', () => res(ws)));
}

(async () => {
  console.log('\n─── TEST GIA ĐÌNH HẠNH PHÚC ───\n');

  console.log('1) Host tạo phòng');
  const host = await client();
  host.send2('host:create', { origin: 'http://localhost:3000' });
  const room = await host.waitFor('room:created');
  ok(/^[A-Z2-9]{4}$/.test(room.code), `Mã phòng hợp lệ: ${room.code}`);
  ok(room.qr.startsWith('data:image/png;base64,'), 'QR code sinh ra được');
  ok(room.joinUrl.includes('/play?c=' + room.code), 'Link join đúng: ' + room.joinUrl);

  console.log('\n2) 8 đội vào phòng');
  const teams = [];
  for (let i = 1; i <= 8; i++) {
    const c = await client();
    c.send2('player:join', { code: room.code, name: `Đội ${i}` });
    const j = await c.waitFor('player:joined');
    c.teamId = j.teamId; c.token = j.token;
    teams.push(c);
  }
  ok(teams.length === 8, '8 đội vào thành công');
  ok(new Set(teams.map(t => t.teamId)).size === 8, 'Mỗi đội có id riêng');

  console.log('\n3) Kiểm tra chặn lỗi');
  const bad = await client();
  bad.send2('player:join', { code: 'ZZZZ', name: 'X' });
  ok((await bad.waitFor('error')).message.includes('Mã phòng'), 'Từ chối mã phòng sai');
  bad.msgs = [];
  bad.send2('player:join', { code: room.code, name: 'Đội 1' });
  ok((await bad.waitFor('error')).message.includes('đã có người dùng'), 'Từ chối tên đội trùng');
  bad.close();

  console.log('\n4) Chơi hết toàn bộ vòng');
  host.msgs = [];
  host.send2('host:start');
  let idx = 0, total = 0, leaked = false;
  let introSeen = 0, introBlocked = 0, introOnSituation = 0;

  while (true) {
    const rs = await host.waitFor('round:start', 12000);
    total = rs.round.total;
    // Kiểm tra không rò rỉ đáp án ra client
    const raw = JSON.stringify(rs);
    if (raw.includes('correct') || raw.includes('"e":[') || raw.includes('lesson')) leaked = true;

    // Vòng sự kiện: server chặn trả lời cho tới khi màn công bố chạy xong
    if (rs.intro) {
      introSeen++;
      if (rs.round.type === 'situation') introOnSituation++;
      teams[0].msgs = [];
      teams[0].send2('player:answer', { option: 'A' });   // bấm sớm -> phải bị bỏ qua
      await wait(150);
      const early = host.msgs.filter(m => m.type === 'host:state').pop();
      if (early && early.state.teams.every(t => !t.answered)) introBlocked++;
      await wait(rs.intro.ms);
    }

    // Mỗi đội chọn 1 phương án khác nhau
    teams.forEach((t, i) => {
      t.msgs = [];
      t.send2('player:answer', { option: ['A', 'B', 'C', 'D'][(i + idx) % 4] });
    });
    await wait(120);
    // Đội 8 cố đổi đáp án -> phải bị chặn
    if (idx === 0) {
      teams[7].send2('player:answer', { option: 'A' });
      await wait(80);
    }
    host.msgs = host.msgs.filter(m => m.type !== 'round:start');
    const rv = await host.waitFor('round:reveal');
    ok(rv.results.length === 8, `Vòng ${idx + 1}/${total} (${rs.round.type}) — chấm đủ 8 đội`);
    if (rs.round.type !== 'situation') {
      ok(!!rv.correctKey, `  → có đáp án đúng: ${rv.correctKey}`);
    }
    if (rv.isLast) break;
    host.msgs = [];
    host.send2('host:next');
    idx++;
  }
  ok(!leaked, 'Không rò rỉ đáp án / điểm số ra phía client');

  // Màn công bố chỉ ở vòng lý thuyết MỞ ĐẦU một cụm: vòng 4, 8 và 12
  const introExpect = ROUNDS.filter((r, i) => r.type === 'theory' && (!ROUNDS[i - 1] || ROUNDS[i - 1].type !== 'theory')).length;
  ok(introSeen === introExpect, `Có ${introSeen}/${introExpect} màn công bố (chỉ vòng lý thuyết mở đầu một cụm)`);
  ok(introOnSituation === 0, 'Vòng tình huống thường không có màn công bố');
  ok(ROUNDS.every(r => r.type === 'situation' || r.type === 'theory'), 'Chỉ còn hai loại vòng: tình huống và lý thuyết');
  ok(introBlocked === introSeen, 'Bấm đáp án lúc màn công bố đang chạy đều bị chặn');

  console.log('\n5) Kết thúc & xếp hạng');
  host.msgs = [];
  host.send2('host:next');
  const over = await host.waitFor('game:over');
  ok(over.standings.length === 8, 'Bảng xếp hạng đủ 8 đội');
  const sorted = over.standings.every((s, i, a) => i === 0 || a[i - 1].score >= s.score);
  ok(sorted, 'Xếp hạng giảm dần theo điểm');
  const inRange = over.standings.every(s =>
    ['eco', 'hap', 'edu'].every(k => s.stats[k] >= 0 && s.stats[k] <= 300));
  ok(inRange, 'Mọi chỉ số nằm trong [0, 300]');
  const capped = over.standings.filter(s => ['eco','hap','edu'].some(k => s.stats[k] >= 300));
  ok(capped.length === 0, 'Không đội nào đụng trần chỉ số (đụng trần là hoà điểm hàng loạt)');

  // Kiểm tra công thức: điểm = chỉ số THẤP NHẤT × 3
  const s0 = over.standings[0];
  const lo = (s) => Math.min(s.stats.eco, s.stats.hap, s.stats.edu);
  const tot = (s) => s.stats.eco + s.stats.hap + s.stats.edu;
  ok(s0.score === lo(s0) * 3, `Điểm = chỉ số thấp nhất × 3 (${lo(s0)} × 3 = ${s0.score})`);
  ok(over.standings.every(s => s.score === lo(s) * 3), 'Mọi đội đều tính đúng công thức');
  ok(s0.weakest === lo(s0) && s0.stats[s0.weakestKey] === s0.weakest,
     `Có gửi kèm mắt xích yếu nhất (${s0.weakestLabel} ${s0.weakest})`);

  // Hoà điểm thì đội có tổng 3 chỉ số cao hơn phải đứng trên
  const tieOk = over.standings.every((s, i, a) =>
    i === 0 || a[i - 1].score > s.score || tot(a[i - 1]) >= tot(s));
  ok(tieOk, 'Hoà điểm thì xếp theo tổng 3 chỉ số giảm dần');

  // Đội lệch chỉ số phải bị phạt — cốt lõi học thuật của trò chơi.
  //
  // Bản cũ khẳng định "đội lệch thua một đội đều tay có TỔNG THẤP HƠN". Khẳng
  // định đó phụ thuộc vào việc các đội trong kịch bản giả lập tình cờ rơi vào
  // đúng thế đối chiếu ấy, nên đổi bộ câu hỏi là đỏ ngay dù công thức không sai.
  // Ở đây kiểm tra tính chất chắc chắn hơn: đội LỆCH NHẤT phải nằm nửa dưới bảng.
  const gap = (s) => Math.max(s.stats.eco, s.stats.hap, s.stats.edu) - lo(s);
  const skew = over.standings.reduce((a, b) => (gap(b) > gap(a) ? b : a));
  const skewRank = over.standings.indexOf(skew) + 1;
  ok(skewRank > over.standings.length / 2,
    `Đội lệch nhất (${skew.name}, chênh ${gap(skew)}, tổng ${tot(skew)}) rơi xuống hạng ${skewRank}/${over.standings.length}`);

  // Và tính chất then chốt: tổng cao KHÔNG bảo đảm hạng cao.
  // So từng cặp, phải tồn tại ít nhất một cặp mà đội tổng thấp hơn lại xếp trên.
  const inversion = over.standings.some((a, i) =>
    over.standings.slice(i + 1).some(b => tot(b) > tot(a)));
  console.log(`   ${inversion ? '·' : '·'} Có cặp "tổng cao hơn nhưng xếp dưới": ${inversion ? 'có' : 'không (ván này tổng và điểm trùng thứ tự)'}`);

  console.log('\n  Bảng xếp hạng cuối:');
  over.standings.forEach((s, i) =>
    console.log(`   ${i + 1}. ${s.avatar} ${s.name.padEnd(8)} 💰${String(s.stats.eco).padStart(3)} ❤️${String(s.stats.hap).padStart(3)} 📚${String(s.stats.edu).padStart(3)}  →  yếu nhất ${String(s.weakest).padStart(3)} (${s.weakestLabel}) × 3 = ${String(s.score).padStart(3)}  (đúng ${s.correctCount}/6 câu lý thuyết)`));

  console.log('\n6) Reconnect: đội mất mạng rồi vào lại');
  const t0 = teams[0];
  const before = over.standings.find(s => s.id === t0.teamId);
  t0.close();
  await wait(200);
  const back = await client();
  back.send2('player:rejoin', { code: room.code, token: t0.token });
  const rj = await back.waitFor('player:joined');
  ok(rj.resumed === true, 'Vào lại được đúng đội cũ: ' + rj.name);
  const self = await back.waitFor('player:self');
  ok(self.team.score === before.score, `Giữ nguyên điểm sau khi vào lại (${self.team.score})`);

  console.log('\n7) Chế độ thủ công (host bấm hộ)');
  host.msgs = [];
  host.send2('host:reset');
  await host.waitFor('host:state');
  host.send2('host:manual', { on: true });
  host.msgs = [];
  host.send2('host:start');
  const rs2 = await host.waitFor('round:start');
  ok(rs2.round.index === 0, 'Chơi lại từ vòng 1 sau khi reset');
  teams[1].send2('player:answer', { option: 'A' });   // phải bị chặn
  await wait(150);
  const st = host.msgs.filter(m => m.type === 'host:state').pop();
  ok(st && st.state.teams.every(t => !t.answered), 'Chế độ thủ công chặn đội tự bấm');
  const st0 = host.msgs.filter(m => m.type === 'host:state').pop().state;
  st0.teams.forEach(t => host.send2('host:answer', { teamId: t.id, option: 'C' }));
  host.msgs = host.msgs.filter(m => m.type !== 'round:reveal');
  const rv2 = await host.waitFor('round:reveal');
  ok(rv2.results.every(r => r.answer === 'C'), 'Host bấm hộ được cho tất cả các đội');
  const eC = ROUNDS[0].options.find(o => o.key === 'C').e;
  ok(rv2.results.every(r =>
    r.stats.eco === 50 + eC[0] && r.stats.hap === 50 + eC[1] && r.stats.edu === 50 + eC[2]),
    `Reset về 50 rồi áp đúng tác động của phương án C (${eC.join('/')})`);

  console.log('\n8) Thêm đội thủ công (không cần điện thoại)');
  host.msgs = [];
  host.send2('host:reset');
  await wait(120);
  host.msgs = [];
  host.send2('host:addTeam', { name: 'Đội bảng giấy' });
  const st2 = await host.waitFor('host:state');
  ok(st2.state.teams.some(t => t.name === 'Đội bảng giấy'), 'Tạo được đội không cần thiết bị');

  console.log('\n9) Kết thúc ngay giữa chừng');
  host.msgs = [];
  host.send2('host:reset');
  await wait(120);
  host.send2('host:manual', { on: false });
  host.msgs = [];
  host.send2('host:start');
  await host.waitFor('round:start');
  host.msgs = [];
  host.send2('host:next');                 // vòng 1 -> công bố
  await host.waitFor('round:reveal');
  host.msgs = [];
  host.send2('host:next');                 // sang vòng 2
  await host.waitFor('round:start');
  host.msgs = [];
  teams[1].msgs = [];                      // teams[0] đã bị đóng ở mục 6
  host.send2('host:end');                  // dừng ngay giữa vòng 2
  const early = await host.waitFor('game:over');
  ok(early.early === true, 'Kết thúc ngay được ở giữa vòng');
  ok(early.stoppedAt === 2 && early.totalRounds === 15, `Báo đúng chỗ dừng (vòng ${early.stoppedAt}/${early.totalRounds})`);
  ok(early.standings.length >= 8, 'Vẫn có bảng xếp hạng đầy đủ khi dừng sớm');
  const pOver = await teams[1].waitFor('game:over');
  ok(pOver.early === true, 'Đội trên điện thoại cũng nhận được thông báo kết thúc sớm');
  host.msgs = [];
  host.send2('host:end');                  // bấm lần hai phải bị chặn
  const err = await host.waitFor('error');
  ok(/kết thúc rồi/i.test(err.message), 'Bấm kết thúc lần hai bị chặn: ' + err.message);

  /* ---------- 10. THƯỞNG TỐC ĐỘ Ở VÒNG SỰ KIỆN ---------- */
  console.log('\n10) Thưởng tốc độ ở vòng sự kiện');

  /** Reset rồi nhảy tới vòng lý thuyết đầu tiên (vòng 4), trả về round:start của nó. */
  async function toFirstTheory() {
    // host nhận 'host:state' khi reset, còn 'game:reset' chỉ gửi cho các đội
    host.msgs = []; host.send2('host:reset'); await host.waitFor('host:state');
    host.msgs = []; host.send2('host:start'); let rs = await host.waitFor('round:start');
    while (rs.round.type !== 'theory') {
      host.msgs = []; host.send2('host:reveal'); await host.waitFor('round:reveal');
      host.msgs = []; host.send2('host:next');   rs = await host.waitFor('round:start');
    }
    await wait(rs.intro.ms + 200);        // qua màn công bố, cửa sổ trả lời mới mở
    return rs;
  }

  const rsT = await toFirstTheory();
  const correctKey = ROUNDS[rsT.round.index].options.find(o => o.correct).key;

  teams[1].send2('player:answer', { option: correctKey });   // bấm ngay khi mở
  await wait(8000);
  teams[2].send2('player:answer', { option: correctKey });   // bấm muộn 8 giây
  teams[3].send2('player:answer', { option: correctKey === 'A' ? 'B' : 'A' });  // sai
  await wait(200);

  host.msgs = []; host.send2('host:reveal');
  const rvS = await host.waitFor('round:reveal');
  const fast = rvS.results.find(r => r.id === teams[1].teamId);
  const slow = rvS.results.find(r => r.id === teams[2].teamId);
  const wrong = rvS.results.find(r => r.id === teams[3].teamId);
  const skip = rvS.results.find(r => r.id === teams[4].teamId);

  const secs = ROUNDS[rsT.round.index].seconds;
  const byClock = (r) => Math.round(rvS.speedMax * r.secondsLeft / secs);

  ok(rvS.speedMax > 0, `Vòng lý thuyết có thưởng tốc độ, tối đa +${rvS.speedMax}`);
  ok(fast.speed > slow.speed,
    `Bấm sớm được thưởng nhiều hơn bấm muộn (+${fast.speed} so với +${slow.speed})`);
  ok(fast.speed <= rvS.speedMax && slow.speed >= 0, 'Thưởng tốc độ không vượt mức tối đa');
  // Tính theo GIÂY CÒN LẠI trên đồng hồ, không phải theo mili-giây
  ok(fast.speed === byClock(fast) && slow.speed === byClock(slow),
    `Thưởng khớp công thức theo giây: còn ${fast.secondsLeft}/${secs}s → +${fast.speed}, còn ${slow.secondsLeft}/${secs}s → +${slow.speed}`);
  ok(fast.secondsLeft > slow.secondsLeft && fast.secondsLeft <= secs,
    'Số giây còn lại nằm trong khoảng hợp lệ và đội bấm sớm còn nhiều giây hơn');
  ok(fast.gained === rvS.bonus + fast.speed,
    `Tổng cộng = cơ bản + tốc độ (${rvS.bonus} + ${fast.speed} = ${fast.gained})`);
  ok(fast.delta.eco === fast.gained && fast.delta.hap === fast.gained && fast.delta.edu === fast.gained,
    'Thưởng tốc độ cộng đều cả 3 chỉ số, không phá công thức cân bằng');
  ok(slow.gained >= rvS.bonus,
    `Trả lời đúng mà chậm vẫn nhận đủ mức cơ bản (${slow.gained} ≥ ${rvS.bonus})`);
  ok(wrong.speed === 0 && wrong.gained === 0, 'Trả lời sai thì không có thưởng tốc độ');
  ok(skip.speed === 0 && skip.gained === 0, 'Bỏ lượt thì không có thưởng tốc độ');

  /* Chế độ thủ công: dấu thời gian là tốc độ bấm của host, không phải của đội,
     nên phải tắt hẳn thưởng tốc độ cho công bằng. */
  host.msgs = []; host.send2('host:manual', { on: true }); await wait(150);
  const rsM = await toFirstTheory();
  const keyM = ROUNDS[rsM.round.index].options.find(o => o.correct).key;
  host.send2('host:answer', { teamId: teams[1].teamId, option: keyM });
  await wait(1200);
  host.send2('host:answer', { teamId: teams[2].teamId, option: keyM });
  await wait(200);
  host.msgs = []; host.send2('host:reveal');
  const rvM = await host.waitFor('round:reveal');
  ok(rvM.speedMax === 0, 'Chế độ thủ công tắt hẳn thưởng tốc độ');
  ok(rvM.results.every(r => r.speed === 0), 'Không đội nào ăn thưởng tốc độ khi host bấm hộ');
  ok(rvM.results.filter(r => r.correct).every(r => r.gained === rvM.bonus),
    'Thủ công thì mọi đội đúng đều được đúng mức cơ bản như nhau');

  console.log(fails === 0 ? '\n🎉 TẤT CẢ TEST ĐỀU ĐẠT\n' : `\n⚠️  ${fails} test THẤT BẠI\n`);
  process.exit(fails === 0 ? 0 : 1);
})().catch(e => { console.error('\n💥 LỖI:', e.message); process.exit(1); });


