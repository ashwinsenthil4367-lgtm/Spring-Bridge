/* ==========================================================================
   SPRING BRIDGE — Particle & Floating Text Effects System
   ========================================================================== */

(function (global) {
  const SpringBridge = (global.SpringBridge = global.SpringBridge || {});

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.rings = [];
      this.popups = [];
    }

    clear() {
      this.particles = [];
      this.rings = [];
      this.popups = [];
    }

    emitSpringBurst(x, y, color = '#4ade80', count = 18) {
      this.rings.push({
        x,
        y,
        radius: 6,
        maxRadius: 48,
        alpha: 0.9,
        color
      });

      for (let i = 0; i < count; i++) {
        const angle = -Math.PI + Math.random() * Math.PI;
        const speed = 80 + Math.random() * 210;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 20,
          y: y - 4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 3 + Math.random() * 4.5,
          life: 0.42 + Math.random() * 0.25,
          maxLife: 0.67,
          gravity: 420,
          color: i % 3 === 0 ? '#ffffff' : color,
          shape: i % 4 === 0 ? 'star' : 'circle'
        });
      }
    }

    emitDust(x, y, count = 8) {
      for (let i = 0; i < count; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y - 2,
          vx: dir * (25 + Math.random() * 65),
          vy: -20 - Math.random() * 45,
          size: 3 + Math.random() * 3.5,
          life: 0.28 + Math.random() * 0.16,
          maxLife: 0.44,
          gravity: 160,
          color: 'rgba(226, 232, 240, 0.85)',
          shape: 'circle'
        });
      }
    }

    emitStarCollect(x, y) {
      this.rings.push({
        x,
        y,
        radius: 5,
        maxRadius: 44,
        alpha: 0.95,
        color: '#fbbf24'
      });

      for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.2;
        const speed = 70 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3.5 + Math.random() * 3.5,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          gravity: 180,
          color: i % 2 === 0 ? '#fde047' : '#fb923c',
          shape: 'star'
        });
      }
    }

    emitCheckpoint(x, y) {
      this.rings.push({
        x,
        y: y - 24,
        radius: 6,
        maxRadius: 62,
        alpha: 0.95,
        color: '#34d399'
      });

      const colors = ['#34d399', '#fbbf24', '#38bdf8', '#ffffff'];
      for (let i = 0; i < 24; i++) {
        const angle = -Math.PI * 0.95 + Math.random() * Math.PI * 0.9;
        const speed = 90 + Math.random() * 190;
        this.particles.push({
          x,
          y: y - 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 50,
          size: 3.5 + Math.random() * 4,
          life: 0.6 + Math.random() * 0.35,
          maxLife: 0.95,
          gravity: 300,
          color: colors[i % colors.length],
          shape: 'rect'
        });
      }
    }

    emitHurt(x, y) {
      this.rings.push({
        x,
        y,
        radius: 6,
        maxRadius: 52,
        alpha: 0.95,
        color: '#f87171'
      });
      for (let i = 0; i < 20; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 90 + Math.random() * 210;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          size: 4 + Math.random() * 4,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          gravity: 480,
          color: i % 2 === 0 ? '#ef4444' : '#fca5a5',
          shape: 'rect'
        });
      }
    }

    emitFirework(x, y) {
      const palette = ['#fbbf24', '#38bdf8', '#4ade80', '#f472b6', '#a78bfa', '#ffffff'];
      const color = palette[Math.floor(Math.random() * palette.length)];
      this.rings.push({
        x,
        y,
        radius: 4,
        maxRadius: 72,
        alpha: 0.85,
        color
      });
      for (let i = 0; i < 26; i++) {
        const angle = (Math.PI * 2 * i) / 26 + (Math.random() - 0.5) * 0.15;
        const speed = 75 + Math.random() * 195;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 4,
          life: 0.75 + Math.random() * 0.45,
          maxLife: 1.2,
          gravity: 160,
          color: i % 3 === 0 ? '#ffffff' : color,
          shape: i % 2 === 0 ? 'star' : 'circle'
        });
      }
    }

    addPopup(x, y, text, color = '#fde047') {
      this.popups.push({
        x,
        y,
        text,
        color,
        vy: -52,
        life: 1.05,
        maxLife: 1.05
      });
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.radius += 170 * dt;
        r.alpha -= 2.3 * dt;
        if (r.alpha <= 0 || r.radius >= r.maxRadius) {
          this.rings.splice(i, 1);
        }
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.life -= dt;
        if (pop.life <= 0) {
          this.popups.splice(i, 1);
          continue;
        }
        pop.y += pop.vy * dt;
        pop.vy *= 0.96;
      }
    }

    render(ctx) {
      // Shockwave rings
      for (const r of this.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.life * 7);
          ctx.fillRect(-p.size * 0.6, -p.size * 0.6, p.size * 1.2, p.size * 1.2);
        } else if (p.shape === 'star') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.life * 4);
          ctx.beginPath();
          for (let j = 0; j < 4; j++) {
            const a = (j * Math.PI) / 2;
            ctx.lineTo(Math.cos(a) * p.size * 1.3, Math.sin(a) * p.size * 1.3);
            ctx.lineTo(Math.cos(a + Math.PI / 4) * p.size * 0.45, Math.sin(a + Math.PI / 4) * p.size * 0.45);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Floating score popups
      for (const pop of this.popups) {
        const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '900 16px "Trebuchet MS", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }
    }
  }

  SpringBridge.ParticleSystem = ParticleSystem;
})(window);
