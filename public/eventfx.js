/* ═══════════════════════════════════════════════════════
   MÀN CÔNG BỐ CÂU SỰ KIỆN
   Overlay toàn màn hình + pháo hoa vẽ trên canvas.
   Dùng chung cho host.js và play.js:

     await playEventIntro({ kind, eyebrow, title, subtitle, ms });

   Server quyết định vòng nào có màn này (xem introFor() trong
   server.js) và đã cộng thêm `ms` vào hạn chót, nên thời gian
   trả lời của các đội không bị ăn bớt.
   ═══════════════════════════════════════════════════════ */

(function () {
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Bảng màu pháo hoa lấy từ style.css để không chọi với giao diện
  const PALETTE = {
    theory: ['#a78bfa', '#8b5cf6', '#22d3ee', '#ffffff', '#c4b5fd'],
    case:   ['#fb7185', '#f59e0b', '#fbbf24', '#ffffff', '#fda4af']
  };

  /** Một hạt pháo hoa. Bay lên, nổ, rơi xuống theo trọng lực. */
  function makeBurst(x, y, colors, count) {
    const parts = [];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const sp = 1.6 + Math.random() * 3.4;
      parts.push({
        x, y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: 1,
        decay: 0.006 + Math.random() * 0.009,
        color: colors[(Math.random() * colors.length) | 0],
        size: 2.1 + Math.random() * 2.4
      });
    }
    return parts;
  }

  function runFireworks(canvas, colors, durationMs) {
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
    // Đợt nổ đầu ngay lập tức, sau đó rải thêm cho tới gần cuối
    let nextAt = 0;

    const frame = (now) => {
      const elapsed = now - t0;

      // Làm mờ đuôi bằng cách BÀO ALPHA, không phủ màu lên.
      // Phủ màu đặc sẽ khiến canvas tối dần hơn cả nền overlay -> đuôi thành vệt đen.
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, .16)';
      ctx.fillRect(0, 0, W, H);

      if (elapsed > nextAt && elapsed < durationMs - 700) {
        const x = W * (0.12 + Math.random() * 0.76);
        const y = H * (0.16 + Math.random() * 0.44);
        parts = parts.concat(makeBurst(x, y, colors, 44 + ((Math.random() * 26) | 0)));
        nextAt = elapsed + 190 + Math.random() * 260;
      }

      ctx.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.035;        // trọng lực
        p.vx *= 0.992;
        p.life -= p.decay;
        if (p.life <= 0) continue;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      parts = parts.filter(p => p.life > 0 && p.y < H + 40);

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
   * Nếu người dùng bật "giảm chuyển động" thì bỏ pháo hoa, chỉ hiện chữ.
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

    const stop = REDUCED ? null : runFireworks(el.querySelector('.evfx-canvas'), colors, ms);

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
})();
