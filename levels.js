/* ==========================================================================
   SPRING BRIDGE — Calibrated Level Definitions (Levels 1 - 4)
   ========================================================================== */

(function (global) {
  const SpringBridge = (global.SpringBridge = global.SpringBridge || {});

  const LEVELS = [
    {
      id: 1,
      name: "Beginner's Bridge",
      subtitle: 'Learn movement, spring placement & bounce distance',
      theme: 'meadow',
      difficulty: 'Easy',
      timeLimit: 120,
      lives: 3,
      oneAtATime: true,
      initialSprings: 1,
      availableStrengths: ['standard'],
      defaultStrength: 'standard',
      spawn: { x: 72, y: 467 },
      finish: { x: 1112, y: 415 },
      checkpoint: null,
      tutorialHints: [
        { x: 265, y: 120, text: 'Move with A / D · Click or Drag on green ground to place 1 spring!' },
        { x: 760, y: 170, text: 'Walk onto your spring to launch across & collect stars!' }
      ],
      platforms: [
        { id: 'l1_p1', x: 35, y: 505, w: 215, h: 175, allowSprings: true, style: 'meadow' },
        { id: 'l1_p2', x: 385, y: 475, w: 205, h: 205, allowSprings: true, style: 'meadow' },
        { id: 'l1_p3', x: 725, y: 445, w: 175, h: 235, allowSprings: true, style: 'meadow' },
        { id: 'l1_p4', x: 1035, y: 415, w: 135, h: 265, allowSprings: false, isFinish: true, style: 'finish' }
      ],
      spikes: [],
      barriers: [],
      rotators: [],
      stars: [
        { id: 'l1_s1', x: 325, y: 345 },
        { id: 'l1_s2', x: 660, y: 315 },
        { id: 'l1_s3', x: 968, y: 290 }
      ]
    },
    {
      id: 2,
      name: 'Hazardous Crossing',
      subtitle: 'Dodge spikes, time moving barriers & manage limited springs',
      theme: 'canyon',
      difficulty: 'Medium',
      timeLimit: 75,
      lives: 3,
      oneAtATime: false,
      initialSprings: 5,
      availableStrengths: ['standard'],
      defaultStrength: 'standard',
      spawn: { x: 64, y: 462 },
      finish: { x: 1128, y: 450 },
      checkpoint: null,
      tutorialHints: [
        { x: 250, y: 112, text: 'Avoid red spikes! Place springs safely behind hazards.' },
        { x: 830, y: 112, text: 'Wait for moving barriers to rise before bouncing!' }
      ],
      platforms: [
        { id: 'l2_p1', x: 30, y: 500, w: 230, h: 180, allowSprings: true, style: 'canyon' },
        { id: 'l2_p2', x: 375, y: 480, w: 230, h: 200, allowSprings: true, style: 'canyon' },
        { id: 'l2_p3', x: 740, y: 480, w: 190, h: 200, allowSprings: true, style: 'canyon' },
        { id: 'l2_p4', x: 1045, y: 450, w: 125, h: 230, allowSprings: false, isFinish: true, style: 'finish' }
      ],
      spikes: [
        { x: 218, y: 500, w: 40, h: 16 },
        { x: 568, y: 480, w: 35, h: 16 },
        { x: 1046, y: 450, w: 30, h: 16 }
      ],
      barriers: [
        { id: 'l2_b1', x1: 655, y1: 155, x2: 655, y2: 315, w: 26, h: 90, speed: 0.28, phase: 0 },
        { id: 'l2_b2', x1: 978, y1: 155, x2: 978, y2: 300, w: 26, h: 85, speed: 0.30, phase: 0.5 }
      ],
      rotators: [],
      stars: [
        { id: 'l2_s1', x: 315, y: 345 },
        { id: 'l2_s2', x: 668, y: 325 },
        { id: 'l2_s3', x: 990, y: 325 }
      ]
    },
    {
      id: 3,
      name: 'Double Spring Challenge',
      subtitle: 'Combine spring strengths, ride moving decks & reach the checkpoint',
      theme: 'twilight',
      difficulty: 'Hard',
      timeLimit: 95,
      lives: 3,
      oneAtATime: false,
      initialSprings: 6,
      availableStrengths: ['light', 'standard', 'power'],
      defaultStrength: 'power',
      spawn: { x: 56, y: 502 },
      finish: { x: 1134, y: 380 },
      checkpoint: { x: 822, y: 495 },
      tutorialHints: [
        { x: 350, y: 115, text: 'Switch strengths (1/2/3)! Power clears blades; Light hops cleanly.' }
      ],
      platforms: [
        { id: 'l3_p1', x: 25, y: 540, w: 185, h: 140, allowSprings: true, style: 'twilight' },
        { id: 'l3_p2', x: 425, y: 465, w: 110, h: 26, allowSprings: true, style: 'twilight' },
        {
          id: 'l3_p3',
          x: 575,
          y: 455,
          w: 110,
          h: 24,
          allowSprings: true,
          style: 'moving',
          moving: { x1: 575, y1: 455, x2: 620, y2: 455, speed: 0.30, phase: 0 }
        },
        { id: 'l3_p4', x: 795, y: 495, w: 155, h: 185, allowSprings: true, style: 'twilight' },
        { id: 'l3_p5', x: 1055, y: 380, w: 130, h: 300, allowSprings: false, isFinish: true, style: 'finish' }
      ],
      spikes: [],
      barriers: [],
      rotators: [
        { id: 'l3_r1', x: 315, y: 440, radius: 32, blades: 4, angularSpeed: 2.3, hubRadius: 10, bladeWidth: 5 },
        { id: 'l3_r2', x: 1000, y: 382, radius: 28, blades: 4, angularSpeed: -2.6, hubRadius: 10, bladeWidth: 5 }
      ],
      stars: [
        { id: 'l3_s1', x: 315, y: 305 },
        { id: 'l3_s2', x: 660, y: 350 },
        { id: 'l3_s3', x: 1000, y: 260 }
      ]
    },
    {
      id: 4,
      name: 'Ultimate Spring Bridge',
      subtitle: 'Conquer elevators, spinning blades, spikes & the final chasm',
      theme: 'aurora',
      difficulty: 'Master',
      timeLimit: 105,
      lives: 3,
      oneAtATime: false,
      initialSprings: 6,
      availableStrengths: ['light', 'standard', 'power'],
      defaultStrength: 'standard',
      spawn: { x: 54, y: 502 },
      finish: { x: 1142, y: 315 },
      checkpoint: { x: 575, y: 475 },
      tutorialHints: [
        { x: 520, y: 110, text: 'Ride elevators, hit Checkpoint & time the final Power jump!' }
      ],
      platforms: [
        { id: 'l4_p1', x: 25, y: 540, w: 165, h: 140, allowSprings: true, style: 'aurora' },
        {
          id: 'l4_p2',
          x: 345,
          y: 445,
          w: 105,
          h: 24,
          allowSprings: true,
          style: 'moving',
          moving: { x1: 345, y1: 445, x2: 345, y2: 525, speed: 0.36, phase: 0 }
        },
        { id: 'l4_p3', x: 545, y: 475, w: 165, h: 205, allowSprings: true, style: 'aurora' },
        { id: 'l4_p4', x: 805, y: 435, w: 100, h: 26, allowSprings: true, style: 'aurora' },
        { id: 'l4_p5', x: 1075, y: 315, w: 105, h: 365, allowSprings: false, isFinish: true, style: 'finish' }
      ],
      spikes: [
        { x: 162, y: 540, w: 26, h: 16 },
        { x: 682, y: 475, w: 26, h: 16 },
        { x: 1075, y: 315, w: 23, h: 16 }
      ],
      barriers: [
        { id: 'l4_b1', x1: 270, y1: 185, x2: 270, y2: 335, w: 24, h: 88, speed: 0.32, phase: 0 },
        { id: 'l4_b2', x1: 995, y1: 45, x2: 995, y2: 165, w: 24, h: 86, speed: 0.34, phase: 0.25 }
      ],
      rotators: [
        { id: 'l4_r1', x: 500, y: 455, radius: 24, blades: 4, angularSpeed: 2.7, hubRadius: 9, bladeWidth: 5 },
        { id: 'l4_r2', x: 758, y: 410, radius: 24, blades: 4, angularSpeed: -2.8, hubRadius: 9, bladeWidth: 5 }
      ],
      stars: [
        { id: 'l4_s1', x: 270, y: 365 },
        { id: 'l4_s2', x: 758, y: 305 },
        { id: 'l4_s3', x: 995, y: 195 }
      ]
    }
  ];

  function createLevelState(levelIndex) {
    const def = LEVELS[levelIndex] || LEVELS[0];
    const platforms = def.platforms.map((p) => ({
      ...p,
      moving: p.moving ? { ...p.moving } : null,
      dx: 0,
      dy: 0,
      visited: p.id === def.platforms[0].id
    }));

    const platformsById = {};
    for (const p of platforms) {
      platformsById[p.id] = p;
    }

    return {
      def,
      platforms,
      platformsById,
      spikes: def.spikes.map((s) => ({ ...s })),
      barriers: def.barriers.map((b) => ({
        ...b,
        x: b.x1,
        y: b.y1
      })),
      rotators: def.rotators.map((r) => ({
        ...r,
        angle: 0
      })),
      stars: def.stars.map((s) => ({
        ...s,
        collected: false
      })),
      checkpoint: def.checkpoint ? { ...def.checkpoint, reached: false } : null,
      finish: { ...def.finish },
      springs: [],
      remainingSprings: def.initialSprings,
      nextSpringId: 1
    };
  }

  SpringBridge.Levels = {
    LEVELS,
    createLevelState
  };
})(window);
