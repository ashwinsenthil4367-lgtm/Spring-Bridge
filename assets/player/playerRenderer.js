/* ==========================================================================
   SPRING BRIDGE — Cartoon Player Sprite & Animation Renderer
   ========================================================================== */

(function (global) {
  const SpringBridge = (global.SpringBridge = global.SpringBridge || {});

  class PlayerRenderer {
    render(ctx, player, time, groundShadowY = null) {
      if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0) {
        // Subtle blink on respawn
        ctx.save();
        ctx.globalAlpha = 0.45;
        this._drawCharacter(ctx, player, time, groundShadowY);
        ctx.restore();
        return;
      }
      this._drawCharacter(ctx, player, time, groundShadowY);
    }

    _drawCharacter(ctx, player, time, groundShadowY) {
      const cx = player.x + player.w / 2;
      const bottomY = player.y + player.h;

      // Ground contact shadow
      if (groundShadowY !== null && groundShadowY >= bottomY - 4) {
        const dist = Math.max(0, groundShadowY - bottomY);
        const shadowScale = Math.max(0.25, 1 - dist / 240);
        ctx.save();
        ctx.fillStyle = `rgba(2, 6, 23, ${(0.34 * shadowScale).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(cx, groundShadowY + 2, 16 * shadowScale, 4.5 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(cx, bottomY);

      // Squash & stretch around feet
      const sx = player.scaleX || 1;
      const sy = player.scaleY || 1;
      const tilt = player.onGround
        ? Math.sin(player.walkCycle * 2) * (Math.abs(player.vx) > 20 ? 0.04 : 0)
        : Math.max(-0.22, Math.min(0.22, player.vx * 0.00055));

      ctx.rotate(tilt);
      ctx.scale(sx, sy);

      const dir = player.facing >= 0 ? 1 : -1;

      // Flowing scarf behind player
      ctx.save();
      const scarfWave = Math.sin(time * 12 + player.x * 0.05) * 4;
      const trailX = -dir * Math.min(20, 8 + Math.abs(player.vx) * 0.04);
      const trailY = -22 + Math.min(8, Math.max(-8, player.vy * 0.015));
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -23);
      ctx.quadraticCurveTo(trailX * 0.55, trailY + scarfWave, trailX, trailY - scarfWave * 0.6);
      ctx.stroke();
      ctx.restore();

      // Animated Legs & Spring Sneakers
      const moving = player.onGround && Math.abs(player.vx) > 15;
      const stride = moving ? Math.sin(player.walkCycle) * 6 : player.onGround ? 0 : 4;
      const liftA = moving ? Math.max(0, -Math.cos(player.walkCycle) * 4) : player.onGround ? 0 : 3;
      const liftB = moving ? Math.max(0, Math.cos(player.walkCycle) * 4) : player.onGround ? 0 : 1;

      // Back foot
      this._drawFoot(ctx, -4 - stride * 0.7, -3 - liftB, dir);
      // Front foot
      this._drawFoot(ctx, 4 + stride * 0.7, -3 - liftA, dir);

      // Torso (rounded adventure hoodie)
      const bodyGrad = ctx.createLinearGradient(-12, -30, 12, -8);
      bodyGrad.addColorStop(0, '#38bdf8');
      bodyGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      this._roundRect(ctx, -12, -28, 24, 21, 9);
      ctx.fill();
      ctx.stroke();

      // Chest emblem
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(dir * 2, -17, 4, 0, Math.PI * 2);
      ctx.fill();

      // Head
      const headY = -34;
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, headY, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Helmet / Cap with brim
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(0, headY - 2, 12, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cap visor
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(dir * 7, headY - 2, 8, 3.2, dir * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Goggle strap & cute goggles on forehead
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(dir * 3.5, headY - 6, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.arc(dir * 3.5, headY - 6, 2, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      const blink = Math.sin(time * 1.9) > 0.97;
      ctx.fillStyle = '#0f172a';
      if (blink && player.hurtTimer <= 0) {
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(dir * 1, headY + 1);
        ctx.lineTo(dir * 4.5, headY + 1);
        ctx.moveTo(dir * 6, headY + 1);
        ctx.lineTo(dir * 9, headY + 1);
        ctx.stroke();
      } else {
        const eyeRadius = player.vy < -250 || player.vy > 360 ? 2.2 : 1.9;
        ctx.beginPath();
        ctx.arc(dir * 2.4, headY + 1, eyeRadius, 0, Math.PI * 2);
        ctx.arc(dir * 7.4, headY + 1, eyeRadius, 0, Math.PI * 2);
        ctx.fill();

        // Eye sparkle
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(dir * 2.8, headY + 0.3, 0.7, 0, Math.PI * 2);
        ctx.arc(dir * 7.8, headY + 0.3, 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cheerful smile or "O" surprise mouth in mid-air
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (!player.onGround && Math.abs(player.vy) > 260) {
        ctx.arc(dir * 4.5, headY + 5.5, 2.1, 0, Math.PI * 2);
      } else {
        ctx.arc(dir * 4.5, headY + 4.5, 2.8, 0.15, Math.PI - 0.15);
      }
      ctx.stroke();

      ctx.restore();
    }

    _drawFoot(ctx, x, y, dir) {
      ctx.save();
      ctx.fillStyle = '#fb923c';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      this._roundRect(ctx, x - 5.5 + dir * 1.5, y - 4, 11, 7, 3.5);
      ctx.fill();
      ctx.stroke();
      // White sneaker sole
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x - 4.5 + dir * 1.5, y + 1, 9, 2);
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

  SpringBridge.PlayerRenderer = PlayerRenderer;
})(window);
