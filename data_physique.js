// ─────────────────────────────────────────────────────────────────────────────
//  HAOS TRAINING — Physique 2027
//  Physique first, cardio maintained. Four sessions: Mon, Tue, Thu, Sun.
//  Wednesday, Friday and Saturday off.
//  Block 1: 3 weeks up, 1 week easy, then the baseline session again.
//  Structure follows HAOS PRO (5/3/1 waves, tempo runs, AMRAP, 3+1 weeks).
//  Kettlebells are the main tool, 20kg at most, and every move works with one
//  bell. Bench, pull-ups, squat and side raises stay alongside. Legs are on
//  Thursday, away from Monday's fast run.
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

  // ── Logging boxes ─────────────────────────────────────────────────────────
  const sets = (id, name, n, kgHint) => ({ id, name, fields: [
    ...(kgHint === false ? [] : [{ k: 'kg', label: 'kg', hint: kgHint || '' }]),
    ...Array.from({ length: n }, (_, i) => ({ k: 's' + (i + 1), label: 'Set ' + (i + 1), hint: 'reps' })),
  ] });
  const wave = (id, name, backoff) => ({ id, name, fields: [
    { k: 'kg5', label: '5 reps', hint: 'kg' }, { k: 'kg3', label: '3 reps', hint: 'kg' }, { k: 'kg1', label: '1 rep', hint: 'kg' },
    { k: 'kgb', label: backoff, hint: 'kg' }, { k: 'b1', label: 'Back-off 1', hint: 'reps' }, { k: 'b2', label: 'Back-off 2', hint: 'reps' },
  ] });

  // ── Week settings ─────────────────────────────────────────────────────────
  const W = {
    1: { effort: 'Stop each set with 2 reps left.',      add: 0,   tempo: '3 × 6 min', pace: '4:10/km' },
    2: { effort: 'Stop each set with 1 to 2 reps left.', add: 2.5, tempo: '4 × 6 min', pace: '4:10/km' },
    3: { effort: 'Peak week. Stop each set with 1 rep left.', add: 5, tempo: '4 × 6 min', pace: '4:05/km' },
    4: { effort: 'Easy week. Use 60 to 70% of your Week 3 weight.', add: 0, tempo: '2 × 6 min', pace: '4:10/km' },
  };
  // Bells stop at 20kg, so they get harder through reps, then slower lowering.
  const KB = {
    1: '20kg bell. Stop each set with 2 reps left, and use 16kg if you miss the lowest rep.',
    2: '20kg bell. Add 1 or 2 reps to every set, and keep going past the range if you reach the top.',
    3: '20kg bell. Same reps as Week 2, but lower for 3 sec and pause for 1 sec. Stop with 1 rep left.',
    4: 'Easy week. 20kg bell, normal speed, and stop with 4 reps left.',
  };

  // Day label with the total of its blocks
  const session = (name, exercises) =>
    ({ label: name + ' (' + exercises.reduce((t, ex) => t + ex.min, 0) + ' min)', exercises });

  // ── MONDAY — Fast Run, then Shoulders and Arms ────────────────────────────
  function monday(w) {
    const k = W[w], dl = w === 4, d = dl ? 2 : 5, n = dl ? 2 : 4;
    return session('Monday — Fast Run + Shoulders and Arms', [
      r('8 Min Warm Up Run', ['Build pace slowly and run the last 30 sec fast.'], { min: 8 }),
      r(k.tempo + ' at ' + k.pace, ['90 sec easy jog between efforts.', dl ? 'Easy week. Stop while it still feels controlled.' : 'If you cannot hold the pace after 2 efforts, jog the rest easy.'], {
        min: { 1: 22, 2: 30, 3: 30, 4: 14 }[w],
        log: [{ id: 'tue_tempo', name: 'Tempo efforts', fields: [{ k: 'done', label: 'Efforts', hint: 'done' }, { k: 'pace', label: 'Avg pace', hint: 'min:sec', text: true }] }],
      }),
      ...(w === 1 ? [r('4 × 45 Sec at 3:45/km', ['60 sec rest between reps.', 'Fast and relaxed, about mile pace.'], {
        min: 7,
        log: [{ id: 'tue_fast', name: 'Fast reps', fields: [{ k: 'done', label: 'Reps', hint: 'done' }, { k: 'pace', label: 'Avg pace', hint: 'min:sec', text: true }] }],
      })] : []),
      s('Superset — Side Raise ' + d + ' × 12-15 + Kettlebell Curl ' + n + ' × 8-12', [
        dl ? 'Easy week. Stop each set with 4 reps left.' : W[w].effort, 'Side raises with a cable or dumbbells. Curl one 20kg bell with both hands.', 'Rest 30 sec.',
        ...(dl ? [] : ['Finish with the last set of side raises on its own.']),
      ], {
        min: dl ? 5 : 11,
        log: [sets('mon_side', 'Side raise', d), sets('mon_kbcurl', 'Kettlebell curl', n)],
      }),
    ]);
  }

  // ── TUESDAY — Kettlebells, then Easy Run ──────────────────────────────────
  function tuesday(w) {
    const dl = w === 4, n = dl ? 3 : 5, k = dl ? 2 : 4, mins = dl ? 5 : 8;
    const reps = { 1: 10, 2: 12, 3: 14, 4: 10 }[w];
    return session('Tuesday — Kettlebells + Easy Run', [
      m('Warm Up', ['10 halos each way, light', '10 light cleans per arm', '5 light snatches per arm'], { min: 5 }),
      s('Kettlebell Clean & Press: ' + n + ' × 5-8 per arm', [
        KB[w], 'Rest 60 sec.', 'Have two bells? Clean and press both together.',
      ], {
        min: dl ? 6 : 10,
        log: [sets('wed_press', 'Clean & press (reps per arm)', n)],
      }),
      s('Superset — Kettlebell Row ' + k + ' × 10-15 per arm + Push-ups ' + k + ' × 12-20', [
        KB[w], 'Push-ups with your feet on a bench. Slow the lowering to 3 sec once you reach 20.', 'Rest 45 sec.',
      ], {
        min: { 1: 12, 2: 12, 3: 14, 4: 6 }[w],
        log: [sets('wed_row', 'Kettlebell row (reps per arm)', k), sets('wed_pushup', 'Push-ups', k, false)],
      }),
      c('Kettlebell Snatch: ' + reps + ' every minute for ' + mins + ' min', [
        '20kg bell, ' + reps / 2 + ' per arm. Rest for what is left of each minute.',
        'Switch to swings if your grip or your back starts to go.',
      ], {
        min: mins + 1,
        log: [{ id: 'wed_snatch', name: 'Snatches', fields: [{ k: 'done', label: 'Minutes', hint: 'done' }, { k: 'bell', label: 'Bell', hint: 'kg' }] }],
      }),
      r('20 Min Easy Run at 5:20 to 5:40/km', ['Conversational pace.'], {
        min: 20,
        log: [{ id: 'fri_run', name: 'Easy run', fields: [{ k: 'km', label: 'Distance', hint: 'km' }, { k: 'time', label: 'Time', hint: 'min:sec', text: true }] }],
      }),
    ]);
  }

  // ── THURSDAY — Legs, Pull-ups and Push-ups ────────────────────────────────
  function thursday(w) {
    const dl = w === 4, n = dl ? 2 : 4, k = dl ? 2 : 3;
    const swing = {
      1: ['15 every minute', 'Two-handed.'],
      2: ['20 every minute', 'Two-handed.'],
      3: ['20 every minute', 'One-handed this week, 10 per arm.'],
    }[w];
    return session('Thursday — ' + (dl ? 'Easy ' : '') + 'Legs + Pull-ups', [
      m('Warm Up (2 Rounds)', ['10 goblet squats, light', '10 swings, light', '5 slow pull-ups'], { min: 6 }),
      s('Smith Machine Squat: ' + n + ' × 5-8', [
        'Two warm-up sets first. Rest 2 min.', W[w].effort,
        ...(w === 1 ? ['Week 1 finds your weight, so build up slowly.'] : []),
        ...(dl ? [] : ['When every set reaches 8, add 5kg next week.']),
      ], { min: dl ? 8 : 13, log: [sets('tue_squat', 'Smith squat', n)] }),
      s('Superset — Single-leg Kettlebell Romanian Deadlift ' + n + ' × 8-12 per leg + Pull-ups ' + n + ' × 6-10', [
        KB[w], 'Touch a wall for balance if you need it.', 'Lower every pull-up for 3 sec. Add weight once 10 is easy.', 'Rest 45 sec.', 'Have two bells? Hold one in each hand.',
      ], {
        min: { 1: 12, 2: 12, 3: 13, 4: 6 }[w],
        log: [sets('thu_sldl', 'Single-leg deadlift (reps per leg)', n), sets('thu_pull', 'Pull-ups (kg added)', n)],
      }),
      s('Superset — Kettlebell Split Squat ' + k + ' × 8-12 per leg + Push-ups ' + k + ' × 12-20', [
        KB[w], 'Back foot on a bench for the split squats, feet on the bench for the push-ups.', 'Rest 45 sec.', 'Have two bells? Hold one in each hand.',
      ], {
        min: { 1: 10, 2: 10, 3: 11, 4: 7 }[w],
        log: [sets('thu_split', 'Split squat (reps per leg)', k), sets('thu_pushup', 'Push-ups', k, false)],
      }),
      ...(dl ? [] : [c('Kettlebell Swings: ' + swing[0] + ' for 8 min', ['20kg bell. ' + swing[1], 'Rest for what is left of each minute. Put the bell down if your back starts rounding.'], {
        min: 9,
        log: [{ id: 'thu_swing', name: 'Swings', fields: [{ k: 'done', label: 'Minutes', hint: 'done' }, { k: 'bell', label: 'Bell', hint: 'kg' }] }],
      }),
      s('Superset — Single-leg Calf Raise 3 × 12-15 per leg + Dumbbell Side Raise 3 × 12-15', ['Hold the 20kg bell for the calf raises.', W[w].effort, 'Rest 30 sec.'], {
        min: 7,
        log: [sets('thu_calf', 'Calf raise (reps per leg)', 3), sets('thu_side', 'Side raise', 3)],
      })]),
    ]);
  }

  // ── SUNDAY — Heavy Upper, then Kettlebells (Week 4: retest) ───────────────
  function sunday(w) {
    if (w === 4) return session('Sunday 31 January — Retest', [
      ...sessionExercises(),
      m('Measurements', ['Body weight, waist, shoulders and upper arms.', 'Measure at the same time of day as your baseline.'], { min: 2, openBaseline: true }),
    ]);
    const slow = w === 3 ? 2 : 0;   // extra minutes for the slower lowering
    return session('Sunday — Heavy Upper + Kettlebells', [
      m('Warm Up (2 Rounds)', ['5 kettlebell presses per arm, light', '10 kettlebell rows per arm, light', 'Then build up to your first bench weight.'], { min: 8 }),
      s('Superset — Bench Press + Weighted Pull-ups: 5/3/1, then 2 × 8 lighter', [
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
          min: 16,
          log: [wave('mon_bench', 'Bench press', 'Back-off'), wave('mon_pull', 'Pull-ups (kg added)', 'Back-off')],
        }),
      s('Superset — Kettlebell Row 4 × 10-15 per arm + Half-kneeling Kettlebell Press 4 × 6-10 per arm', [
        KB[w], 'Squeeze for 1 sec at the top of each row.', 'Rest 45 sec.', 'Have two bells? Row and press both together, standing.',
      ], {
        min: 13 + slow,
        log: [sets('mon_kbrow', 'Kettlebell row (reps per arm)', 4), sets('mon_kbpress', 'Half-kneeling press (reps per arm)', 4)],
      }),
      s('Superset — One-arm Kettlebell Floor Press 3 × 10-15 per arm + Ab Wheel 3 × 8-12', [
        KB[w], 'Rest 45 sec.', 'Have two bells? Press both together.',
      ], {
        min: 9 + slow,
        log: [sets('tue_floor', 'Floor press (reps per arm)', 3), sets('wed_abs', 'Ab wheel', 3, false)],
      }),
      s('Overhead Kettlebell Triceps Extension: 3 × 8-12', [W[w].effort, 'Hold one bell with both hands, up to 20kg.', 'Rest 45 sec.'], {
        min: 5,
        log: [sets('tue_tri', 'Triceps extension', 3)],
      }),
    ]);
  }

  // ── Baseline session (1 January) — repeated on 31 January ─────────────────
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
      c('15 Min AMRAP', ['25 swings, 20kg', '10 alternating snatches, 20kg (5 each arm)', '20m one-arm carry each side, 20kg or a 22kg dumbbell', 'Use the same carry weight on both dates.', 'Put the bell down if your back starts rounding.'], { min: 16 }),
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
    monday(w), tuesday(w),
    { label: 'Wednesday — Rest', exercises: [re()] },
    thursday(w),
    { label: 'Friday — Rest',    exercises: [re()] },
    { label: 'Saturday — Rest',  exercises: [re()] },
    sunday(w),
  ];

  const BLOCK = 'Block 1 — January';
  const program = {
    id: 'physique_2027',
    name: 'Physique 2027',
    subtitle: 'Mon, Tue, Thu, Sun · Kettlebells to 20kg',
    color: '#E07B00',
    emoji: '💪',
    daysPerWeek: 4,
    pattern: '3+1',
    tilt: apt ? tiltPlan() : null,
    baseline: {
      dates: ['1 Jan', '31 Jan'],
      keys: ['before', 'after'],
      intro: 'Your 1 January scores set the bench and pull-up weights in the plan. Repeat the same session on Sunday 31 January and compare.',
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
      { weekNum: 1, blockLabel: BLOCK, label: '4 to 10 January', note: 'Find your weights. Stop each set with 2 reps left. Minutes include rests and set-up. Kettlebells stay at 20kg.', days: week(1) },
      { weekNum: 2, blockLabel: BLOCK, label: '11 to 17 January', note: 'Add weight to bench, pull-ups and squat, and reps to the kettlebells. The tempo run goes to 4 × 6 min.', days: week(2) },
      { weekNum: 3, blockLabel: BLOCK, label: '18 to 24 January — Peak', note: 'Heaviest week, 1 rep left. Kettlebells get slower lowering and pauses, and the tempo run is faster.', days: week(3) },
      { weekNum: 4, blockLabel: BLOCK, label: '25 to 31 January — Recovery + Retest', note: 'Half the sets. Retest on Sunday 31 January.', days: week(4) },
    ],
  };

  if (window.WORKOUT_DATA && Array.isArray(window.WORKOUT_DATA.programs)) {
    const keep = ['apt_daily'];   // the short daily mobility routine stays on the main list
    const rest = window.WORKOUT_DATA.programs.filter(p => p.id !== program.id);
    rest.forEach(p => { if (!keep.includes(p.id)) p.archived = true; });
    window.WORKOUT_DATA.programs = [program, ...rest];
  }
})();
