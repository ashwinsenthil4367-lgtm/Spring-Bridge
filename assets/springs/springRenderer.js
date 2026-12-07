/* ==========================================================================
   SPRING BRIDGE — Animated Spring & Trajectory Preview Renderer
   ========================================================================== */

(function (global) {
  const SpringBridge = (global.SpringBridge = global.SpringBridge || {});

  const SPRING_PALETTES = {
    light: {
      top: '#38bdf8',
      topLight: '#bae6fd',
      border: '#0369a1',
      label: 'LIGHT',
      coils: 3
    },
    standard: {
      top: '#22c55e',
      topLight: '#bbf7d0',
      border: '#14532d',
      label: 'STD',
      coils: 4
    },
    power: {
      top: '#f59e0b',
      topLight: '#fef08a',
      border: '#78350f',
      label: 'POWER',
      coils: 5
    }
  };

  class SpringRenderer {
    drawSpring(ctx, spring, isHovered = false) {
      const palette = SPRING_PALETTES[spring.strength] || SPRING_PALETTES.standard;
      const w = spring.w || 46;
      const baseH = 6;
      const padH = 9;
      // Compression ranges from 0 (rest) to 1 (squashed), negative = overshoot stretch
      const comp = spring.compression || 0;
      const coilH = Math.max(5, (spring.h || 20) - baseH - padH + (1 - comp) * 10 - comp * 8);
      const cx = spring.x;
      const bottomY = spring.y;
      const padY = bottomY - baseH - coilH - padH;

      ctx.save();

      // Contact shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.3)';
      ctx.beginPath();
      ctx.ellipse(cx, bottomY + 1, w * 0.56, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Highlight aura if hovered/draggable
      if (isHovered) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(cx - w / 2 - 5, padY - 5, w + 10, bottomY - padY + 8);
        ctx.setLineDash([]);
      }

      // Metallic coil zigzag
      const coils = palette.coils;
      const topCoilY = padY + padH;
      const botCoilY = bottomY - baseH;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const coilHalf = w * 0.3;
      ctx.moveTo(cx, botCoilY);
      for (let i = 1; i <= coils; i++) {
        const t = i / (coils + 1);
        const cy = botCoilY - (botCoilY - topCoilY) * t;
        const dir = i % 2 === 1 ? -1 : 1;
        ctx.lineTo(cx + dir * coilHalf, cy);
      }
      ctx.lineTo(cx, topCoilY);
      ctx.stroke();

      // Inner coil highlight
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Base anchor plate
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      this._roundRect(ctx, cx - w * 0.48, bottomY - baseH, w * 0.96, baseH, 3);
      ctx.fill();
      ctx.stroke();

      // Rivets
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(cx - w * 0.34, bottomY - baseH / 2, 1.8, 0, Math.PI * 2);
      ctx.arc(cx + w * 0.34, bottomY - baseH / 2, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Top bouncy pad
      const padGrad = ctx.createLinearGradient(cx - w / 2, padY, cx - w / 2, padY + padH);
      padGrad.addColorStop(0, palette.topLight);
      padGrad.addColorStop(0.35, palette.top);
      padGrad.addColorStop(1, palette.border);
      ctx.fillStyle = padGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      this._roundRect(ctx, cx - w / 2, padY, w, padH, 4.5);
      ctx.fill();
      ctx.stroke();

      // Strength arrows / label on pad
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 8px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(palette.label, cx, padY + 7.2);

      // Remove badge when hovered
      if (isHovered) {
        const bx = cx + w / 2 + 2;
        const by = padY - 6;
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('×', bx, by + 0.5);
      }

      ctx.restore();
    }

    drawGhost(ctx, x, y, strength, isValid, isDragging) {
      const palette = SPRING_PALETTES[strength] || SPRING_PALETTES.standard;
      const w = 46;
      const h = 22;

      ctx.save();
      ctx.globalAlpha = isValid ? (isDragging ? 0.85 : 0.65) : 0.55;

      // Ground marker ring
      ctx.strokeStyle = isValid ? '#4ade80' : '#f87171';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(x, y, w * 0.62, 6, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Ghost spring silhouette
      ctx.fillStyle = isValid ? palette.top : '#ef4444';
      ctx.strokeStyle = isValid ? '#ffffff' : '#fecaca';
      ctx.lineWidth = 2;
      this._roundRect(ctx, x - w / 2, y - h, w, 9, 4);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = isValid ? '#e2e8f0' : '#fca5a5';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 2);
      ctx.lineTo(x + 10, y - 7);
      ctx.lineTo(x - 10, y - 12);
      ctx.stroke();

      if (!isValid) {
        ctx.fillStyle = '#ef4444';
        ctx.font = '900 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✕', x, y - h - 6);
      } else if (isDragging) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 11px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('◀ Drag to adjust · Release to place ▶', x, y - h - 10);
      }

      ctx.restore();
    }

    drawTrajectoryPreview(ctx, points, strength) {
      if (!points || points.length < 2) return;
      const palette = SPRING_PALETTES[strength] || SPRING_PALETTES.standard;

      ctx.save();
      for (let i = 1; i < points.length; i++) {
        const p = points[i];
        const t = i / points.length;
        ctx.globalAlpha = Math.max(0.15, 0.88 - t * 0.7);
        ctx.fillStyle = i === points.length - 1 ? '#ffffff' : palette.topLight;
        ctx.beginPath();
        ctx.arc(p.x, p.y, i % 3 === 0 ? 3.5 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      const last = points[points.length - 1];
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = palette.top;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(last.x, last.y, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }
  }

  SpringBridge.SpringRenderer = SpringRenderer;
  SpringBridge.SPRING_PALETTES = SPRING_PALETTES;
})(window);
