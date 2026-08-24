/* ═══════════════════════════════════════════════════════
   MÀN CÔNG BỐ CÂU SỰ KIỆN
   Overlay toàn màn hình + giấy vụn confetti vẽ trên canvas.
   Dùng chung cho host.js và play.js:

     await playEventIntro({ kind, eyebrow, title, subtitle, ms });

   Server quyết định vòng nào có màn này (xem introFor() trong
   server.js) và đã cộng thêm `ms` vào hạn chót, nên thời gian
   trả lời của các đội không bị ăn bớt.

   ⚠️ Nền là GIẤY SÁNG, không phải nền tối. Vì vậy:
   - không dùng composite 'lighter' (hạt sáng sẽ tan biến hết)
   - không bào alpha để tạo đuôi (vệt mờ trên nền kem trông bẩn)
   - mỗi hạt phải có VIỀN MỰC, không thì màu pastel chìm vào giấy
   ═══════════════════════════════════════════════════════ */

(function () {
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const INK = '#26314d';

  // Bảng màu lấy từ style.css để không chọi với giao diện
  const PALETTE = {
    theory: ['#ffd85e', '#cbbcf6', '#8fcdef', '#93dda9', '#fffdf5'],
    case:   ['#ffa98a', '#ffb1bd', '#ffd85e', '#cbbcf6', '#fffdf5']
  };

  const SHAPES = ['rect', 'rect', 'circle', 'star'];
  const pick = (a) => a[(Math.random() * a.length) | 0];

  /** Vẽ một mảnh giấy: tô màu phẳng rồi kẻ viền mực đè lên. */
  function drawPiece(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';

    if (p.shape === 'rect') {
      // Mảnh giấy lật qua lật lại: bóp chiều ngang theo pha quay
      const w = p.size * 1.5 * Math.abs(Math.cos(p.flip));
      ctx.beginPath();
      ctx.rect(-w / 2, -p.size / 2, Math.max(1.5, w), p.size);
      ctx.fill();
      if (w > 3) ctx.stroke();
    } else if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * .58, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      // Ngôi sao 5 cánh vẽ tay
      const R = p.size * .82, r = R * .44;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 ? r : R;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        i ? ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad)
          : ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function makePiece(x, y, colors, opts = {}) {
    return {
      x, y,
      vx: opts.vx !== undefined ? opts.vx : (Math.random() - .5) * 2,
      vy: opts.vy !== undefined ? opts.vy : Math.random() * 2,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - .5) * .16,
      flip: Math.random() * Math.PI,
      vflip: .05 + Math.random() * .09,
      size: opts.size || (7 + Math.random() * 9),
      color: pick(colors),
      shape: pick(SHAPES),
      alpha: 1,
      life: 1,
      decay: opts.decay || 0
    };
  }

  /** Chùm nổ toả tròn từ một điểm. */
  function makeBurst(x, y, colors, count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * .4;
      const sp = 3 + Math.random() * 7;
      out.push(makePiece(x, y, colors, {
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 2,
        decay: .004 + Math.random() * .005
      }));
    }
    return out;
  }

  function runConfetti(canvas, colors, durationMs) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W, H;
    const resize = () => {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let parts = [];
    let raf = 0;
    const t0 = performance.now();
    let nextBurst = 0;

    const frame = (now) => {
      const elapsed = now - t0;
      // Nền giấy sáng: xoá sạch mỗi khung, không để đuôi
      ctx.clearRect(0, 0, W, H);

      // Chùm nổ rải rác cho tới gần cuối
      if (elapsed > nextBurst && elapsed < durationMs - 600) {
        parts = parts.concat(makeBurst(
          W * (.15 + Math.random() * .7),
          H * (.2 + Math.random() * .4),
          colors, 30 + ((Math.random() * 18) | 0)
        ));
        nextBurst = elapsed + 240 + Math.random() * 300;
      }
      // Mưa giấy đều đặn từ mép trên
      if (elapsed < durationMs - 400 && Math.random() < .7) {
        parts.push(makePiece(Math.random() * W, -20, colors, { vy: 2 + Math.random() * 2.4, vx: (Math.random() - .5) * 1.4 }));
      }

      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += .16;          // trọng lực
        p.vx *= .988;
        p.rot += p.vrot;
        p.flip += p.vflip;
        p.life -= p.decay;
        p.alpha = Math.min(1, Math.max(0, p.life));
        if (p.alpha > 0) drawPiece(ctx, p);
      }
      parts = parts.filter(p => p.alpha > 0 && p.y < H + 60);

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }

  /**
   * Hiện màn công bố, tự đóng sau `ms`. Trả về Promise resolve khi đóng xong.
   * Nếu người dùng bật "giảm chuyển động" thì bỏ confetti, chỉ hiện chữ.
   */
  window.playEventIntro = function ({ kind = 'theory', eyebrow = '', title = '', subtitle = '', ms = 3200 }) {
    const colors = PALETTE[kind] || PALETTE.theory;

    const el = document.createElement('div');
    el.className = 'evfx evfx-' + kind;
    el.innerHTML = `
      <canvas class="evfx-canvas"></canvas>
      <div class="evfx-in">
        <div class="evfx-eyebrow">${eyebrow}</div>
        <div class="evfx-title">${title}</div>
        <div class="evfx-sub">${subtitle}</div>
      </div>`;
    document.body.appendChild(el);

    const stop = REDUCED ? null : runConfetti(el.querySelector('.evfx-canvas'), colors, ms);

    return new Promise(resolve => {
      setTimeout(() => {
        el.classList.add('evfx-out');
        setTimeout(() => {
          if (stop) stop();
          el.remove();
          resolve();
        }, 320);
      }, Math.max(0, ms - 320));
    });
  };

  /* ═══════════ GIẤY VỤN RƠI SUỐT VÒNG SỰ KIỆN ═══════════
     Overlay công bố chỉ kéo dài vài giây; phần này giữ cho cả vòng
     sự kiện luôn "sống": giấy vụn rơi chậm phía trước nội dung.
     Dừng lại ngay khi vòng kết thúc để không đốt pin điện thoại. */

  let amb = null;   // { el, ctx, parts, colors, W, H, density, raf }

  function ambientLoop() {
    const { ctx, W, H, parts, colors, density } = amb;

    ctx.clearRect(0, 0, W, H);

    // Bù cho số mảnh đã rơi khỏi khung.
    // Lượt đầu rải khắp chiều cao màn hình, không thì phải chờ hàng chục giây
    // mảnh mới rơi từ đỉnh xuống tới nơi — vòng chơi đã hết trước khi thấy gì.
    while (parts.length < density) {
      const p = makePiece(
        Math.random() * W,
        amb.seeded ? -20 - Math.random() * 60 : Math.random() * H,
        colors,
        { vy: .5 + Math.random() * .9, vx: (Math.random() - .5) * .5, size: 6 + Math.random() * 7 }
      );
      p.vrot *= .55;          // xoay chậm hơn lúc nổ, cho êm mắt
      p.alpha = .72;
      parts.push(p);
    }
    amb.seeded = true;

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.y += p.vy;
      p.rot += p.vrot;
      p.flip += p.vflip * .5;
      p.x += p.vx + Math.sin(p.flip) * .35;   // đong đưa như lá rơi
      if (p.y > H + 30) { parts.splice(i, 1); continue; }
      drawPiece(ctx, p);
    }
    ctx.globalAlpha = 1;

    amb.raf = requestAnimationFrame(ambientLoop);
  }

  /** Bật lớp giấy vụn. Gọi lại khi đang bật thì chỉ đổi màu, không dựng lại. */
  window.startEventAmbient = function (kind = 'theory') {
    if (REDUCED) return;
    const colors = PALETTE[kind] || PALETTE.theory;

    if (amb) { amb.colors = colors; return; }

    const el = document.createElement('canvas');
    el.className = 'ev-amb';
    document.body.appendChild(el);

    const ctx = el.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    amb = { el, ctx, parts: [], colors, raf: 0, W: 0, H: 0, density: 0 };

    const resize = () => {
      amb.W = el.clientWidth; amb.H = el.clientHeight;
      el.width = amb.W * dpr; el.height = amb.H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Màn nhỏ (điện thoại) ít mảnh hơn cho đỡ tốn pin
      amb.density = Math.round(Math.min(46, (amb.W * amb.H) / 32000));
    };
    resize();
    amb.resize = resize;
    window.addEventListener('resize', resize);

    requestAnimationFrame(() => el.classList.add('on'));
    amb.raf = requestAnimationFrame(ambientLoop);
  };

  /** Tắt lớp giấy vụn (mờ dần rồi gỡ khỏi DOM). */
  window.stopEventAmbient = function () {
    if (!amb) return;
    const dying = amb;
    amb = null;
    dying.el.classList.remove('on');
    cancelAnimationFrame(dying.raf);
    window.removeEventListener('resize', dying.resize);
    setTimeout(() => dying.el.remove(), 800);
  };
})();
