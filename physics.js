/* ==========================================================================
   SPRING BRIDGE — Deterministic 2D Physics, Collision & Spring Placement Engine
   ========================================================================== */

(function (global) {
  const SpringBridge = (global.SpringBridge = global.SpringBridge || {});

  const WORLD_WIDTH = 1200;
  const WORLD_HEIGHT = 680;
  const GRAVITY = 1280;
  const MAX_FALL_SPEED = 920;
  const MOVE_SPEED = 245;
  const GROUND_ACCEL = 2300;
  const GROUND_FRICTION = 2100;
  const AIR_ACCEL = 1180;
  const SPRING_WIDTH = 46;
  const SPRING_HALF_W = SPRING_WIDTH / 2;

  const SPRING_SPECS = {
    light: {
      id: 'light',
      name: 'Light Spring',
      vy: -490,
      vx: 230,
      color: '#38bdf8'
    },
    standard: {
      id: 'standard',
      name: 'Standard Spring',
      vy: -630,
      vx: 275,
      color: '#22c55e'
    },
    power: {
      id: 'power',
      name: 'Power Spring',
      vy: -775,
      vx: 295,
      color: '#f59e0b'
    }
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function circleIntersectsAABB(cx, cy, radius, rect) {
    const nearestX = clamp(cx, rect.x, rect.x + rect.w);
    const nearestY = clamp(cy, rect.y, rect.y + rect.h);
    const dx = cx - nearestX;
    const dy = cy - nearestY;
    return dx * dx + dy * dy < radius * radius;
  }

  function distPointToSegmentSq(px, py, x1, y1, x2, y2) {
    const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
    if (l2 === 0) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = clamp(t, 0, 1);
    const projX = x1 + t * (x2 - x1);
    const projY = y1 + t * (y2 - y1);
    return (px - projX) * (px - projX) + (py - projY) * (py - projY);
  }

  function updateWorldEntities(levelState, dt, elapsed) {
    // Update moving platforms and compute per-step delta
    for (const plat of levelState.platforms) {
      plat.dx = 0;
      plat.dy = 0;
      if (plat.moving) {
        const m = plat.moving;
        const phase = (elapsed * m.speed + (m.phase || 0)) * Math.PI * 2;
        const factor = 0.5 - 0.5 * Math.cos(phase);
        const newX = m.x1 + (m.x2 - m.x1) * factor;
        const newY = m.y1 + (m.y2 - m.y1) * factor;
        plat.dx = newX - plat.x;
        plat.dy = newY - plat.y;
        plat.x = newX;
        plat.y = newY;
      }
    }

    // Keep springs anchored to moving platforms & animate recoil
    for (const spr of levelState.springs) {
      if (spr.platformId) {
        const plat = levelState.platformsById[spr.platformId];
        if (plat) {
          spr.x = plat.x + spr.localX;
          spr.y = plat.y;
        }
      }
      if (spr.cooldown > 0) {
        spr.cooldown = Math.max(0, spr.cooldown - dt);
      }
      // Damped harmonic spring animation
      if (Math.abs(spr.compression) > 0.002 || Math.abs(spr.recoilVel) > 0.002) {
        const k = 260;
        const damp = 14;
        const accel = -k * spr.compression - damp * spr.recoilVel;
        spr.recoilVel += accel * dt;
        spr.compression += spr.recoilVel * dt;
        spr.compression = clamp(spr.compression, -0.45, 1.0);
      } else {
        spr.compression = 0;
        spr.recoilVel = 0;
      }
    }

    // Update moving barriers
    for (const bar of levelState.barriers) {
      const phase = (elapsed * bar.speed + (bar.phase || 0)) * Math.PI * 2;
      const factor = 0.5 - 0.5 * Math.cos(phase);
      bar.x = bar.x1 + (bar.x2 - bar.x1) * factor;
      bar.y = bar.y1 + (bar.y2 - bar.y1) * factor;
    }

    // Update rotating obstacles
    for (const rot of levelState.rotators) {
      rot.angle = (rot.angle + rot.angularSpeed * dt) % (Math.PI * 2);
    }
  }

  function stepPlayerPhysics(player, input, levelState, dt) {
    const events = {
      landed: false,
      bouncedSpring: null,
      newPlatform: null,
      collectedStars: [],
      reachedCheckpoint: false,
      reachedFinish: false,
      hazardHit: null,
      fellOut: false
    };

    if (player.invulnTimer > 0) {
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    }
    if (player.hurtTimer > 0) {
      player.hurtTimer = Math.max(0, player.hurtTimer - dt);
    }

    // Carry player with moving platform they were standing on
    if (player.onGround && player.standingPlatformId) {
      const plat = levelState.platformsById[player.standingPlatformId];
      if (plat) {
        player.x += plat.dx;
        player.y += plat.dy;
      }
    }

    // Horizontal input
    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    if (moveDir !== 0) {
      player.facing = moveDir;
    }

    if (player.onGround) {
      if (moveDir !== 0) {
        const targetVx = moveDir * MOVE_SPEED;
        if (player.vx < targetVx) {
          player.vx = Math.min(targetVx, player.vx + GROUND_ACCEL * dt);
        } else if (player.vx > targetVx) {
          player.vx = Math.max(targetVx, player.vx - GROUND_ACCEL * dt);
        }
      } else {
        if (player.vx > 0) {
          player.vx = Math.max(0, player.vx - GROUND_FRICTION * dt);
        } else if (player.vx < 0) {
          player.vx = Math.min(0, player.vx + GROUND_FRICTION * dt);
        }
      }
    } else {
      // Responsive mid-air steering while preserving spring launch momentum
      if (moveDir !== 0) {
        const maxAirVx = Math.max(MOVE_SPEED + 25, Math.abs(player.launchVx || 0));
        player.vx += moveDir * AIR_ACCEL * dt;
        player.vx = clamp(player.vx, -maxAirVx, maxAirVx);
      } else if (player.launchVx <= 0) {
        // Gentle air damping only for non-spring walks/drops off ledges
        player.vx *= Math.pow(0.985, dt * 60);
      }
    }

    // Gravity
    player.vy = Math.min(MAX_FALL_SPEED, player.vy + GRAVITY * dt);

    // Move X & resolve horizontal collisions
    player.x += player.vx * dt;
    if (player.x < 0) {
      player.x = 0;
      player.vx = Math.max(0, player.vx);
    } else if (player.x + player.w > WORLD_WIDTH) {
      player.x = WORLD_WIDTH - player.w;
      player.vx = Math.min(0, player.vx);
    }

    for (const plat of levelState.platforms) {
      if (aabbOverlap(player, plat)) {
        if (player.vx > 0) {
          player.x = plat.x - player.w;
          player.vx = 0;
        } else if (player.vx < 0) {
          player.x = plat.x + plat.w;
          player.vx = 0;
        }
      }
    }

    // Move Y & resolve vertical collisions
    const prevBottom = player.y + player.h;
    const wasOnGround = player.onGround;
    player.y += player.vy * dt;

    if (player.y < 6) {
      player.y = 6;
      if (player.vy < 0) player.vy = 0;
    }

    player.onGround = false;
    player.standingPlatformId = null;

    for (const plat of levelState.platforms) {
      if (aabbOverlap(player, plat)) {
        if (player.vy >= 0 && prevBottom <= plat.y + 18 + Math.max(0, plat.dy)) {
          player.y = plat.y - player.h;
          if (!wasOnGround && player.vy > 140) {
            events.landed = true;
            player.scaleX = 1.24;
            player.scaleY = 0.78;
          }
          player.vy = 0;
          player.launchVx = 0;
          player.onGround = true;
          player.standingPlatformId = plat.id;
          events.newPlatform = plat;
        } else if (player.vy < 0) {
          player.y = plat.y + plat.h;
          player.vy = 0;
        }
      }
    }

    // Recover squash & stretch smoothly
    player.scaleX += (1 - player.scaleX) * Math.min(1, 14 * dt);
    player.scaleY += (1 - player.scaleY) * Math.min(1, 14 * dt);

    if (player.onGround && Math.abs(player.vx) > 15) {
      player.walkCycle += Math.abs(player.vx) * 0.055 * dt;
    }

    // Check Spring collisions (trigger when walking onto pad or landing from above)
    for (const spr of levelState.springs) {
      if (spr.cooldown > 0) continue;
      const sprBox = {
        x: spr.x - spr.w / 2,
        y: spr.y - 23,
        w: spr.w,
        h: 23
      };
      const playerCenter = player.x + player.w / 2;
      const horizReady = !wasOnGround || Math.abs(playerCenter - spr.x) <= spr.w / 2;
      if (horizReady && aabbOverlap(player, sprBox)) {
        const spec = SPRING_SPECS[spr.strength] || SPRING_SPECS.standard;
        const offset = clamp((playerCenter - spr.x) / (spr.w / 2), -1, 1);

        let dir;
        if (Math.abs(player.vx) > 20) {
          dir = player.vx > 0 ? 1 : -1;
        } else if (Math.abs(offset) > 0.15) {
          dir = offset > 0 ? 1 : -1;
        } else {
          dir = player.facing >= 0 ? 1 : -1;
        }

        // Align launch cleanly onto the spring pad so jump matches the trajectory preview
        const targetX = spr.x - player.w / 2;
        player.x = wasOnGround ? targetX : player.x + (targetX - player.x) * 0.4;

        const offsetBias = wasOnGround ? 0 : offset * 24;
        const launchVy = spec.vy * (wasOnGround ? 1 : 1 - Math.abs(offset) * 0.03);
        const launchVx = dir * spec.vx + offsetBias;

        player.y = spr.y - 24 - player.h;
        player.vy = launchVy;
        player.vx = launchVx;
        player.launchVx = Math.abs(launchVx);
        player.facing = launchVx >= 0 ? 1 : -1;
        player.onGround = false;
        player.standingPlatformId = null;
        player.scaleX = 0.74;
        player.scaleY = 1.32;
        player.lastSpringId = spr.id;

        spr.compression = 1.0;
        spr.recoilVel = -12;
        spr.cooldown = 0.24;
        spr.usedCount = (spr.usedCount || 0) + 1;

        events.bouncedSpring = spr;
        break;
      }
    }

    // Check Collectible Stars
    for (const star of levelState.stars) {
      if (star.collected) continue;
      const starRect = {
        x: star.x - 16,
        y: star.y - 16,
        w: 32,
        h: 32
      };
      if (aabbOverlap(player, starRect)) {
        star.collected = true;
        events.collectedStars.push(star);
      }
    }

    // Check Checkpoint
    if (levelState.checkpoint && !levelState.checkpoint.reached) {
      const cp = levelState.checkpoint;
      const cpRect = { x: cp.x - 18, y: cp.y - 68, w: 36, h: 68 };
      if (aabbOverlap(player, cpRect)) {
        cp.reached = true;
        events.reachedCheckpoint = true;
      }
    }

    // Check Finish Gate
    if (levelState.finish) {
      const fin = levelState.finish;
      const finRect = { x: fin.x - 24, y: fin.y - 76, w: 48, h: 76 };
      if (aabbOverlap(player, finRect)) {
        events.reachedFinish = true;
      }
    }

    // Check Fall Out
    if (player.y > WORLD_HEIGHT + 28) {
      events.fellOut = true;
      return events;
    }

    // Check Hazards (only if not invulnerable)
    if (player.invulnTimer <= 0) {
      const hurtBox = {
        x: player.x + 4,
        y: player.y + 4,
        w: player.w - 8,
        h: player.h - 6
      };

      // Spikes
      for (const spk of levelState.spikes) {
        const spkBox = {
          x: spk.x + 3,
          y: spk.y - spk.h + 4,
          w: Math.max(6, spk.w - 6),
          h: Math.max(6, spk.h - 4)
        };
        if (aabbOverlap(hurtBox, spkBox)) {
          events.hazardHit = 'spikes';
          return events;
        }
      }

      // Moving Barriers
      for (const bar of levelState.barriers) {
        const barBox = {
          x: bar.x + 3,
          y: bar.y + 3,
          w: Math.max(6, bar.w - 6),
          h: Math.max(6, bar.h - 6)
        };
        if (aabbOverlap(hurtBox, barBox)) {
          events.hazardHit = 'barrier';
          return events;
        }
      }

      // Rotating Obstacles (center hub + rotating blades)
      for (const rot of levelState.rotators) {
        const pcx = hurtBox.x + hurtBox.w / 2;
        const pcy = hurtBox.y + hurtBox.h / 2;
        const playerRadius = 14;

        // Hub check
        if (circleIntersectsAABB(rot.x, rot.y, rot.hubRadius || 10, hurtBox)) {
          events.hazardHit = 'rotator';
          return events;
        }

        // Blade / spoke checks
        const blades = rot.blades || 4;
        for (let i = 0; i < blades; i++) {
          const a = rot.angle + (i * Math.PI * 2) / blades;
          const bx = rot.x + Math.cos(a) * rot.radius;
          const by = rot.y + Math.sin(a) * rot.radius;
          const dSq = distPointToSegmentSq(pcx, pcy, rot.x, rot.y, bx, by);
          const hitR = playerRadius + (rot.bladeWidth || 5);
          if (dSq < hitR * hitR) {
            events.hazardHit = 'rotator';
            return events;
          }
        }
      }
    }

    return events;
  }

  function findPlacementAt(cursorX, cursorY, levelState, ignoreSpringId = null) {
    let bestPlat = null;
    let bestScore = Infinity;

    for (const plat of levelState.platforms) {
      // Check horizontal range with small snap margin
      if (cursorX >= plat.x - 18 && cursorX <= plat.x + plat.w + 18) {
        const verticalDist = Math.abs(cursorY - plat.y);
        if (verticalDist <= 85 && verticalDist < bestScore) {
          bestScore = verticalDist;
          bestPlat = plat;
        }
      }
    }

    if (!bestPlat) {
      return {
        valid: false,
        x: cursorX,
        y: cursorY,
        platformId: null,
        reason: 'Place on a safe green platform surface!'
      };
    }

    if (!bestPlat.allowSprings) {
      return {
        valid: false,
        x: clamp(cursorX, bestPlat.x + SPRING_HALF_W, bestPlat.x + bestPlat.w - SPRING_HALF_W),
        y: bestPlat.y,
        platformId: bestPlat.id,
        reason: 'Springs cannot be placed on this platform!'
      };
    }

    const minX = bestPlat.x + SPRING_HALF_W + 4;
    const maxX = bestPlat.x + bestPlat.w - SPRING_HALF_W - 4;
    if (minX > maxX) {
      return {
        valid: false,
        x: bestPlat.x + bestPlat.w / 2,
        y: bestPlat.y,
        platformId: bestPlat.id,
        reason: 'Platform too narrow for a spring!'
      };
    }

    const clampedX = clamp(cursorX, minX, maxX);
    const y = bestPlat.y;

    // Prevent placing on spikes
    for (const spk of levelState.spikes) {
      if (Math.abs(spk.y - y) < 12) {
        if (clampedX + SPRING_HALF_W + 4 > spk.x && clampedX - SPRING_HALF_W - 4 < spk.x + spk.w) {
          return {
            valid: false,
            x: clampedX,
            y,
            platformId: bestPlat.id,
            reason: 'Cannot place a spring on spikes!'
          };
        }
      }
    }

    // Prevent overlapping checkpoint flag
    if (levelState.checkpoint && Math.abs(levelState.checkpoint.y - y) < 12) {
      if (Math.abs(clampedX - levelState.checkpoint.x) < 28) {
        return {
          valid: false,
          x: clampedX,
          y,
          platformId: bestPlat.id,
          reason: 'Keep clear of the checkpoint flag!'
        };
      }
    }

    // Prevent overlapping finish gate
    if (levelState.finish && Math.abs(levelState.finish.y - y) < 12) {
      if (Math.abs(clampedX - levelState.finish.x) < 36) {
        return {
          valid: false,
          x: clampedX,
          y,
          platformId: bestPlat.id,
          reason: 'Keep clear of the finish gate!'
        };
      }
    }

    // Prevent overlapping another placed spring
    for (const spr of levelState.springs) {
      if (spr.id === ignoreSpringId) continue;
      if (Math.abs(spr.y - y) < 12 && Math.abs(spr.x - clampedX) < 46) {
        return {
          valid: false,
          x: clampedX,
          y,
          platformId: bestPlat.id,
          reason: 'Too close to another spring!'
        };
      }
    }

    return {
      valid: true,
      x: clampedX,
      y,
      localX: clampedX - bestPlat.x,
      platformId: bestPlat.id,
      reason: ''
    };
  }

  function predictTrajectory(springX, springY, strength, dir, levelState) {
    const spec = SPRING_SPECS[strength] || SPRING_SPECS.standard;
    let x = springX;
    let y = springY - 24;
    let vx = (dir >= 0 ? 1 : -1) * spec.vx;
    let vy = spec.vy;

    const points = [{ x, y }];
    const stepDt = 0.04;

    for (let i = 0; i < 42; i++) {
      vy = Math.min(MAX_FALL_SPEED, vy + GRAVITY * stepDt);
      const nextX = x + vx * stepDt;
      const nextY = y + vy * stepDt;

      // Stop nicely when trajectory hits a platform top
      if (vy > 0 && levelState) {
        let hitPlat = false;
        for (const plat of levelState.platforms) {
          if (
            nextX >= plat.x - 10 &&
            nextX <= plat.x + plat.w + 10 &&
            y <= plat.y + 4 &&
            nextY >= plat.y
          ) {
            points.push({ x: nextX, y: plat.y });
            hitPlat = true;
            break;
          }
        }
        if (hitPlat) break;
      }

      x = nextX;
      y = nextY;
      points.push({ x, y });

      if (y > WORLD_HEIGHT || x < 0 || x > WORLD_WIDTH) break;
    }

    return points;
  }

  function getNearestGroundShadowY(player, levelState) {
    const cx = player.x + player.w / 2;
    const bottomY = player.y + player.h;
    let bestY = null;
    for (const plat of levelState.platforms) {
      if (cx >= plat.x - 6 && cx <= plat.x + plat.w + 6 && plat.y >= bottomY - 6) {
        if (bestY === null || plat.y < bestY) {
          bestY = plat.y;
        }
      }
    }
    return bestY;
  }

  SpringBridge.Physics = {
    WORLD_WIDTH,
    WORLD_HEIGHT,
    GRAVITY,
    MOVE_SPEED,
    SPRING_WIDTH,
    SPRING_HALF_W,
    SPRING_SPECS,
    clamp,
    aabbOverlap,
    updateWorldEntities,
    stepPlayerPhysics,
    findPlacementAt,
    predictTrajectory,
    getNearestGroundShadowY
  };
})(window);
