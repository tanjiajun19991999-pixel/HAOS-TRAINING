// ─────────────────────────────────────────────────────────────────────────────
//  HAOS TRAINING — Physique 2027
//  Physique first, cardio maintained. Four sessions: Mon, Tue, Wed, Fri.
//  Thursday and weekends off.
//  Block 1: 3 weeks up, 1 week easy, then the baseline session again.
//  Structure follows HAOS PRO (5/3/1 waves, tempo runs, AMRAP, 3+1 weeks) with
//  kettlebells in place of the sled, sandbag and bike.
//
//  Loaded last. Pins itself to the top and marks the older programs as archived.
//  Program ids are never changed, so old ticks (keyed by id) stay intact.
//
//  Extra exercise fields used here (read by app.js):
//    dynamic(scores) → extra notes worked out from the saved baseline scores
//    log: [{ id, name, fields:[{ k, label, hint, text }] }] → boxes to fill in
//    openBaseline: true → shows a button to the Baseline & Retest screen
//    min: minutes for the block, with its rests and set-up. Day totals add these up.
//
//  Sessions stay at 60 min or less. Full rest is kept for heavy bench and squats,
//  and the rest is paired. Pelvic tilt work is one nightly block, kept apart from
//  the sessions. See tiltPlan below.
// ─────────────────────────────────────────────────────────────────────────────
(function () {
  const s  = (title, notes = [], extra = {}) => ({ type: 'strength',     title, notes, ...extra });
  const r  = (title, notes = [], extra = {}) => ({ type: 'run',          title, notes, ...extra });
  const c  = (title, notes = [], extra = {}) => ({ type: 'conditioning', title, notes, ...extra });
  const m  = (title, notes = [], extra = {}) => ({ type: 'mobility',     title, notes, ...extra });
  const re = () => ({ type: 'rest', title: 'Rest & Recovery', notes: [] });

  // ── Loads from the baseline scores ────────────────────────────────────────
  const num     = v => { const n = parseFloat(v); return isFinite(n) && n > 0 ? n : null; };
  const round25 = kg => Math.round(kg / 2.5) * 2.5;
  const added   = kg => kg > 0 ? '+' + kg + 'kg' : 'bodyweight';
  // Weight to add on pull-ups for 5, 3 and 1 reps. With a max-rep score and a
  // body weight saved, estimate the top single (Epley) and take the same 80,
  // 87.5 and 95% as the bench. Otherwise start at +5, +10 and +15kg.
  function pullWave(scores) {
    const reps = num(scores.pull), bw = num(scores.weight);
    if (!reps || !bw) return { kg: [5, 10, 15], scored: false };
    const top = bw * (1 + reps / 30);
    return { kg: [0.8, 0.875, 0.95].map(p => Math.max(0, round25(top * p - bw))), scored: true };
  }
  // 15-min AMRAP: under 6 rounds drops a bell, 7.5 or more goes up one.
  const bellStep = rounds => { const n = num(rounds); return n === null ? 0 : n < 6 ? -1 : n >= 7.5 ? 1 : 0; };
  const bell     = (list, scores) => list[1 + bellStep(scores.rounds)] + 'kg';
  const PRESS = [16, 20, 24], ROW = [20, 24, 28], SWING = [20, 24, 28], UPRIGHT = [12, 16, 20], CARRY = [20, 24, 28];

  // ── Logging boxes ─────────────────────────────────────────────────────────
  const sets = (id, name, n, kgHint) => ({ id, name, fields: [
    ...(kgHint === false ? [] : [{ k: 'kg', label: 'kg', hint: kgHint || '' }]),
    ...Array.from({ length: n }, (_, i) => ({ k: 's' + (i + 1), label: 'Set ' + (i + 1), hint: 'reps' })),
  ] });
  const wave = (id, name, backoff) => ({ id, name, fields: [
    { k: 'kg5', label: '5 reps', hint: 'kg' }, { k: 'kg3', label: '3 reps', hint: 'kg' }, { k: 'kg1', label: '1 rep', hint: 'kg' },
    { k: 'kgb', label: backoff, hint: 'kg' }, { k: 'b1', label: 'Back-off 1', hint: 'reps' }, { k: 'b2', label: 'Back-off 2', hint: 'reps' },
  ] });
  const amrap = id => ({ id, name: 'AMRAP', fields: [
    { k: 'rounds', label: 'Rounds', hint: 'e.g. 6.5' }, { k: 'bell', label: 'Swing bell', hint: 'kg' },
  ] });

  // ── Week settings ─────────────────────────────────────────────────────────
  const W = {
    1: { effort: 'Stop each set with 2 reps left.',      add: 0,   tempo: '3 × 6 min', pace: '4:10/km' },
    2: { effort: 'Stop each set with 1 to 2 reps left.', add: 2.5, tempo: '4 × 6 min', pace: '4:10/km' },
    3: { effort: 'Peak week. Stop each set with 1 rep left.', add: 5, tempo: '4 × 6 min', pace: '4:05/km' },
    4: { effort: 'Easy week. Use 60 to 70% of your Week 3 weight.', add: 0, tempo: '2 × 6 min', pace: '4:10/km' },
  };
  // Day label with the total of its blocks
  const session = (name, exercises) =>
    ({ label: name + ' (' + exercises.reduce((t, ex) => t + ex.min, 0) + ' min)', exercises });
  const UP  = 'When every set reaches the top of the rep range, add 2.5kg next week.';
  const DB  = 'Dumbbells stop at 22kg, so slow the lowering once 22kg gets easy.';

  // ── MONDAY — Heavy Upper ──────────────────────────────────────────────────
  function monday(w) {
    const dl = w === 4;
    const main = dl
      ? s('Superset — Bench Press + Pull-ups: 3 × 5 each', ['Rest 2 min.', W[w].effort], {
          dynamic: b => ['Bench about ' + round25((num(b.bench) || 100) * 0.6) + 'kg. Pull-ups at bodyweight.'],
          log: [sets('mon_bench', 'Bench press', 3), sets('mon_pull', 'Pull-ups (kg added)', 3)],
        })
      : s('Superset — Bench Press + Weighted Pull-ups: 5/3/1, then 2 × 8 lighter', [
          'Go straight from bench to pull-ups, then rest 2 min. For the two lighter sets, rest 90 sec.',
          'Use a spotter, or set the safety stops if you bench on the Smith machine.',
          ...(w > 1 ? ['Go up only if every rep last week was clean. Otherwise repeat last week.'] : []),
        ], {
          dynamic: b => {
            const top = num(b.bench) || 100, pull = pullWave(b), a = W[w].add;
            return [
              'Bench: ' + [0.8, 0.875, 0.95].map((p, i) => (round25(top * p) + a) + 'kg × ' + [5, 3, 1][i]).join(', ') +
                ', then ' + (round25(top * 0.72) + a) + 'kg 2 × 8.',
              'Pull-ups: ' + pull.kg.map((kg, i) => added(kg + a) + ' × ' + [5, 3, 1][i]).join(', ') +
                ', then bodyweight 2 × 8.',
              'No belt or vest? Hold a dumbbell between your feet, or do 6, 5 and 3 slow bodyweight reps, lowering for 3 to 5 sec.',
              num(b.bench) ? 'Bench worked out from your baseline score.' : 'Based on a 100kg bench. Enter your baseline scores to update this.',
              pull.scored ? 'Pull-up weights estimated from your max reps and body weight.' : 'Enter your max pull-ups and body weight to update the pull-up weights.',
            ];
          },
          log: [wave('mon_bench', 'Bench press', 'Back-off'), wave('mon_pull', 'Pull-ups (kg added)', 'Back-off')],
        });
    const n = dl ? 2 : 3, d = dl ? 2 : 4;
    return session('Monday — Heavy Upper', [
      m('Warm Up (2 Rounds)', ['5 overhead press, light', '12 light rows', 'Then build up to your first bench weight.'], { min: 8 }),
      { ...main, min: dl ? 10 : 16 },
      s('Superset — Low-incline Smith Press + Cable Row: ' + n + ' × 8-10 each', ['Rest 60 sec.', W[w].effort, ...(dl ? [] : [UP])], {
        min: dl ? 7 : 10,
        log: [sets('mon_incline', 'Low-incline Smith press', n), sets('mon_row', 'Cable row', n)],
      }),
      s('Superset — Cable Side Raise ' + d + ' × 12-15 + Straight-arm Pulldown ' + n + ' × 12-15', ['Rest 45 sec.', W[w].effort, ...(dl ? [] : ['Finish with the last set of side raises on its own.'])], {
        min: dl ? 5 : 11,
        log: [sets('mon_side', 'Side raise', d), sets('mon_straight', 'Straight-arm pulldown', n)],
      }),
    ]);
  }

  // ── TUESDAY — Fast Run, then Legs ─────────────────────────────────────────
  function tuesday(w) {
    const k = W[w], dl = w === 4, n = dl ? 2 : 3;
    const LEG = 'When every set reaches the top of the rep range, add 5kg next week.';
    const find = w === 1 ? ['Week 1 finds your weight. Your legs will be tired from the run, so build up slowly.'] : [];
    return session('Tuesday — Fast Run + Legs', [
      r('8 Min Warm Up Run', ['Build pace slowly and run the last 30 sec fast.'], { min: 8 }),
      r(k.tempo + ' at ' + k.pace, ['90 sec easy jog between efforts.', dl ? 'Easy week. Stop while it still feels controlled.' : 'If you cannot hold the pace after 2 efforts, jog the rest easy.'], {
        min: { 1: 22, 2: 30, 3: 30, 4: 14 }[w],
        log: [{ id: 'tue_tempo', name: 'Tempo efforts', fields: [{ k: 'done', label: 'Efforts', hint: 'done' }, { k: 'pace', label: 'Avg pace', hint: 'min:sec', text: true }] }],
      }),
      ...(w === 1 ? [r('4 × 45 Sec at 3:45/km', ['60 sec rest between reps.', 'Fast and relaxed, about mile pace.'], {
        min: 7,
        log: [{ id: 'tue_fast', name: 'Fast reps', fields: [{ k: 'done', label: 'Reps', hint: 'done' }, { k: 'pace', label: 'Avg pace', hint: 'min:sec', text: true }] }],
      })] : []),
      s('Smith Machine Squat: ' + n + ' × 6-8', ['One light warm-up set first. Rest 2 min.', W[w].effort, ...find, ...(dl ? [] : [LEG])], {
        min: dl ? 8 : 11, log: [sets('tue_squat', 'Smith squat', n)],
      }),
      s('Superset — Smith Romanian Deadlift ' + n + ' × 8-10 + Calf Raise ' + n + ' × 12-15', ['Rest 60 sec.', W[w].effort, ...(dl ? [] : [LEG])], {
        min: dl ? 7 : 10, log: [sets('tue_rdl', 'Romanian deadlift', n), sets('tue_calf', 'Calf raise', n)],
      }),
    ]);
  }

  // ── WEDNESDAY — Kettlebells ───────────────────────────────────────────────
  function wednesday(w) {
    const dl = w === 4, n = dl ? 3 : 5, k = dl ? 2 : 4;
    return session('Wednesday — Kettlebells', [
      m('Warm Up', ['10 halos each way, light', '10 light cleans per arm'], { min: 5 }),
      s('Clean & Press: ' + n + ' × 5-8 per arm', ['Rest 60 sec.', W[w].effort, ...(dl ? [] : ['When every set reaches 8 per arm, go up a bell.'])], {
        min: dl ? 6 : 10,
        dynamic: b => [(dl ? 'One bell lighter than ' : 'Start with ') + bell(PRESS, b) + '.'],
        log: [sets('wed_press', 'Clean & press (reps per arm)', n)],
      }),
      s('Superset — One-arm Row ' + k + ' × 8-10 per arm + Deficit Push-ups ' + k + ' × 12-20', ['Rest 45 sec.', W[w].effort, 'Hands on dumbbells for the push-ups.'], {
        min: dl ? 6 : 11,
        dynamic: b => ['Row ' + (dl ? 'one bell lighter than ' : 'with ') + bell(ROW, b) + '.'],
        log: [sets('wed_row', 'One-arm row (reps per arm)', k), sets('wed_pushup', 'Deficit push-ups', k, false)],
      }),
      c((dl ? 6 : 10) + ' Min AMRAP', ['Pull the upright rows to mid-chest, and stop lower if your shoulders pinch.', 'Put the bell down if your back starts rounding.'], {
        min: dl ? 8 : 12,
        dynamic: b => ['10 swings, ' + bell(SWING, b), '8 upright rows, ' + bell(UPRIGHT, b), '20m one-arm carry each side, ' + bell(CARRY, b)],
        log: [amrap('wed_amrap')],
      }),
      s('Superset — Dumbbell Side Raise ' + (dl ? 2 : 3) + ' × 12-15 + Ab Wheel ' + (dl ? 2 : 3) + ' × 8-12', ['Rest 30 sec.', W[w].effort], {
        min: dl ? 5 : 7,
        log: [sets('wed_side', 'Side raise', dl ? 2 : 3), sets('wed_abs', 'Ab wheel', dl ? 2 : 3, false)],
      }),
    ]);
  }

  // ── FRIDAY — Higher-rep Upper + Easy Run (Week 4: retest) ─────────────────
  function friday(w) {
    if (w === 4) return session('Friday 29 January — Retest', [
      ...sessionExercises(),
      m('Measurements', ['Body weight, waist, shoulders and upper arms.', 'Measure at the same time of day as your baseline.'], { min: 2, openBaseline: true }),
    ]);
    const x = w === 3 ? 5 : 4;
    return session('Friday — Higher-rep Upper + Easy Run', [
      m('Warm Up', ['Light band or cable pull-aparts, then one easy set of the first two lifts.'], { min: 5 }),
      s('Superset — Incline Dumbbell Press + Lat Pulldown: 4 × 10-12 each', ['Lower the dumbbells for 3 sec. Rest 45 sec.', W[w].effort, DB], {
        min: 12, log: [sets('fri_incline', 'Incline dumbbell press', 4), sets('fri_pulldown', 'Lat pulldown', 4)],
      }),
      s('Superset — Side Raise ' + x + ' × 12-15 + Incline Dumbbell Curl ' + x + ' × 10-12', ['Rest 45 sec.', W[w].effort], {
        min: w === 3 ? 11 : 9, log: [sets('fri_side', 'Side raise', x), sets('fri_curl', 'Incline dumbbell curl', x)],
      }),
      s('Superset — Rear-delt Cable Fly 3 × 15 + Overhead Triceps Extension 3 × 10-12', ['Rest 45 sec.', W[w].effort], {
        min: 7, log: [sets('fri_rear', 'Rear-delt fly', 3), sets('fri_tri', 'Overhead triceps extension', 3)],
      }),
      r('25 Min Easy Run at 5:20 to 5:40/km', ['Conversational pace.'], {
        min: 25,
        log: [{ id: 'fri_run', name: 'Easy run', fields: [{ k: 'km', label: 'Distance', hint: 'km' }, { k: 'time', label: 'Time', hint: 'min:sec', text: true }] }],
      }),
    ]);
  }

  // ── Baseline session (1 January) — repeated on 29 January ─────────────────
  function sessionExercises() {
    return [
      m('Warm Up', ['Run 5 min, with the last 30 sec fast.', 'Bench: empty bar × 10, 50kg × 5, 70kg × 3.'], { min: 8 }),
      s('Bench Press 5/3/1 + Bodyweight Pull-ups, then a max set of each', [
        'Go straight from bench to pull-ups, then rest 2 min. Use a spotter.',
        'Bench 80kg × 5, then 6 pull-ups, 3 sec down',
        'Bench 87.5kg × 3, then 5 pull-ups, 5 sec down',
        'Bench 95 to 100kg × 1, then 3 pull-ups, 2 sec hold at the top and 5 sec down',
        'At the retest, take the bench single as heavy as you can with clean form.',
        'Bench 70kg for max clean reps, then bodyweight pull-ups for max clean reps',
      ], { min: 14 }),
      s('Dumbbell Overhead Press 8-10 + Side Raise 12-15 (3 Rounds)', ['Press around 20kg each, raises around 8 to 10kg each.', 'Rest 45 sec.'], { min: 7 }),
      c('15 Min AMRAP', ['20 swings, 24kg', '10 alternating snatches, 20kg (5 each arm)', '20m one-arm carry each side, 24kg', 'Put the bell down if your back starts rounding.'], { min: 16 }),
      r('1 Mile, straight after', ['Aim for 6:50 to 7:10. Hold back for the first 400m.'], { min: 8, openBaseline: true }),
      r('Cool Down', ['Easy jog or walk.'], { min: 5 }),
    ];
  }

  // ── Nightly pelvic tilt block ─────────────────────────────────────────────
  // Same four drills every night, about 6 min, ticked once. Read from Week 1 of
  // the Anterior Pelvic Tilt Fix program, so that program stays the single source.
  const apt = ((window.WORKOUT_DATA || {}).programs || []).find(p => p.id === 'apt_daily');
  const drill = (day, i, notes) => {
    const ex = apt.weeks[0].days[day].exercises[i];
    return { title: ex.title.replace(/^\d+\.\s*/, ''), notes: ex.notes.slice(0, notes) };
  };
  const tiltPlan = () => ({
    min: 6,
    drills: [drill(0, 0, 2), drill(1, 0, 1), drill(1, 1, 2), drill(1, 2, 3)],   // couch stretch, pelvic tilt, dead bug, glute bridge
  });

  const week = w => [
    monday(w), tuesday(w), wednesday(w),
    { label: 'Thursday — Rest', exercises: [re()] },
    friday(w),
    { label: 'Saturday — Rest', exercises: [re()] },
    { label: 'Sunday — Rest',   exercises: [re()] },
  ];

  const BLOCK = 'Block 1 — January';
  const program = {
    id: 'physique_2027',
    name: 'Physique 2027',
    subtitle: 'Mon, Tue, Wed, Fri · Cardio maintained',
    color: '#E07B00',
    emoji: '💪',
    daysPerWeek: 4,
    pattern: '3+1',
    tilt: apt ? tiltPlan() : null,
    baseline: {
      dates: ['1 Jan', '29 Jan'],
      keys: ['before', 'after'],
      intro: 'Your 1 January scores set the weights in the plan. Repeat the same session on Friday 29 January and compare.',
      groups: [
        { title: 'Session scores', rows: [
          { k: 'bench',  label: 'Top bench single', unit: 'kg' },
          { k: 'benchReps', label: 'Bench 70kg, max reps', unit: 'reps' },
          { k: 'pull',   label: 'Bodyweight pull-ups, max reps', unit: 'reps' },
          { k: 'rounds', label: '15-min AMRAP', unit: 'rounds' },
          { k: 'mile',   label: '1 mile', unit: 'min:sec', text: true },
        ] },
        { title: 'Measurements', rows: [
          { k: 'weight',    label: 'Body weight', unit: 'kg' },
          { k: 'waist',     label: 'Waist', unit: 'cm' },
          { k: 'shoulders', label: 'Shoulders', unit: 'cm' },
          { k: 'arms',      label: 'Upper arm', unit: 'cm' },
        ] },
      ],
      session: sessionExercises(),
    },
    weeks: [
      { weekNum: 1, blockLabel: BLOCK, label: '4 to 10 January', note: 'Find your weights. Stop each set with 2 reps left. Minutes include rests and set-up.', days: week(1) },
      { weekNum: 2, blockLabel: BLOCK, label: '11 to 17 January', note: 'Add weight where you earned it. The tempo run goes to 4 × 6 min.', days: week(2) },
      { weekNum: 3, blockLabel: BLOCK, label: '18 to 24 January — Peak', note: 'Heaviest week, 1 rep left. One more set of side raises and curls on Friday, and a faster tempo run.', days: week(3) },
      { weekNum: 4, blockLabel: BLOCK, label: '25 to 31 January — Recovery + Retest', note: 'Half the sets at 60 to 70%. Retest on Friday 29 January.', days: week(4) },
    ],
  };

  if (window.WORKOUT_DATA && Array.isArray(window.WORKOUT_DATA.programs)) {
    const keep = ['apt_daily'];   // the short daily mobility routine stays on the main list
    const rest = window.WORKOUT_DATA.programs.filter(p => p.id !== program.id);
    rest.forEach(p => { if (!keep.includes(p.id)) p.archived = true; });
    window.WORKOUT_DATA.programs = [program, ...rest];
  }
})();
