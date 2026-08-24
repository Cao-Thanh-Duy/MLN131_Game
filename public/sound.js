/* ═══════════════════════════════════════════════════════
   ÂM THANH — CHỈ CHẠY Ở MÁY CHIẾU
   Nạp ở `index.html` và `host.html`, KHÔNG nạp ở `play.html`:
   8 điện thoại cùng phát nhạc trong lớp là thảm hoạ, và mỗi máy
   lệch nhau vài trăm mili-giây nên nghe như tiếng vọng.

     Sound.music('ingame')      đổi nhạc nền (tự cross-fade)
     Sound.sfx('notify')        phát tiếng báo một lần
     Sound.mount(el)            gắn nút bật/tắt tiếng vào el

   File nhạc nằm ở /sound/. Tên biến ở TRACKS là tên dùng trong code,
   đổi file thì sửa đúng một chỗ đó.
   ═══════════════════════════════════════════════════════ */

window.Sound = (function () {
  const TRACKS = {
    lobbyHome: { src: '/sound/Background_Lobby.mp3',    vol: .30, loop: true },
    lobbyHost: { src: '/sound/Background_Lobby_01.mp3', vol: .30, loop: true },
    ingame:    { src: '/sound/Background_InGame.mp3',   vol: .24, loop: true },
    eventTime: { src: '/sound/Event_Time.mp3',          vol: .34, loop: true },
    event:     { src: '/sound/Event.mp3',               vol: .65, loop: false },
    notify:    { src: '/sound/Notification.mp3',        vol: .40, loop: false }
  };

  const FADE_MS = 600;
  const el = {};              // tên -> phần tử Audio (nhạc nền, dùng lại)
  let current = null;         // tên bản nhạc nền đang chạy
  let muted = false;
  let armed = false;          // trình duyệt đã cho phép phát chưa
  let gain = 1;               // hệ số âm lượng chung do người dẫn kéo, 0…1
  let btns = [];
  let sliders = [];

  try {
    muted = localStorage.getItem('gdMuted') === '1';
    const g = parseFloat(localStorage.getItem('gdVol'));
    if (g >= 0 && g <= 1) gain = g;
  } catch { /* chế độ riêng tư */ }

  /** Âm lượng thật của một bản = mức riêng của nó × hệ số chung. */
  const volOf = (name) => TRACKS[name].vol * gain;

  function audioFor(name) {
    if (el[name]) return el[name];
    const t = TRACKS[name];
    const a = new Audio(t.src);
    a.loop = t.loop;
    a.volume = volOf(name);
    a.preload = 'auto';
    el[name] = a;
    return a;
  }

  /** Đổi âm lượng dần trong FADE_MS. Gọi lại giữa chừng thì lần trước bị huỷ. */
  function fade(a, to, done) {
    clearInterval(a._fade);
    const from = a.volume;
    const t0 = performance.now();
    a._fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / FADE_MS);
      a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k === 1) { clearInterval(a._fade); if (done) done(); }
    }, 40);
  }

  /** Thử phát. Bị trình duyệt chặn thì đợi cú chạm đầu tiên rồi phát lại. */
  function tryPlay(a) {
    const p = a.play();
    if (p && p.catch) p.catch(() => { armed = false; paint(); });
  }

  function startCurrent() {
    if (!current || muted) return;
    const a = audioFor(current);
    a.volume = 0;
    tryPlay(a);
    fade(a, volOf(current));
  }

  /* ---------- giao diện nút bật/tắt ---------- */

  const ICON_ON  = '<svg viewBox="0 0 24 24" fill="none" stroke="#26314d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const ICON_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="#26314d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/></svg>';

  function paint() {
    for (const b of btns) {
      b.innerHTML = (muted ? ICON_OFF : ICON_ON) + `<span>${muted ? 'Tắt tiếng' : (armed ? 'Có tiếng' : 'Bấm để bật tiếng')}</span>`;
      b.classList.toggle('off', muted);
      // Chưa được trình duyệt cho phát thì nhấp nháy để người dẫn để ý mà bấm
      b.classList.toggle('nudge', !muted && !armed);
      b.setAttribute('aria-pressed', String(!muted));
    }
    for (const s of sliders) {
      s.value = String(Math.round(gain * 100));
      s.disabled = muted;
      // Tô phần đã kéo bằng gradient theo đúng giá trị hiện tại
      s.style.setProperty('--fill', Math.round(gain * 100) + '%');
    }
  }

  /** Kéo thanh âm lượng: áp ngay vào bản đang phát, không đợi đổi bài. */
  function setGain(v) {
    gain = Math.max(0, Math.min(1, v));
    try { localStorage.setItem('gdVol', String(gain)); } catch { /* bỏ qua */ }
    if (current && el[current]) {
      clearInterval(el[current]._fade);      // huỷ fade đang chạy, không nó ghi đè lại
      el[current].volume = volOf(current);
    }
    paint();
  }

  /* Trình duyệt chỉ cho phát nhạc sau khi người dùng chạm vào trang.
     Bắt cú chạm đầu tiên ở bất kỳ đâu để nhạc tự lên, người dẫn không
     phải nhớ bấm nút nào cả. */
  function arm() {
    if (armed) return;
    armed = true;
    startCurrent();
    paint();
  }
  ['pointerdown', 'keydown'].forEach(ev =>
    document.addEventListener(ev, arm, { once: true, capture: true }));

  return {
    /** Đổi nhạc nền sang `name` (null = tắt hẳn). Trùng bản đang chạy thì bỏ qua. */
    music(name) {
      if (current === name) return;
      const old = current;
      current = name;
      if (old && el[old]) {
        const a = el[old];
        fade(a, 0, () => { a.pause(); a.currentTime = 0; });
      }
      if (name && armed && !muted) startCurrent();
    },

    /** Phát tiếng báo một lần. Cho phép chồng tiếng bằng cách nhân bản node. */
    sfx(name) {
      if (muted || !armed) return;
      const t = TRACKS[name];
      if (!t) return;
      const a = new Audio(t.src);
      a.volume = t.vol * gain;
      a.play().catch(() => { /* chưa được phép thì thôi, không làm gì cả */ });
    },

    toggle() {
      muted = !muted;
      try { localStorage.setItem('gdMuted', muted ? '1' : '0'); } catch { /* bỏ qua */ }
      if (muted) {
        for (const k in el) { el[k].pause(); }
      } else {
        arm();
        startCurrent();
      }
      paint();
      return muted;
    },

    /** Ảnh chụp trạng thái, chỉ để soi lỗi — các Audio tạo bằng `new Audio()`
     *  không nằm trong DOM nên không truy vấn từ ngoài được. */
    state() {
      return {
        muted, armed, gain, current,
        volume: current && el[current] ? el[current].volume : null
      };
    },

    /** Gắn nút bật/tắt tiếng vào một phần tử có sẵn trong trang. */
    mount(node) {
      if (!node) return;
      node.classList.add('sndbtn');
      node.onclick = () => window.Sound.toggle();
      btns.push(node);
      paint();
    },

    /** Gắn thanh kéo âm lượng — truyền vào một <input type="range">. */
    mountVolume(node) {
      if (!node) return;
      node.classList.add('sndvol');
      node.type = 'range';
      node.min = '0'; node.max = '100'; node.step = '1';
      node.setAttribute('aria-label', 'Âm lượng');
      // 'input' để nghe thay đổi ngay lúc đang kéo, không đợi thả tay
      node.addEventListener('input', () => {
        if (muted) window.Sound.toggle();     // kéo thanh thì coi như muốn bật tiếng lại
        arm();
        setGain(Number(node.value) / 100);
      });
      sliders.push(node);
      paint();
    }
  };
})();
