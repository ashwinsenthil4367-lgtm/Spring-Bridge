/* ==========================================================================
   SPRING BRIDGE — Main Game Controller, Canvas Rendering & UI State Machine
   ========================================================================== */

(function (global) {
  const SB = (global.SpringBridge = global.SpringBridge || {});
  const Physics = SB.Physics;
  const Levels = SB.Levels;

  const SAVE_KEY = 'springBridgeSaveV1';
  const FIXED_DT = 1 / 120;

  class SpringBridgeGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');

      this.sound = new SB.SoundEngine();
      this.particles = new SB.ParticleSystem();
      this.bgRenderer = new SB.BackgroundRenderer();
      this.springRenderer = new SB.SpringRenderer();
      this.playerRenderer = new SB.PlayerRenderer();

      this.saveData = this._loadSave();
      this.sound.setEnabled(this.saveData.soundEnabled);

      this.screen = 'menu'; // menu | levels | instructions | playing | paused | complete | gameover | victory
      this.returnScreen = 'menu';

      this.currentLevelIndex = 0;
      this.levelState = null;
      this.player = null;

      this.lives = 3;
      this.hazardsHit = 0;
      this.timeRemaining = 120;
      this.elapsedLevelTime = 0;
      this.worldTime = 0;

      // Score tracking
      this.score = 0;
      this.scoreBreakdown = {
        gaps: 0,
        accuracy: 0,
        stars: 0,
        time: 0,
        hazardFree: 0,
        flawless: 0
      };
      this.accuracyAwardedPlatforms = new Set();

      // Input state
      this.keys = { left: false, right: false };
      this.touchInput = { left: false, right: false };
      this.touchPadMode = 'auto'; // auto | on | off

      // Spring placement / drag state
      this.selectedStrength = 'standard';
      this.pointer = { x: -999, y: -999, inside: false };
      this.hoverPlacement = null;
      this.hoveredSpringId = null;
      this.hoveredRemoveBadge = false;
      this.dragState = null; // { mode: 'place'|'move', springId, placement, moved }

      // Victory fireworks timer
      this.fireworkTimer = 0;
      this.toastTimer = 0;

      this._cacheDOM();
      this._bindEvents();
      this._initResponsiveCanvas();
      this._refreshMenuStats();
      this._updateSoundUI();
      this._updateTouchPadVisibility();

      // Start on menu with Level 1 scenery animating softly behind
      this.levelState = Levels.createLevelState(0);
      this._lastFrameTime = performance.now();
      requestAnimationFrame((ts) => this._loop(ts));
    }

    /* ----------------------------------------------------------------------
       DOM Caching & Event Binding
       ---------------------------------------------------------------------- */
    _cacheDOM() {
      this.dom = {
        hud: document.getElementById('hud'),
        hudLevelText: document.getElementById('hud-level-text'),
        hudLives: document.getElementById('hud-lives'),
        hudProgressFill: document.getElementById('hud-progress-fill'),
        hudProgressPlayer: document.getElementById('hud-progress-player'),
        hudProgressCheckpoint: document.getElementById('hud-progress-checkpoint'),
        hudProgressPct: document.getElementById('hud-progress-pct'),
        hudTimerBox: document.getElementById('hud-timer-box'),
        hudTimer: document.getElementById('hud-timer'),
        hudScore: document.getElementById('hud-score'),
        hudStars: document.getElementById('hud-stars'),
        hudSpringsBox: document.getElementById('hud-springs-box'),
        hudSprings: document.getElementById('hud-springs'),
        hudSoundIcon: document.getElementById('hud-sound-icon'),
        springSelector: document.getElementById('spring-selector'),
        springBtns: Array.from(document.querySelectorAll('.spring-type-btn')),

        toast: document.getElementById('game-toast'),
        touchControls: document.getElementById('touch-controls'),
        touchLeft: document.getElementById('touch-left'),
        touchRight: document.getElementById('touch-right'),
        touchUndo: document.getElementById('touch-undo'),

        screens: {
          menu: document.getElementById('screen-menu'),
          levels: document.getElementById('screen-levels'),
          instructions: document.getElementById('screen-instructions'),
          paused: document.getElementById('screen-pause'),
          complete: document.getElementById('screen-complete'),
          gameover: document.getElementById('screen-gameover'),
          victory: document.getElementById('screen-victory')
        },

        // Menu stats
        menuBestScore: document.getElementById('menu-best-score'),
        menuTotalStars: document.getElementById('menu-total-stars'),
        menuUnlocked: document.getElementById('menu-unlocked'),
        btnMenuSound: document.getElementById('btn-menu-sound'),
        btnToggleTouch: document.getElementById('btn-toggle-touch'),
        btnPauseSound: document.getElementById('btn-pause-sound'),
        pauseLevelName: document.getElementById('pause-level-name'),

        levelsGrid: document.getElementById('levels-grid'),

        // Complete modal
        completeTitle: document.getElementById('complete-title'),
        completeStars: document.getElementById('complete-stars'),
        completeTime: document.getElementById('complete-time'),
        completeRemaining: document.getElementById('complete-remaining'),
        completeRecordBadge: document.getElementById('complete-record-badge'),
        completeBreakdown: document.getElementById('complete-breakdown'),
        completeTotalScore: document.getElementById('complete-total-score'),
        btnNextLevel: document.getElementById('btn-next-level'),

        // Game Over modal
        gameoverReason: document.getElementById('gameover-reason'),
        gameoverLevel: document.getElementById('gameover-level'),
        gameoverScore: document.getElementById('gameover-score'),
        gameoverProgress: document.getElementById('gameover-progress'),

        // Victory modal
        victoryTotalScore: document.getElementById('victory-total-score'),
        victoryTotalStars: document.getElementById('victory-total-stars'),
        victoryFinalTime: document.getElementById('victory-final-time'),
        victoryLevelsList: document.getElementById('victory-levels-list')
      };
    }

    _bindEvents() {
      // Menu buttons
      document.getElementById('btn-start-game').addEventListener('click', () => {
        this.sound.playClick();
        const startIdx = Math.min(this.saveData.unlockedLevel - 1, Levels.LEVELS.length - 1);
        this.startLevel(Math.max(0, startIdx));
      });
      document.getElementById('btn-level-select').addEventListener('click', () => {
        this.sound.playClick();
        this.returnScreen = 'menu';
        this.openLevelSelect();
      });
      document.getElementById('btn-instructions').addEventListener('click', () => {
        this.sound.playClick();
        this.returnScreen = 'menu';
        this.showScreen('instructions');
      });
      this.dom.btnMenuSound.addEventListener('click', () => this.toggleSound());
      this.dom.btnToggleTouch.addEventListener('click', () => {
        this.sound.playClick();
        const order = ['auto', 'on', 'off'];
        this.touchPadMode = order[(order.indexOf(this.touchPadMode) + 1) % order.length];
        const label =
          this.touchPadMode === 'auto' ? 'Auto' : this.touchPadMode === 'on' ? 'ON' : 'OFF';
        this.dom.btnToggleTouch.textContent = `📱 Touch Pad: ${label}`;
        this._updateTouchPadVisibility();
      });

      // Level select & instructions back
      document.getElementById('btn-levels-back').addEventListener('click', () => {
        this.sound.playClick();
        this.showScreen(this.returnScreen || 'menu');
      });
      document.getElementById('btn-instructions-back').addEventListener('click', () => {
        this.sound.playClick();
        this.showScreen(this.returnScreen || 'menu');
      });
      document.getElementById('btn-instructions-play').addEventListener('click', () => {
        this.sound.playClick();
        if (this.returnScreen === 'paused') {
          this.resumeGame();
        } else {
          const startIdx = Math.min(this.saveData.unlockedLevel - 1, Levels.LEVELS.length - 1);
          this.startLevel(Math.max(0, startIdx));
        }
      });

      // HUD buttons
      document.getElementById('btn-hud-sound').addEventListener('click', () => this.toggleSound());
      document.getElementById('btn-hud-restart').addEventListener('click', () => {
        this.sound.playClick();
        this.startLevel(this.currentLevelIndex);
      });
      document.getElementById('btn-hud-pause').addEventListener('click', () => {
        this.sound.playClick();
        if (this.screen === 'playing') this.pauseGame();
        else if (this.screen === 'paused') this.resumeGame();
      });

      // Spring strength selector buttons
      for (const btn of this.dom.springBtns) {
        btn.addEventListener('click', () => {
          if (btn.disabled) return;
          this.sound.playClick();
          this.setSpringStrength(btn.dataset.type);
        });
      }

      // Pause modal buttons
      document.getElementById('btn-resume').addEventListener('click', () => {
        this.sound.playClick();
        this.resumeGame();
      });
      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        this.sound.playClick();
        this.startLevel(this.currentLevelIndex);
      });
      document.getElementById('btn-pause-instructions').addEventListener('click', () => {
        this.sound.playClick();
        this.returnScreen = 'paused';
        this.showScreen('instructions');
      });
      this.dom.btnPauseSound.addEventListener('click', () => this.toggleSound());
      document.getElementById('btn-pause-levels').addEventListener('click', () => {
        this.sound.playClick();
        this.returnScreen = 'paused';
        this.openLevelSelect();
      });
      document.getElementById('btn-pause-menu').addEventListener('click', () => {
        this.sound.playClick();
        this.goToMenu();
      });

      // Complete modal buttons
      this.dom.btnNextLevel.addEventListener('click', () => {
        this.sound.playClick();
        if (this.currentLevelIndex + 1 < Levels.LEVELS.length) {
          this.startLevel(this.currentLevelIndex + 1);
        } else {
          this.showScreen('victory');
        }
      });
      document.getElementById('btn-complete-replay').addEventListener('click', () => {
        this.sound.playClick();
        this.startLevel(this.currentLevelIndex);
      });
      document.getElementById('btn-complete-levels').addEventListener('click', () => {
        this.sound.playClick();
        this.openLevelSelect();
      });

      // Game Over modal buttons
      document.getElementById('btn-retry-level').addEventListener('click', () => {
        this.sound.playClick();
        this.startLevel(this.currentLevelIndex);
      });
      document.getElementById('btn-gameover-levels').addEventListener('click', () => {
        this.sound.playClick();
        this.openLevelSelect();
      });
      document.getElementById('btn-gameover-menu').addEventListener('click', () => {
        this.sound.playClick();
        this.goToMenu();
      });

      // Victory modal buttons
      document.getElementById('btn-victory-replay').addEventListener('click', () => {
        this.sound.playClick();
        this.startLevel(0);
      });
      document.getElementById('btn-victory-levels').addEventListener('click', () => {
        this.sound.playClick();
        this.openLevelSelect();
      });
      document.getElementById('btn-victory-menu').addEventListener('click', () => {
        this.sound.playClick();
        this.goToMenu();
      });

      // Keyboard controls
      global.addEventListener('keydown', (e) => this._onKeyDown(e));
      global.addEventListener('keyup', (e) => this._onKeyUp(e));
      global.addEventListener('blur', () => {
        this.keys.left = false;
        this.keys.right = false;
        this.touchInput.left = false;
        this.touchInput.right = false;
      });

      // Canvas Pointer controls (Mouse Click, Drag, Right-Click & Touch)
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
      global.addEventListener('pointermove', (e) => this._onPointerMove(e));
      global.addEventListener('pointerup', (e) => this._onPointerUp(e));
      this.canvas.addEventListener('pointerleave', () => {
        if (!this.dragState) {
          this.pointer.inside = false;
          this.hoverPlacement = null;
          this.hoveredSpringId = null;
        }
      });

      // Mobile on-screen buttons
      this._bindTouchHold(this.dom.touchLeft, 'left');
      this._bindTouchHold(this.dom.touchRight, 'right');
      this.dom.touchUndo.addEventListener('click', () => {
        if (this.screen !== 'playing' || !this.levelState) return;
        const springs = this.levelState.springs;
        if (springs.length === 0) {
          this.showToast('No placed springs to recall.', 'warn');
          return;
        }
        const removed = springs.pop();
        this.levelState.remainingSprings += 1;
        this.sound.playRemoveSpring();
        this.particles.emitDust(removed.x, removed.y - 6, 8);
        this.showToast('Spring recalled!', 'good');
        this._syncHUD();
      });

      global.addEventListener('resize', () => {
        this._initResponsiveCanvas();
        this._updateTouchPadVisibility();
      });
    }

    _bindTouchHold(btn, dir) {
      const press = (e) => {
        e.preventDefault();
        this.sound.unlock();
        this.touchInput[dir] = true;
        btn.classList.add('pressed');
      };
      const release = (e) => {
        e.preventDefault();
        this.touchInput[dir] = false;
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    }

    _initResponsiveCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Physics.WORLD_WIDTH * dpr;
      this.canvas.height = Physics.WORLD_HEIGHT * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _updateTouchPadVisibility() {
      const isPlaying = this.screen === 'playing';
      const isCoarse =
        window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        window.innerWidth <= 900;
      const show =
        isPlaying &&
        (this.touchPadMode === 'on' || (this.touchPadMode === 'auto' && isCoarse));
      this.dom.touchControls.classList.toggle('hidden', !show);
    }

    /* ----------------------------------------------------------------------
       Keyboard Handling
       ---------------------------------------------------------------------- */
    _onKeyDown(e) {
      const code = e.code;

      if (code === 'ArrowLeft' || code === 'KeyA') {
        if (this.screen === 'playing') e.preventDefault();
        this.keys.left = true;
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        if (this.screen === 'playing') e.preventDefault();
        this.keys.right = true;
      } else if (code === 'Digit1' && this.screen === 'playing') {
        this.setSpringStrength('light');
      } else if (code === 'Digit2' && this.screen === 'playing') {
        this.setSpringStrength('standard');
      } else if (code === 'Digit3' && this.screen === 'playing') {
        this.setSpringStrength('power');
      } else if (code === 'KeyR') {
        if (this.screen === 'playing' || this.screen === 'paused' || this.screen === 'gameover') {
          e.preventDefault();
          this.sound.playClick();
          this.startLevel(this.currentLevelIndex);
        }
      } else if (code === 'Escape') {
        e.preventDefault();
        if (this.screen === 'playing') {
          this.pauseGame();
        } else if (this.screen === 'paused') {
          this.resumeGame();
        } else if (this.screen === 'instructions' || this.screen === 'levels') {
          this.showScreen(this.returnScreen || 'menu');
        }
      } else if (code === 'Space') {
        e.preventDefault();
        this.sound.unlock();
        if (this.screen === 'menu') {
          this.sound.playClick();
          const startIdx = Math.min(this.saveData.unlockedLevel - 1, Levels.LEVELS.length - 1);
          this.startLevel(Math.max(0, startIdx));
        } else if (this.screen === 'gameover') {
          this.sound.playClick();
          this.startLevel(this.currentLevelIndex);
        } else if (this.screen === 'complete') {
          this.sound.playClick();
          if (this.currentLevelIndex + 1 < Levels.LEVELS.length) {
            this.startLevel(this.currentLevelIndex + 1);
          } else {
            this.showScreen('victory');
          }
        } else if (this.screen === 'victory') {
          this.sound.playClick();
          this.startLevel(0);
        }
      }
    }

    _onKeyUp(e) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.keys.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.keys.right = false;
      }
    }

    /* ----------------------------------------------------------------------
       Mouse / Touch Pointer Handling for Spring Placement & Adjustment
       ---------------------------------------------------------------------- */
    _toWorldCoords(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * Physics.WORLD_WIDTH,
        y: ((clientY - rect.top) / rect.height) * Physics.WORLD_HEIGHT
      };
    }

    _findSpringAt(wx, wy) {
      if (!this.levelState) return { spring: null, removeBadge: false };
      for (let i = this.levelState.springs.length - 1; i >= 0; i--) {
        const spr = this.levelState.springs[i];
        const bx = spr.x + spr.w / 2 + 2;
        const by = spr.y - 26;
        if (Math.hypot(wx - bx, wy - by) <= 12) {
          return { spring: spr, removeBadge: true };
        }
        if (
          wx >= spr.x - spr.w / 2 - 8 &&
          wx <= spr.x + spr.w / 2 + 8 &&
          wy >= spr.y - 32 &&
          wy <= spr.y + 8
        ) {
          return { spring: spr, removeBadge: false };
        }
      }
      return { spring: null, removeBadge: false };
    }

    _onPointerDown(e) {
      if (this.screen !== 'playing' || !this.levelState) return;
      this.sound.unlock();

      const pt = this._toWorldCoords(e.clientX, e.clientY);
      this.pointer.x = pt.x;
      this.pointer.y = pt.y;
      this.pointer.inside = true;

      const hit = this._findSpringAt(pt.x, pt.y);

      // Right-click removes placed spring
      if (e.button === 2) {
        if (hit.spring) {
          this._removeSpring(hit.spring);
        }
        return;
      }

      if (e.button !== 0 && e.pointerType === 'mouse') return;

      // Click on × remove badge
      if (hit.spring && hit.removeBadge) {
        this._removeSpring(hit.spring);
        return;
      }

      // Click/drag an already placed spring to adjust its position
      if (hit.spring) {
        this.dragState = {
          mode: 'move',
          springId: hit.spring.id,
          origX: hit.spring.x,
          origY: hit.spring.y,
          origLocalX: hit.spring.localX,
          origPlatformId: hit.spring.platformId,
          placement: Physics.findPlacementAt(pt.x, pt.y, this.levelState, hit.spring.id),
          moved: false
        };
        return;
      }

      // Level 1 one-at-a-time smart relocation if already placed 1 spring on current platform
      const def = this.levelState.def;
      const canRelocateSingle =
        def.oneAtATime &&
        this.levelState.remainingSprings === 0 &&
        this.levelState.springs.length === 1;

      if (this.levelState.remainingSprings <= 0 && !canRelocateSingle) {
        this.sound.playInvalid();
        this.showToast('No springs left! Right-click a placed spring to reclaim it.', 'warn');
        return;
      }

      const placement = Physics.findPlacementAt(
        pt.x,
        pt.y,
        this.levelState,
        canRelocateSingle ? this.levelState.springs[0].id : null
      );

      this.dragState = {
        mode: canRelocateSingle ? 'relocate' : 'place',
        springId: canRelocateSingle ? this.levelState.springs[0].id : null,
        placement,
        moved: false
      };
    }

    _onPointerMove(e) {
      if (this.screen !== 'playing' || !this.levelState) return;
      const rect = this.canvas.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      const pt = this._toWorldCoords(e.clientX, e.clientY);
      this.pointer.x = pt.x;
      this.pointer.y = pt.y;
      this.pointer.inside = inside;

      if (this.dragState) {
        this.dragState.moved = true;
        const ignoreId = this.dragState.springId;
        const placement = Physics.findPlacementAt(pt.x, pt.y, this.levelState, ignoreId);
        this.dragState.placement = placement;

        if (this.dragState.mode === 'move' && placement.valid) {
          const spr = this.levelState.springs.find((s) => s.id === ignoreId);
          if (spr && Math.abs(spr.x - placement.x) > 1.5) {
            spr.x = placement.x;
            spr.y = placement.y;
            spr.localX = placement.localX;
            spr.platformId = placement.platformId;
            this.sound.playAdjustTick();
          }
        } else if (placement.valid) {
          this.sound.playAdjustTick();
        }
        return;
      }

      if (inside) {
        const hit = this._findSpringAt(pt.x, pt.y);
        this.hoveredSpringId = hit.spring ? hit.spring.id : null;
        this.hoveredRemoveBadge = hit.removeBadge;
        this.hoverPlacement = hit.spring
          ? null
          : Physics.findPlacementAt(pt.x, pt.y, this.levelState);
      } else {
        this.hoveredSpringId = null;
        this.hoveredRemoveBadge = false;
        this.hoverPlacement = null;
      }
    }

    _onPointerUp(_e) {
      if (!this.dragState || this.screen !== 'playing' || !this.levelState) {
        this.dragState = null;
        return;
      }

      const drag = this.dragState;
      this.dragState = null;

      if (drag.mode === 'move') {
        if (drag.moved) {
          this.sound.playPlaceSpring();
        }
        return;
      }

      const placement = drag.placement;
      if (!placement || !placement.valid) {
        this.sound.playInvalid();
        if (placement && placement.reason) {
          this.showToast(placement.reason, 'warn');
        }
        return;
      }

      if (drag.mode === 'relocate' && this.levelState.springs.length === 1) {
        const spr = this.levelState.springs[0];
        spr.x = placement.x;
        spr.y = placement.y;
        spr.localX = placement.localX;
        spr.platformId = placement.platformId;
        spr.strength = this.selectedStrength;
        spr.compression = 0.45;
        spr.recoilVel = -8;
        this.sound.playPlaceSpring();
        this.particles.emitDust(spr.x, spr.y, 7);
        this._syncHUD();
        return;
      }

      if (this.levelState.remainingSprings > 0) {
        const newSpring = {
          id: this.levelState.nextSpringId++,
          x: placement.x,
          y: placement.y,
          localX: placement.localX,
          platformId: placement.platformId,
          w: Physics.SPRING_WIDTH,
          h: 22,
          strength: this.selectedStrength,
          compression: 0.5,
          recoilVel: -9,
          cooldown: 0,
          usedCount: 0
        };
        this.levelState.springs.push(newSpring);
        this.levelState.remainingSprings -= 1;
        this.sound.playPlaceSpring();
        this.particles.emitDust(newSpring.x, newSpring.y, 8);
        this._syncHUD();
      }
    }

    _removeSpring(spr) {
      const idx = this.levelState.springs.findIndex((s) => s.id === spr.id);
      if (idx !== -1) {
        this.levelState.springs.splice(idx, 1);
        this.levelState.remainingSprings += 1;
        this.hoveredSpringId = null;
        this.hoveredRemoveBadge = false;
        this.sound.playRemoveSpring();
        this.particles.emitDust(spr.x, spr.y - 6, 8);
        this._syncHUD();
      }
    }

    /* ----------------------------------------------------------------------
       Game Lifecycle & Screen Transitions
       ---------------------------------------------------------------------- */
    showScreen(name) {
      this.screen = name;
      for (const [key, el] of Object.entries(this.dom.screens)) {
        el.classList.toggle('active', key === name);
      }
      const showHud = name === 'playing' || name === 'paused';
      this.dom.hud.classList.toggle('hidden', !showHud);
      this._updateTouchPadVisibility();
      if (name === 'menu') {
        this._refreshMenuStats();
      }
    }

    goToMenu() {
      this.levelState = Levels.createLevelState(0);
      this.player = null;
      this.particles.clear();
      this.showScreen('menu');
    }

    openLevelSelect() {
      if (this.screen !== 'levels') {
        this.returnScreen = this.screen === 'menu' ? 'menu' : this.screen;
      }
      this._renderLevelCards();
      this.showScreen('levels');
    }

    pauseGame() {
      if (this.screen !== 'playing') return;
      this.keys.left = false;
      this.keys.right = false;
      this.touchInput.left = false;
      this.touchInput.right = false;
      this.dom.pauseLevelName.textContent = `Level ${this.levelState.def.id} — ${this.levelState.def.name}`;
      this.showScreen('paused');
    }

    resumeGame() {
      if (this.screen !== 'paused') return;
      this.showScreen('playing');
    }

    toggleSound() {
      const next = !this.sound.isEnabled();
      this.sound.setEnabled(next);
      this.saveData.soundEnabled = next;
      this._save();
      this._updateSoundUI();
      if (next) this.sound.playClick();
    }

    _updateSoundUI() {
      const on = this.sound.isEnabled();
      this.dom.hudSoundIcon.textContent = on ? '🔊' : '🔇';
      this.dom.btnMenuSound.textContent = on ? '🔊 Sound: ON' : '🔇 Sound: OFF';
      this.dom.btnPauseSound.textContent = on ? '🔊 Sound: ON' : '🔇 Sound: OFF';
    }

    setSpringStrength(strength) {
      if (!this.levelState) return;
      if (!this.levelState.def.availableStrengths.includes(strength)) return;
      this.selectedStrength = strength;
      for (const btn of this.dom.springBtns) {
        btn.classList.toggle('active', btn.dataset.type === strength);
      }
    }

    startLevel(levelIndex) {
      this.currentLevelIndex = Math.max(0, Math.min(levelIndex, Levels.LEVELS.length - 1));
      this.levelState = Levels.createLevelState(this.currentLevelIndex);
      const def = this.levelState.def;

      this.player = {
        x: def.spawn.x,
        y: def.spawn.y,
        w: 28,
        h: 38,
        vx: 0,
        vy: 0,
        launchVx: 0,
        facing: 1,
        onGround: false,
        standingPlatformId: null,
        scaleX: 1,
        scaleY: 1,
        walkCycle: 0,
        invulnTimer: 0,
        hurtTimer: 0,
        lastSpringId: null
      };

      this.lives = def.lives;
      this.hazardsHit = 0;
      this.timeRemaining = def.timeLimit;
      this.elapsedLevelTime = 0;
      this.score = 0;
      this.scoreBreakdown = {
        gaps: 0,
        accuracy: 0,
        stars: 0,
        time: 0,
        hazardFree: 0,
        flawless: 0
      };
      this.accuracyAwardedPlatforms = new Set();
      this.selectedStrength = def.defaultStrength;
      this.dragState = null;
      this.hoverPlacement = null;
      this.hoveredSpringId = null;
      this.particles.clear();

      // Configure spring strength buttons for this level
      for (const btn of this.dom.springBtns) {
        const type = btn.dataset.type;
        const allowed = def.availableStrengths.includes(type);
        btn.disabled = !allowed;
        btn.classList.toggle('active', type === this.selectedStrength);
      }

      // Checkpoint marker on HUD progress bar
      if (this.levelState.checkpoint) {
        const cpPct = this._calcProgressPct(this.levelState.checkpoint.x);
        this.dom.hudProgressCheckpoint.style.left = `${cpPct}%`;
        this.dom.hudProgressCheckpoint.classList.remove('hidden');
      } else {
        this.dom.hudProgressCheckpoint.classList.add('hidden');
      }

      this._syncHUD();
      this.showScreen('playing');
      this.toastTimer = 0;
      this.dom.toast.classList.add('hidden');
    }

    showToast(msg, variant = 'good', duration = 2.6) {
      this.dom.toast.textContent = msg;
      this.dom.toast.classList.remove('hidden', 'toast-warn', 'toast-good');
      this.dom.toast.classList.add(variant === 'warn' ? 'toast-warn' : 'toast-good');
      this.toastTimer = duration;
    }

    /* ----------------------------------------------------------------------
       Gameplay Loop & Fixed-Timestep Physics
       ---------------------------------------------------------------------- */
    _loop(timestamp) {
      const rawDt = (timestamp - this._lastFrameTime) / 1000;
      this._lastFrameTime = timestamp;
      const dt = Math.min(rawDt, 0.05);

      this.worldTime += dt;
      this.bgRenderer.update(dt);

      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.dom.toast.classList.add('hidden');
        }
      }

      if (this.screen === 'playing' && this.levelState && this.player) {
        this._updatePlaying(dt);
      } else if (this.screen === 'victory') {
        this._updateVictoryAnimation(dt);
      } else if (this.levelState) {
        // Gentle background animation while in menu/overlays
        Physics.updateWorldEntities(this.levelState, dt, this.worldTime);
        this.particles.update(dt);
      }

      this._render();
      requestAnimationFrame((ts) => this._loop(ts));
    }

    _updatePlaying(dt) {
      // Countdown timer
      this.elapsedLevelTime += dt;
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this._triggerGameOver('Time ran out before reaching the finish!');
        return;
      }

      // Fixed-step physics accumulator
      const steps = Math.max(1, Math.ceil(dt / FIXED_DT));
      const subDt = dt / steps;
      const input = {
        left: this.keys.left || this.touchInput.left,
        right: this.keys.right || this.touchInput.right
      };

      for (let i = 0; i < steps; i++) {
        Physics.updateWorldEntities(this.levelState, subDt, this.elapsedLevelTime);
        const ev = Physics.stepPlayerPhysics(this.player, input, this.levelState, subDt);

        if (ev.landed) {
          this.sound.playLand();
          this.particles.emitDust(this.player.x + this.player.w / 2, this.player.y + this.player.h, 6);
        }

        if (ev.bouncedSpring) {
          const spr = ev.bouncedSpring;
          const spec = Physics.SPRING_SPECS[spr.strength] || Physics.SPRING_SPECS.standard;
          this.sound.playSpringBounce(spr.strength);
          this.particles.emitSpringBurst(spr.x, spr.y - 16, spec.color, 18);
        }

        if (ev.newPlatform) {
          this._handlePlatformLanded(ev.newPlatform);
        }

        for (const star of ev.collectedStars) {
          this.sound.playStar();
          this.scoreBreakdown.stars += 250;
          this.score += 250;
          this.particles.emitStarCollect(star.x, star.y);
          this.particles.addPopup(star.x, star.y - 12, '+250 ★', '#fde047');
        }

        if (ev.reachedCheckpoint) {
          this.sound.playCheckpoint();
          const cp = this.levelState.checkpoint;
          this.particles.emitCheckpoint(cp.x, cp.y);
          this.particles.addPopup(cp.x, cp.y - 54, 'CHECKPOINT!', '#4ade80');
          this.showToast('Checkpoint activated! Respawns saved here.', 'good');
        }

        if (ev.reachedFinish) {
          this._completeLevel();
          return;
        }

        if (ev.hazardHit || ev.fellOut) {
          this._handlePlayerDeath(ev.hazardHit ? 'hazard' : 'fall');
          return;
        }
      }

      this.particles.update(dt);
      this._syncHUD();
    }

    _handlePlatformLanded(plat) {
      // Gap crossing points when visiting a new platform forward
      if (!plat.visited) {
        plat.visited = true;
        this.scoreBreakdown.gaps += 150;
        this.score += 150;
        this.particles.addPopup(
          this.player.x + this.player.w / 2,
          this.player.y - 16,
          '+150 CROSSING!',
          '#38bdf8'
        );
      }

      // Accurate spring placement bonus: landed cleanly inside middle 62% of target platform after a spring jump
      if (this.player.lastSpringId && !this.accuracyAwardedPlatforms.has(plat.id)) {
        const usedSpring = this.levelState.springs.find((s) => s.id === this.player.lastSpringId);
        if (!usedSpring || usedSpring.platformId !== plat.id) {
          const pcx = this.player.x + this.player.w / 2;
          const rel = (pcx - plat.x) / plat.w;
          if (rel >= 0.18 && rel <= 0.82) {
            this.accuracyAwardedPlatforms.add(plat.id);
            this.scoreBreakdown.accuracy += 100;
            this.score += 100;
            this.particles.addPopup(pcx, this.player.y - 34, 'ACCURATE +100!', '#4ade80');
          }
        }
      }

      // Level 1: One spring at a time — recycle previous spring once player safely crosses onto a different platform
      if (this.levelState.def.oneAtATime && !plat.isFinish) {
        for (let i = this.levelState.springs.length - 1; i >= 0; i--) {
          const spr = this.levelState.springs[i];
          if (spr.platformId !== plat.id) {
            this.particles.emitDust(spr.x, spr.y - 6, 10);
            this.levelState.springs.splice(i, 1);
            this.levelState.remainingSprings = 1;
            this.particles.addPopup(
              this.player.x + this.player.w / 2,
              this.player.y - 52,
              '+1 SPRING READY',
              '#86efac'
            );
          }
        }
      }
    }

    _handlePlayerDeath(cause) {
      this.sound.playHurt();
      if (cause === 'hazard') {
        this.hazardsHit += 1;
      }
      this.particles.emitHurt(this.player.x + this.player.w / 2, Math.min(this.player.y + 18, 650));

      this.lives -= 1;
      if (this.lives <= 0) {
        this._syncHUD();
        const reason =
          cause === 'hazard'
            ? 'Touched a dangerous obstacle and ran out of attempts!'
            : 'Fell into a chasm and ran out of attempts!';
        this._triggerGameOver(reason);
        return;
      }

      // Respawn at active Checkpoint or Start spawn
      const cp = this.levelState.checkpoint;
      if (cp && cp.reached) {
        this.player.x = cp.x - this.player.w / 2;
        this.player.y = cp.y - this.player.h - 2;
      } else {
        this.player.x = this.levelState.def.spawn.x;
        this.player.y = this.levelState.def.spawn.y;
      }

      this.player.vx = 0;
      this.player.vy = 0;
      this.player.launchVx = 0;
      this.player.facing = 1;
      this.player.onGround = false;
      this.player.standingPlatformId = null;
      this.player.invulnTimer = 0.45;
      this.player.hurtTimer = 0.45;
      this.player.lastSpringId = null;

      this.showToast(
        `${cause === 'hazard' ? 'Ouch! Hazard hit' : 'Fell into the gap'} — ${this.lives} ${
          this.lives === 1 ? 'life' : 'lives'
        } left`,
        'warn',
        2.5
      );
      this._syncHUD();
    }

    _triggerGameOver(reason) {
      this.sound.playGameOver();
      this.keys.left = false;
      this.keys.right = false;
      this.touchInput.left = false;
      this.touchInput.right = false;

      this.dom.gameoverReason.textContent = reason;
      this.dom.gameoverLevel.textContent = `${this.levelState.def.id} · ${this.levelState.def.name}`;
      this.dom.gameoverScore.textContent = String(this.score);
      this.dom.gameoverProgress.textContent = `${Math.round(this._calcPlayerProgressPct())}%`;
      this.showScreen('gameover');
    }

    _completeLevel() {
      const def = this.levelState.def;
      const finishPlat = this.levelState.platforms.find((p) => p.isFinish);
      if (finishPlat) {
        this._handlePlatformLanded(finishPlat);
      }
      const collectedStars = this.levelState.stars.filter((s) => s.collected).length;

      const timeBonus = Math.ceil(this.timeRemaining) * 15;
      const hazardBonus = this.hazardsHit === 0 ? 200 : 0;
      const flawlessBonus = this.lives === def.lives ? 300 : 0;

      this.scoreBreakdown.time = timeBonus;
      this.scoreBreakdown.hazardFree = hazardBonus;
      this.scoreBreakdown.flawless = flawlessBonus;

      const totalScore =
        this.scoreBreakdown.gaps +
        this.scoreBreakdown.accuracy +
        this.scoreBreakdown.stars +
        timeBonus +
        hazardBonus +
        flawlessBonus;

      this.score = totalScore;

      // Earned stars (1-3)
      const earnedStars =
        collectedStars === 3 ? 3 : collectedStars >= 1 || flawlessBonus > 0 ? 2 : 1;

      // Save best score & unlock next level in localStorage
      const lvlKey = String(def.id);
      const prev = this.saveData.levels[lvlKey] || { bestScore: 0, bestTime: null, stars: 0 };
      const isNewRecord = totalScore > prev.bestScore;

      this.saveData.levels[lvlKey] = {
        bestScore: Math.max(prev.bestScore, totalScore),
        bestTime:
          prev.bestTime === null
            ? this.elapsedLevelTime
            : Math.min(prev.bestTime, this.elapsedLevelTime),
        stars: Math.max(prev.stars, earnedStars)
      };

      if (def.id >= this.saveData.unlockedLevel && def.id < Levels.LEVELS.length) {
        this.saveData.unlockedLevel = def.id + 1;
      }
      this._save();

      this.keys.left = false;
      this.keys.right = false;
      this.touchInput.left = false;
      this.touchInput.right = false;

      if (def.id === Levels.LEVELS.length) {
        // Level 4 Final Victory celebration!
        this.sound.playVictoryFanfare();
        this._populateVictoryScreen();
        this.particles.emitFirework(300, 220);
        this.particles.emitFirework(600, 170);
        this.particles.emitFirework(900, 230);
        this.showScreen('victory');
        return;
      }

      this.sound.playLevelWin();
      this.dom.completeTitle.textContent = `Level ${def.id}: ${def.name} Complete!`;
      this.dom.completeStars.innerHTML = this._renderStarHtml(earnedStars);
      this.dom.completeTime.textContent = this._formatTime(this.elapsedLevelTime);
      this.dom.completeRemaining.textContent = this._formatTime(this.timeRemaining);
      this.dom.completeRecordBadge.classList.toggle('hidden', !isNewRecord);

      const rows = [
        ['Gap Crossings', `+${this.scoreBreakdown.gaps}`],
        ['Accurate Placement', `+${this.scoreBreakdown.accuracy}`],
        [`Stars Collected (${collectedStars}/3)`, `+${this.scoreBreakdown.stars}`],
        [`Speed Bonus (${Math.ceil(this.timeRemaining)}s × 15)`, `+${timeBonus}`],
        ['Hazard-Free Bonus', `+${hazardBonus}`],
        ['No-Death Bonus', `+${flawlessBonus}`]
      ];
      this.dom.completeBreakdown.innerHTML = rows
        .map(
          ([label, val]) =>
            `<div class="breakdown-row"><span>${label}</span><strong>${val}</strong></div>`
        )
        .join('');
      this.dom.completeTotalScore.textContent = totalScore.toLocaleString();
      this.showScreen('complete');
    }

    _populateVictoryScreen() {
      let campaignScore = 0;
      let totalStars = 0;
      const listHtml = Levels.LEVELS.map((lvl) => {
        const rec = this.saveData.levels[String(lvl.id)] || { bestScore: 0, stars: 0 };
        campaignScore += rec.bestScore;
        totalStars += rec.stars;
        return `
          <div class="victory-lvl-row">
            <div>
              <strong>Lvl ${lvl.id}: ${lvl.name}</strong>
              <div style="color:#94a3b8;font-size:11px;">Best: ${rec.bestScore.toLocaleString()} pts</div>
            </div>
            <div class="level-stars">${this._renderStarHtml(rec.stars)}</div>
          </div>
        `;
      }).join('');

      this.dom.victoryTotalScore.textContent = `${campaignScore.toLocaleString()} pts`;
      this.dom.victoryTotalStars.textContent = `${totalStars} / 12 ★`;
      this.dom.victoryFinalTime.textContent = this._formatTime(this.elapsedLevelTime);
      this.dom.victoryLevelsList.innerHTML = listHtml;
    }

    _updateVictoryAnimation(dt) {
      Physics.updateWorldEntities(this.levelState, dt, this.worldTime);
      this.particles.update(dt);

      // Periodic celebratory fireworks and bouncing hero on Finish platform
      this.fireworkTimer -= dt;
      if (this.fireworkTimer <= 0) {
        this.fireworkTimer = 0.55;
        this.particles.emitFirework(
          160 + Math.random() * 880,
          100 + Math.random() * 210
        );
      }

      if (this.player) {
        const fin = this.levelState.finish;
        this.player.x = fin.x - this.player.w / 2;
        this.player.y = fin.y - this.player.h - Math.abs(Math.sin(this.worldTime * 6)) * 22;
        this.player.vx = 0;
        this.player.vy = Math.cos(this.worldTime * 6) * -120;
        this.player.onGround = false;
        this.player.facing = Math.sin(this.worldTime * 2) >= 0 ? 1 : -1;
      }
    }

    /* ----------------------------------------------------------------------
       HUD & Menu Sync
       ---------------------------------------------------------------------- */
    _syncHUD() {
      if (!this.levelState) return;
      const def = this.levelState.def;

      this.dom.hudLevelText.textContent = `${def.id}/4 · ${def.name}`;

      // Hearts
      let heartsHtml = '';
      for (let i = 0; i < def.lives; i++) {
        heartsHtml +=
          i < this.lives
            ? '<span class="heart-alive">❤</span>'
            : '<span class="heart-lost">❤</span>';
      }
      this.dom.hudLives.innerHTML = heartsHtml;

      // Progress bar
      const pct = this._calcPlayerProgressPct();
      this.dom.hudProgressFill.style.width = `${pct.toFixed(1)}%`;
      this.dom.hudProgressPlayer.style.left = `${pct.toFixed(1)}%`;
      this.dom.hudProgressPct.textContent = `${Math.round(pct)}%`;

      // Timer
      this.dom.hudTimer.textContent = this._formatTime(this.timeRemaining);
      this.dom.hudTimerBox.classList.toggle('timer-low', this.timeRemaining <= 15);

      // Score & Stars
      this.dom.hudScore.textContent = String(this.score);
      const starsFound = this.levelState.stars.filter((s) => s.collected).length;
      this.dom.hudStars.textContent = `★ ${starsFound}/${this.levelState.stars.length}`;

      // Remaining Springs
      const rem = this.levelState.remainingSprings;
      this.dom.hudSprings.textContent = def.oneAtATime ? `${rem} (1 max)` : String(rem);
      this.dom.hudSpringsBox.classList.toggle('springs-empty', rem === 0 && !def.oneAtATime);
    }

    _calcProgressPct(xPos = null) {
      if (!this.levelState) return 0;
      const startX = this.levelState.def.spawn.x;
      const endX = this.levelState.finish.x;
      const x = xPos !== null ? xPos : startX;
      return Physics.clamp(((x - startX) / Math.max(1, endX - startX)) * 100, 0, 100);
    }

    _calcPlayerProgressPct() {
      if (!this.player) return 0;
      return this._calcProgressPct(this.player.x + this.player.w / 2);
    }

    _renderLevelCards() {
      this.dom.levelsGrid.innerHTML = Levels.LEVELS.map((lvl, idx) => {
        const unlocked = lvl.id <= this.saveData.unlockedLevel;
        const rec = this.saveData.levels[String(lvl.id)] || {
          bestScore: 0,
          bestTime: null,
          stars: 0
        };
        const timeStr = rec.bestTime !== null ? this._formatTime(rec.bestTime) : '--:--';
        return `
          <div class="level-card ${unlocked ? '' : 'locked'}">
            <div class="level-card-top">
              <div>
                <span class="level-num">LEVEL ${lvl.id} · ${lvl.difficulty.toUpperCase()}</span>
                <h3>${lvl.name}</h3>
              </div>
              <div class="level-stars">${this._renderStarHtml(rec.stars)}</div>
            </div>
            <p class="level-desc">${lvl.subtitle}</p>
            <div class="level-meta">
              <span>Best: <strong>${rec.bestScore.toLocaleString()}</strong> · ${timeStr}</span>
              <button type="button" class="btn btn-sm ${unlocked ? 'btn-primary' : 'btn-ghost'}"
                data-lvl-idx="${idx}" ${unlocked ? '' : 'disabled'}>
                ${unlocked ? '▶ Play' : '🔒 Locked'}
              </button>
            </div>
          </div>
        `;
      }).join('');

      for (const btn of this.dom.levelsGrid.querySelectorAll('button[data-lvl-idx]')) {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.lvlIdx);
          this.sound.playClick();
          this.startLevel(idx);
        });
      }
    }

    _refreshMenuStats() {
      let totalBest = 0;
      let totalStars = 0;
      for (const lvl of Levels.LEVELS) {
        const rec = this.saveData.levels[String(lvl.id)];
        if (rec) {
          totalBest += rec.bestScore || 0;
          totalStars += rec.stars || 0;
        }
      }
      this.dom.menuBestScore.textContent = `${totalBest.toLocaleString()} pts`;
      this.dom.menuTotalStars.textContent = `${totalStars} / 12 ★`;
      this.dom.menuUnlocked.textContent = `${this.saveData.unlockedLevel} / 4 Levels`;
    }

    _renderStarHtml(count) {
      let out = '';
      for (let i = 1; i <= 3; i++) {
        out += i <= count ? '★' : '<span class="star-empty">★</span>';
      }
      return out;
    }

    _formatTime(sec) {
      const s = Math.max(0, Math.ceil(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    _loadSave() {
      const defaults = {
        unlockedLevel: 1,
        soundEnabled: true,
        levels: {}
      };
      try {
        const raw = global.localStorage.getItem(SAVE_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return {
          unlockedLevel: Math.max(1, Math.min(4, Number(parsed.unlockedLevel) || 1)),
          soundEnabled: parsed.soundEnabled !== false,
          levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {}
        };
      } catch (_err) {
        return defaults;
      }
    }

    _save() {
      try {
        global.localStorage.setItem(SAVE_KEY, JSON.stringify(this.saveData));
      } catch (_err) {
        // Ignore storage quota / privacy mode errors
      }
    }

    /* ----------------------------------------------------------------------
       Canvas World Rendering
       ---------------------------------------------------------------------- */
    _render() {
      const ctx = this.ctx;
      const w = Physics.WORLD_WIDTH;
      const h = Physics.WORLD_HEIGHT;
      const theme = this.levelState ? this.levelState.def.theme : 'meadow';
      const animTime = this.screen === 'playing' ? this.elapsedLevelTime : this.worldTime;

      // 1. Background Scenery
      this.bgRenderer.render(ctx, w, h, theme, animTime);

      if (!this.levelState) return;

      // 2. Moving guide rails (for moving platforms & barriers)
      this._drawGuideRails(ctx);

      // 3. Platforms
      for (const plat of this.levelState.platforms) {
        this._drawPlatform(ctx, plat);
      }

      // 4. Tutorial Hints (subtle diegetic bubbles)
      if (this.screen === 'playing' && this.levelState.def.tutorialHints) {
        this._drawTutorialHints(ctx);
      }

      // 5. Spikes, Barriers, Rotating Obstacles
      for (const spk of this.levelState.spikes) {
        this._drawSpikes(ctx, spk);
      }
      for (const bar of this.levelState.barriers) {
        this._drawBarrier(ctx, bar);
      }
      for (const rot of this.levelState.rotators) {
        this._drawRotator(ctx, rot);
      }

      // 6. Checkpoint & Finish Arch
      if (this.levelState.checkpoint) {
        this._drawCheckpoint(ctx, this.levelState.checkpoint, animTime);
      }
      this._drawFinishGate(ctx, this.levelState.finish, animTime);

      // 7. Collectible Stars
      for (const star of this.levelState.stars) {
        if (!star.collected) {
          this._drawStar(ctx, star, animTime);
        }
      }

      // 8. Trajectory Preview & Ghost Spring (while placing or dragging)
      if (this.screen === 'playing') {
        this._drawPlacementPreview(ctx);
      }

      // 9. Placed Springs
      for (const spr of this.levelState.springs) {
        const isHovered = this.screen === 'playing' && this.hoveredSpringId === spr.id;
        this.springRenderer.drawSpring(ctx, spr, isHovered);
      }

      // 10. Player Character
      if (this.player) {
        const shadowY = Physics.getNearestGroundShadowY(this.player, this.levelState);
        this.playerRenderer.render(ctx, this.player, animTime, shadowY);
      }

      // 11. Particles & Floating Popups
      this.particles.render(ctx);
    }

    _drawGuideRails(ctx) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2.5;

      for (const plat of this.levelState.platforms) {
        if (!plat.moving) continue;
        const m = plat.moving;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.beginPath();
        ctx.moveTo(m.x1 + plat.w / 2, m.y1 + plat.h / 2);
        ctx.lineTo(m.x2 + plat.w / 2, m.y2 + plat.h / 2);
        ctx.stroke();
      }

      for (const bar of this.levelState.barriers) {
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.32)';
        ctx.beginPath();
        ctx.moveTo(bar.x1 + bar.w / 2, bar.y1 + bar.h / 2);
        ctx.lineTo(bar.x2 + bar.w / 2, bar.y2 + bar.h / 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawPlatform(ctx, plat) {
      ctx.save();

      // Drop shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.3)';
      this._roundRect(ctx, plat.x + 4, plat.y + 6, plat.w, plat.h, 10);
      ctx.fill();

      // Body palette by style
      let bodyTop = '#475569';
      let bodyBot = '#1e293b';
      let trimTop = '#4ade80';
      let trimBot = '#16a34a';

      if (plat.style === 'meadow') {
        bodyTop = '#92400e';
        bodyBot = '#451a03';
        trimTop = '#4ade80';
        trimBot = '#15803d';
      } else if (plat.style === 'canyon') {
        bodyTop = '#9a3412';
        bodyBot = '#431407';
        trimTop = '#4ade80';
        trimBot = '#15803d';
      } else if (plat.style === 'twilight') {
        bodyTop = '#4c1d95';
        bodyBot = '#1e1b4b';
        trimTop = '#34d399';
        trimBot = '#059669';
      } else if (plat.style === 'aurora') {
        bodyTop = '#1e293b';
        bodyBot = '#090d16';
        trimTop = '#22d3ee';
        trimBot = '#0284c7';
      } else if (plat.style === 'moving') {
        bodyTop = '#0369a1';
        bodyBot = '#0c4a6e';
        trimTop = '#34d399';
        trimBot = '#059669';
      } else if (plat.style === 'finish') {
        bodyTop = '#334155';
        bodyBot = '#0f172a';
        trimTop = '#c084fc';
        trimBot = '#7e22ce';
      }

      const bodyGrad = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.h);
      bodyGrad.addColorStop(0, bodyTop);
      bodyGrad.addColorStop(1, bodyBot);

      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      this._roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 9);
      ctx.fill();
      ctx.stroke();

      // Top rim (distinguishes springable vs locked/finish surfaces!)
      const rimH = Math.min(12, plat.h * 0.48);
      const rimGrad = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + rimH);
      rimGrad.addColorStop(0, trimTop);
      rimGrad.addColorStop(1, trimBot);
      ctx.fillStyle = rimGrad;
      this._roundRect(ctx, plat.x, plat.y, plat.w, rimH, 7);
      ctx.fill();
      ctx.stroke();

      // Subtle spring-placement guide ticks on springable platforms when player is placing
      if (plat.allowSprings && this.screen === 'playing') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        for (let tx = plat.x + 24; tx <= plat.x + plat.w - 24; tx += 28) {
          ctx.fillRect(tx - 3, plat.y + 3, 6, 2);
        }
      }

      // Moving platform thruster glow
      if (plat.moving) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.beginPath();
        ctx.ellipse(plat.x + 22, plat.y + plat.h + 4, 10, 4, 0, 0, Math.PI * 2);
        ctx.ellipse(plat.x + plat.w - 22, plat.y + plat.h + 4, 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawSpikes(ctx, spk) {
      ctx.save();
      const teeth = Math.max(2, Math.round(spk.w / 11));
      const toothW = spk.w / teeth;

      // Danger base bar
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(spk.x, spk.y - 4, spk.w, 5);

      for (let i = 0; i < teeth; i++) {
        const tx = spk.x + i * toothW;
        const grad = ctx.createLinearGradient(tx, spk.y - spk.h, tx + toothW, spk.y);
        grad.addColorStop(0, '#fecaca');
        grad.addColorStop(0.4, '#ef4444');
        grad.addColorStop(1, '#7f1d1d');

        ctx.fillStyle = grad;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(tx, spk.y);
        ctx.lineTo(tx + toothW * 0.5, spk.y - spk.h);
        ctx.lineTo(tx + toothW, spk.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawBarrier(ctx, bar) {
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
      this._roundRect(ctx, bar.x + 4, bar.y + 4, bar.w, bar.h, 6);
      ctx.fill();

      const grad = ctx.createLinearGradient(bar.x, bar.y, bar.x + bar.w, bar.y + bar.h);
      grad.addColorStop(0, '#ef4444');
      grad.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      this._roundRect(ctx, bar.x, bar.y, bar.w, bar.h, 6);
      ctx.fill();
      ctx.stroke();

      // Hazard warning stripes
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#fbbf24';
      for (let sy = bar.y - 20; sy < bar.y + bar.h + 20; sy += 18) {
        ctx.beginPath();
        ctx.moveTo(bar.x, sy);
        ctx.lineTo(bar.x + bar.w, sy + 12);
        ctx.lineTo(bar.x + bar.w, sy + 20);
        ctx.lineTo(bar.x, sy + 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Glowing red core dot
      ctx.fillStyle = '#fecaca';
      ctx.beginPath();
      ctx.arc(bar.x + bar.w / 2, bar.y + bar.h / 2, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawRotator(ctx, rot) {
      ctx.save();
      ctx.translate(rot.x, rot.y);
      ctx.rotate(rot.angle);

      const blades = rot.blades || 4;
      for (let i = 0; i < blades; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / blades);
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(rot.radius, -2);
        ctx.lineTo(rot.radius + 4, 0);
        ctx.lineTo(rot.radius, 5);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Red danger edge
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(rot.radius * 0.45, -2.5, rot.radius * 0.45, 5);
        ctx.restore();
      }

      // Center hub
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, rot.hubRadius || 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawCheckpoint(ctx, cp, time) {
      ctx.save();
      const x = cp.x;
      const y = cp.y;

      // Pole
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.fillRect(x - 3, y - 58, 6, 58);
      ctx.strokeRect(x - 3, y - 58, 6, 58);

      // Wave flag
      const wave = Math.sin(time * 6) * 3;
      ctx.fillStyle = cp.reached ? '#22c55e' : '#64748b';
      ctx.beginPath();
      ctx.moveTo(x + 3, y - 56);
      ctx.quadraticCurveTo(x + 18, y - 58 + wave, x + 32, y - 47);
      ctx.quadraticCurveTo(x + 18, y - 37 + wave, x + 3, y - 38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top orb
      ctx.fillStyle = cp.reached ? '#fbbf24' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(x, y - 61, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    _drawFinishGate(ctx, fin, time) {
      ctx.save();
      const x = fin.x;
      const y = fin.y;

      // Glowing portal aura
      const glow = ctx.createRadialGradient(x, y - 34, 6, x, y - 34, 42);
      glow.addColorStop(0, 'rgba(74, 222, 128, 0.72)');
      glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 34, 42 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
      ctx.fill();

      // Stone arch pillars
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      this._roundRect(ctx, x - 24, y - 64, 10, 64, 4);
      ctx.fill();
      ctx.stroke();
      this._roundRect(ctx, x + 14, y - 64, 10, 64, 4);
      ctx.fill();
      ctx.stroke();

      // Arch top banner
      ctx.fillStyle = '#22c55e';
      this._roundRect(ctx, x - 28, y - 76, 56, 16, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#052e16';
      ctx.font = '900 10px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FINISH', x, y - 64.5);

      // Checkered flag waving on top
      const wave = Math.sin(time * 5.5) * 2.5;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, y - 98, 2.5, 22);
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 1.5, y - 97);
      ctx.lineTo(x + 22, y - 94 + wave);
      ctx.lineTo(x + 22, y - 82 + wave);
      ctx.lineTo(x + 1.5, y - 84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 3, y - 95, 6, 5);
      ctx.fillRect(x + 12, y - 90 + wave * 0.5, 6, 5);

      ctx.restore();
    }

    _drawStar(ctx, star, time) {
      ctx.save();
      const bobY = star.y + Math.sin(time * 3.4 + star.x * 0.03) * 4;

      // Glow
      const glow = ctx.createRadialGradient(star.x, bobY, 3, star.x, bobY, 22);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.75)');
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(star.x, bobY, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(star.x, bobY);
      ctx.rotate(Math.sin(time * 2.2 + star.x) * 0.14);

      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const aOuter = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const aInner = aOuter + Math.PI / 5;
        const ox = Math.cos(aOuter) * 14;
        const oy = Math.sin(aOuter) * 14;
        const ix = Math.cos(aInner) * 6;
        const iy = Math.sin(aInner) * 6;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(-3, -3, 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawPlacementPreview(ctx) {
      let activePlacement = null;
      let strength = this.selectedStrength;
      let isDragging = false;

      if (this.dragState) {
        activePlacement = this.dragState.placement;
        isDragging = true;
        if (this.dragState.mode === 'move') {
          const spr = this.levelState.springs.find((s) => s.id === this.dragState.springId);
          if (spr) strength = spr.strength;
        }
      } else if (this.pointer.inside && this.hoverPlacement) {
        const hasSpringToPlace =
          this.levelState.remainingSprings > 0 ||
          (this.levelState.def.oneAtATime && this.levelState.springs.length === 1);
        if (hasSpringToPlace) {
          activePlacement = this.hoverPlacement;
        }
      } else if (this.hoveredSpringId) {
        // Show trajectory preview for hovered placed spring!
        const spr = this.levelState.springs.find((s) => s.id === this.hoveredSpringId);
        if (spr) {
          const dir = this._inferLaunchDir(spr.x);
          const pts = Physics.predictTrajectory(spr.x, spr.y, spr.strength, dir, this.levelState);
          this.springRenderer.drawTrajectoryPreview(ctx, pts, spr.strength);
        }
        return;
      }

      if (!activePlacement) return;

      if (activePlacement.valid) {
        const dir = this._inferLaunchDir(activePlacement.x);
        const pts = Physics.predictTrajectory(
          activePlacement.x,
          activePlacement.y,
          strength,
          dir,
          this.levelState
        );
        this.springRenderer.drawTrajectoryPreview(ctx, pts, strength);
      }

      if (!this.dragState || this.dragState.mode !== 'move') {
        this.springRenderer.drawGhost(
          ctx,
          activePlacement.x,
          activePlacement.y,
          strength,
          activePlacement.valid,
          isDragging
        );
      }
    }

    _inferLaunchDir(springX) {
      if (this.player) {
        const pcx = this.player.x + this.player.w / 2;
        if (Math.abs(springX - pcx) > 12) {
          return springX >= pcx ? 1 : -1;
        }
        return this.player.facing >= 0 ? 1 : -1;
      }
      return 1;
    }

    _drawTutorialHints(ctx) {
      for (const hint of this.levelState.def.tutorialHints) {
        ctx.save();
        ctx.font = '800 12.5px "Trebuchet MS", "Segoe UI", sans-serif';
        const metrics = ctx.measureText(hint.text);
        const padX = 14;
        const boxW = metrics.width + padX * 2;
        const boxH = 28;
        const bx = Math.max(12, Math.min(Physics.WORLD_WIDTH - boxW - 12, hint.x - boxW / 2));
        const by = hint.y;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 2;
        this._roundRect(ctx, bx, by, boxW, boxH, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hint.text, bx + boxW / 2, by + boxH / 2 + 0.5);
        ctx.restore();
      }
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

  global.addEventListener('DOMContentLoaded', () => {
    global.__springBridgeGame = new SpringBridgeGame();
  });
})(window);
