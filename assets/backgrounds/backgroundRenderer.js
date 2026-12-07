/* ==========================================================================
   SPRING BRIDGE — Layered Cartoon Background Scenery Renderer
   ========================================================================== */

(function (global) {
  const SpringBridge = (global.SpringBridge = global.SpringBridge || {});

  class BackgroundRenderer {
    constructor() {
      this.clouds = [
        { x: 110, y: 95, scale: 1.0, speed: 12 },
        { x: 390, y: 65, scale: 0.78, speed: 9 },
        { x: 720, y: 115, scale: 1.15, speed: 14 },
        { x: 1030, y: 80, scale: 0.85, speed: 10 }
      ];
      this.stars = Array.from({ length: 42 }, (_, i) => ({
        x: (i * 173) % 1200,
        y: 20 + ((i * 89) % 280),
        r: 1 + (i % 3) * 0.7,
        phase: i * 0.9
      }));
    }

    update(dt) {
      for (const c of this.clouds) {
        c.x += c.speed * dt;
        if (c.x > 1310) c.x = -140;
      }
    }

    render(ctx, width, height, theme, time) {
      if (theme === 'canyon') {
        this._drawCanyon(ctx, width, height, time);
      } else if (theme === 'twilight') {
        this._drawTwilight(ctx, width, height, time);
      } else if (theme === 'aurora') {
        this._drawAurora(ctx, width, height, time);
      } else {
        this._drawMeadow(ctx, width, height, time);
      }

      // Bottom chasm danger fog/glow
      this._drawAbyssMist(ctx, width, height, theme, time);
    }

    _drawMeadow(ctx, w, h, time) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(0.55, '#bae6fd');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Sun & rays
      const sunX = 1040;
      const sunY = 105;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 15, sunX, sunY, 155);
      sunGlow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      sunGlow.addColorStop(0.35, 'rgba(253, 224, 71, 0.35)');
      sunGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 155, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 36 + Math.sin(time * 2) * 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Clouds
      for (const c of this.clouds) {
        this._drawCloud(ctx, c.x, c.y, c.scale, 'rgba(255, 255, 255, 0.88)');
      }

      // Distant hills
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, 440);
      ctx.quadraticCurveTo(220, 355, 450, 430);
      ctx.quadraticCurveTo(730, 505, 980, 390);
      ctx.quadraticCurveTo(1110, 345, w, 405);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, 515);
      ctx.quadraticCurveTo(190, 455, 410, 520);
      ctx.quadraticCurveTo(640, 580, 910, 495);
      ctx.quadraticCurveTo(1070, 460, w, 510);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    _drawCanyon(ctx, w, h, time) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#7c2d12');
      sky.addColorStop(0.42, '#ea580c');
      sky.addColorStop(0.8, '#fdba74');
      sky.addColorStop(1, '#fed7aa');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Setting sun
      const sunGlow = ctx.createRadialGradient(600, 310, 20, 600, 310, 210);
      sunGlow.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
      sunGlow.addColorStop(0.45, 'rgba(251, 146, 60, 0.35)');
      sunGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(600, 310, 210, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(600, 310, 52, 0, Math.PI * 2);
      ctx.fill();

      for (const c of this.clouds) {
        this._drawCloud(ctx, c.x, c.y + 15, c.scale, 'rgba(254, 215, 170, 0.52)');
      }

      // Canyon mesas
      ctx.fillStyle = '#9a3412';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, 450);
      ctx.lineTo(130, 450);
      ctx.lineTo(175, 395);
      ctx.lineTo(310, 395);
      ctx.lineTo(350, 470);
      ctx.lineTo(540, 470);
      ctx.lineTo(590, 415);
      ctx.lineTo(750, 415);
      ctx.lineTo(800, 480);
      ctx.lineTo(980, 480);
      ctx.lineTo(1040, 390);
      ctx.lineTo(w, 390);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Distant suspension silhouette
      ctx.strokeStyle = 'rgba(67, 20, 7, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(150, 495);
      ctx.quadraticCurveTo(600, 550 + Math.sin(time * 1.4) * 3, 1080, 495);
      ctx.stroke();
    }

    _drawTwilight(ctx, w, h, time) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#0f172a');
      sky.addColorStop(0.45, '#312e81');
      sky.addColorStop(0.85, '#4c1d95');
      sky.addColorStop(1, '#581c87');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Twinkling stars
      for (const s of this.stars) {
        const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.5 + s.phase));
        ctx.fillStyle = `rgba(248, 250, 252, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crescent moon
      ctx.save();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(175, 115, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b1b4b';
      ctx.beginPath();
      ctx.arc(191, 106, 31, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (const c of this.clouds) {
        this._drawCloud(ctx, c.x, c.y + 10, c.scale * 0.9, 'rgba(139, 92, 246, 0.22)');
      }

      // Floating castle silhouettes
      ctx.fillStyle = 'rgba(30, 27, 75, 0.72)';
      const towers = [
        { x: 120, y: 420, w: 75, h: 260 },
        { x: 430, y: 460, w: 95, h: 220 },
        { x: 760, y: 410, w: 85, h: 270 },
        { x: 1030, y: 440, w: 90, h: 240 }
      ];
      for (const t of towers) {
        ctx.fillRect(t.x, t.y, t.w, t.h);
        ctx.beginPath();
        ctx.moveTo(t.x - 8, t.y);
        ctx.lineTo(t.x + t.w / 2, t.y - 36);
        ctx.lineTo(t.x + t.w + 8, t.y);
        ctx.closePath();
        ctx.fill();
      }
    }

    _drawAurora(ctx, w, h, time) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#020617');
      sky.addColorStop(0.5, '#0f172a');
      sky.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Stars
      for (const s of this.stars) {
        const alpha = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 3 + s.phase));
        ctx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Flowing Aurora ribbons
      const ribbons = [
        { y: 125, c1: 'rgba(34, 211, 238, 0.25)', c2: 'rgba(74, 222, 128, 0.05)', amp: 32, spd: 0.9 },
        { y: 175, c1: 'rgba(168, 85, 247, 0.22)', c2: 'rgba(56, 189, 248, 0.05)', amp: 24, spd: 1.3 }
      ];
      for (const rb of ribbons) {
        const grad = ctx.createLinearGradient(0, rb.y - 60, 0, rb.y + 90);
        grad.addColorStop(0, rb.c1);
        grad.addColorStop(1, rb.c2);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, rb.y);
        for (let x = 0; x <= w; x += 60) {
          const yOff = Math.sin(x * 0.006 + time * rb.spd) * rb.amp;
          ctx.lineTo(x, rb.y + yOff);
        }
        ctx.lineTo(w, rb.y + 110);
        ctx.lineTo(0, rb.y + 110);
        ctx.closePath();
        ctx.fill();
      }

      // Jagged crystal peaks
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, 480);
      ctx.lineTo(170, 390);
      ctx.lineTo(310, 495);
      ctx.lineTo(500, 355);
      ctx.lineTo(680, 490);
      ctx.lineTo(860, 375);
      ctx.lineTo(1040, 485);
      ctx.lineTo(w, 405);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    _drawCloud(ctx, x, y, scale, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.arc(24, -8, 28, 0, Math.PI * 2);
      ctx.arc(52, 0, 22, 0, Math.PI * 2);
      ctx.arc(26, 8, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawAbyssMist(ctx, w, h, theme, time) {
      const dangerColor =
        theme === 'canyon'
          ? 'rgba(239, 68, 68, 0.36)'
          : theme === 'aurora'
            ? 'rgba(244, 63, 94, 0.38)'
            : theme === 'twilight'
              ? 'rgba(168, 85, 247, 0.32)'
              : 'rgba(14, 165, 233, 0.28)';

      const mist = ctx.createLinearGradient(0, h - 70, 0, h);
      mist.addColorStop(0, 'rgba(15, 23, 42, 0)');
      mist.addColorStop(1, dangerColor);
      ctx.fillStyle = mist;
      ctx.fillRect(0, h - 70, w, 70);

      // Subtle wavy abyss indicator line at very bottom
      ctx.save();
      ctx.strokeStyle = theme === 'meadow' ? 'rgba(56, 189, 248, 0.45)' : 'rgba(248, 113, 113, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const y = h - 10 + Math.sin(x * 0.03 + time * 3.5) * 3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  SpringBridge.BackgroundRenderer = BackgroundRenderer;
})(window);
