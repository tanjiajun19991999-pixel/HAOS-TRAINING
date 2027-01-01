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
//
//  The pelvic tilt block is not part of a day's exercise list, so adding it does
//  not shift any ticks. See tiltPlan below.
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
          'Go straight from bench to pull-ups, then rest 2 min.',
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
    return { label: 'Monday — Heavy Upper (' + (dl ? 50 : 65) + ' min)', exercises: [
      m('Warm Up (2 Rounds)', ['5 overhead press, light', '12 light rows', 'Then build up to your first bench weight.']),
      main,
      s('Superset — Low-incline Smith Press + Cable Row: ' + n + ' × 8-10 each', ['Rest 90 sec.', W[w].effort, ...(dl ? [] : [UP])], {
        log: [sets('mon_incline', 'Low-incline Smith press', n), sets('mon_row', 'Cable row', n)],
      }),
      s('Superset — Cable Side Raise ' + d + ' × 12-15 + Rope Pushdown ' + n + ' × 10-12', ['Rest 60 sec.', W[w].effort, ...(dl ? [] : ['Finish with the last set of side raises on its own.'])], {
        log: [sets('mon_side', 'Side raise', d), sets('mon_push', 'Rope pushdown', n)],
      }),
      s('Hanging Leg Raise: ' + n + ' × 10-12', ['Rest 45 sec.'], { log: [sets('mon_abs', 'Hanging leg raise', n, false)] }),
    ] };
  }

  // ── TUESDAY — Fast Run, then Legs ─────────────────────────────────────────
  function tuesday(w) {
    const k = W[w], dl = w === 4, n = dl ? 2 : 3;
    const LEG = 'When every set reaches the top of the rep range, add 5kg next week.';
    const find = w === 1 ? ['Week 1 finds your weight. Your legs will be tired from the run, so build up slowly.'] : [];
    return { label: 'Tuesday — Fast Run + Legs (' + (dl ? 55 : 70) + ' min)', exercises: [
      r('10 Min Warm Up Run', ['Build pace slowly and run the last 30 sec fast.']),
      r(k.tempo + ' at ' + k.pace, ['90 sec easy jog between efforts.', dl ? 'Easy week. Stop while it still feels controlled.' : 'If you cannot hold the pace after 2 efforts, jog the rest easy.'], {
        log: [{ id: 'tue_tempo', name: 'Tempo efforts', fields: [{ k: 'done', label: 'Efforts', hint: 'done' }, { k: 'pace', label: 'Avg pace', hint: 'min:sec', text: true }] }],
      }),
      ...(w === 1 ? [r('4 × 45 Sec at 3:45/km', ['60 sec rest between reps.', 'Fast and relaxed, about mile pace.'], {
        log: [{ id: 'tue_fast', name: 'Fast reps', fields: [{ k: 'done', label: 'Reps', hint: 'done' }, { k: 'pace', label: 'Avg pace', hint: 'min:sec', text: true }] }],
      })] : []),
      s('Smith Machine Squat: ' + n + ' × 6-8', ['One light warm-up set first. Rest 2 min.', W[w].effort, ...find, ...(dl ? [] : [LEG])], { log: [sets('tue_squat', 'Smith squat', n)] }),
      s('Smith Machine Romanian Deadlift: ' + n + ' × 8-10', ['Rest 2 min.', W[w].effort, ...(dl ? [] : [LEG])], { log: [sets('tue_rdl', 'Romanian deadlift', n)] }),
      s('Calf Raise: ' + n + ' × 12-15', ['Rest 45 sec.', W[w].effort], { log: [sets('tue_calf', 'Calf raise', n)] }),
    ] };
  }

  // ── WEDNESDAY — Kettlebells ───────────────────────────────────────────────
  function wednesday(w) {
    const dl = w === 4, n = dl ? 3 : 5, k = dl ? 2 : 4;
    return { label: 'Wednesday — Kettlebells (' + (dl ? 40 : 55) + ' min)', exercises: [
      m('Warm Up (5 min)', ['10 halos each way, light', '10 light cleans per arm']),
      s('Clean & Press: ' + n + ' × 5-8 per arm', ['Rest 90 sec.', W[w].effort, ...(dl ? [] : ['When every set reaches 8 per arm, go up a bell.'])], {
        dynamic: b => [(dl ? 'One bell lighter than ' : 'Start with ') + bell(PRESS, b) + '.'],
        log: [sets('wed_press', 'Clean & press (reps per arm)', n)],
      }),
      s('Superset — One-arm Row ' + k + ' × 8-10 per arm + Deficit Push-ups ' + k + ' × 12-20', ['Rest 60 sec.', W[w].effort, 'Hands on dumbbells for the push-ups.'], {
        dynamic: b => ['Row ' + (dl ? 'one bell lighter than ' : 'with ') + bell(ROW, b) + '.'],
        log: [sets('wed_row', 'One-arm row (reps per arm)', k), sets('wed_pushup', 'Deficit push-ups', k, false)],
      }),
      c((dl ? 6 : 10) + ' Min AMRAP', ['Pull the upright rows to mid-chest, and stop lower if your shoulders pinch.', 'Put the bell down if your back starts rounding.'], {
        dynamic: b => ['10 swings, ' + bell(SWING, b), '8 upright rows, ' + bell(UPRIGHT, b), '20m one-arm carry each side, ' + bell(CARRY, b)],
        log: [amrap('wed_amrap')],
      }),
      s('Superset — Dumbbell Side Raise ' + (dl ? 2 : 3) + ' × 12-15 + Ab Wheel ' + (dl ? 2 : 3) + ' × 8-12', ['Rest 45 sec.', W[w].effort], {
        log: [sets('wed_side', 'Side raise', dl ? 2 : 3), sets('wed_abs', 'Ab wheel', dl ? 2 : 3, false)],
      }),
    ] };
  }

  // ── FRIDAY — Higher-rep Upper + Easy Run (Week 4: retest) ─────────────────
  function friday(w) {
    if (w === 4) return { label: 'Friday 29 January — Retest (65 min)', exercises: [
      ...sessionExercises(),
      m('Measurements', ['Body weight, waist, shoulders and upper arms.', 'Measure at the same time of day as your baseline.'], { openBaseline: true }),
    ] };
    const x = w === 3 ? 5 : 4;
    return { label: 'Friday — Higher-rep Upper + Easy Run (75 min)', exercises: [
      m('Warm Up (5 min)', ['Light band or cable pull-aparts, then one easy set of the first two lifts.']),
      s('Superset — Incline Dumbbell Press 4 × 10-12 + Lat Pulldown ' + x + ' × 10-12', ['Lower the dumbbells for 3 sec. Rest 60 sec.', W[w].effort, DB], {
        log: [sets('fri_incline', 'Incline dumbbell press', 4), sets('fri_pulldown', 'Lat pulldown', x)],
      }),
      s('Superset — Straight-arm Pulldown 3 × 12-15 + Rear-delt Cable Fly 3 × 15', ['Rest 60 sec.', W[w].effort], {
        log: [sets('fri_straight', 'Straight-arm pulldown', 3), sets('fri_rear', 'Rear-delt fly', 3)],
      }),
      s('Superset — Side Raise ' + x + ' × 12-15 + Incline Dumbbell Curl ' + x + ' × 10-12', ['Rest 60 sec.', W[w].effort], {
        log: [sets('fri_side', 'Side raise', x), sets('fri_curl', 'Incline dumbbell curl', x)],
      }),
      s('Superset — Cable Curl + Overhead Triceps Extension: 3 × 10-12 each', ['Rest 60 sec.', W[w].effort], {
        log: [sets('fri_cablecurl', 'Cable curl', 3), sets('fri_tri', 'Overhead triceps extension', 3)],
      }),
      r('25 Min Easy Run at 5:20 to 5:40/km', ['Conversational pace.'], {
        log: [{ id: 'fri_run', name: 'Easy run', fields: [{ k: 'km', label: 'Distance', hint: 'km' }, { k: 'time', label: 'Time', hint: 'min:sec', text: true }] }],
      }),
    ] };
  }

  // ── Baseline session (1 January) — repeated on 29 January ─────────────────
  function sessionExercises() {
    return [
      m('Warm Up (8 min)', ['Run 5 min, with the last 30 sec fast.', 'Bench: empty bar × 10, 50kg × 5, 70kg × 3.']),
      s('Bench Press 5/3/1 + Bodyweight Pull-ups, then a max set of each (14 min)', [
        'Go straight from bench to pull-ups, then rest 2 min. Use a spotter.',
        'Bench 80kg × 5, then 6 pull-ups, 3 sec down',
        'Bench 87.5kg × 3, then 5 pull-ups, 5 sec down',
        'Bench 95 to 100kg × 1, then 3 pull-ups, 2 sec hold at the top and 5 sec down',
        'At the retest, take the bench single as heavy as you can with clean form.',
        'Bench 70kg for max clean reps, then bodyweight pull-ups for max clean reps',
      ]),
      s('Dumbbell Overhead Press 8-10 + Side Raise 12-15 (3 Rounds)', ['Press around 20kg each, raises around 8 to 10kg each.', 'Rest 45 sec.']),
      c('15 Min AMRAP', ['20 swings, 24kg', '10 alternating snatches, 20kg (5 each arm)', '20m one-arm carry each side, 24kg', 'Put the bell down if your back starts rounding.']),
      r('1 Mile, straight after', ['Aim for 6:50 to 7:10. Hold back for the first 400m.'], { openBaseline: true }),
      r('Cool Down (6 min)', ['Easy jog or walk.']),
    ];
  }

  // ── Daily pelvic tilt block ───────────────────────────────────────────────
  // Uses the exercises, holds and reps of the Anterior Pelvic Tilt Fix program,
  // so that program stays the single source. Training days get two activation
  // drills and two stretches; rest days get one short routine of four.
  const apt = ((window.WORKOUT_DATA || {}).programs || []).find(p => p.id === 'apt_daily');
  const IDS = { couch: 'A0', kneeling: 'A1', child: 'A2', roll: 'A3', tilt: 'B0', deadbug: 'B1', bridge: 'B2', plank: 'B3' };
  const drill = (id, level) => {
    const day = IDS[id][0] === 'A' ? 0 : 1, ex = apt.weeks[level - 1].days[day].exercises[+IDS[id][1]];
    return { id, title: ex.title.replace(/^\d+\.\s*/, ''), notes: ex.notes.slice(0, 2) };
  };
  // [activation, stretches], Monday first. Dead bugs and planks sit on the days
  // with no other ab work (Tuesday and Friday).
  const TILT_DAYS = [
    [['bridge', 'tilt'],    ['couch', 'child']],
    [['bridge', 'deadbug'], ['kneeling', 'couch']],
    [['bridge', 'tilt'],    ['couch', 'kneeling']],
    [[],                    ['couch', 'kneeling', 'child', 'roll']],
    [['bridge', 'plank'],   ['kneeling', 'child']],
    [['tilt', 'deadbug', 'bridge', 'plank'], []],
    [[],                    ['couch', 'kneeling', 'child', 'roll']],
  ];
  const DAILY = [['tilt', 'deadbug', 'bridge', 'plank'], []];   // training weekdays outside the block
  const START = [2027, 0, 4], RETEST = 25;   // RETEST: days from the start to Friday 29 January
  const tiltPlan = {
    start: START,
    // Drills for a date: the plan's own days inside the block, a short routine outside it
    forDate(date) {
      const from = new Date(...START);
      const days = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
                               Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / 864e5);
      const inBlock = days >= 0 && days < 28;
      const level   = Math.min(4, Math.max(1, Math.floor(days / 7) + 1));
      const weekday = (date.getDay() + 6) % 7;
      const training = ![3, 5, 6].includes(weekday);
      const [act, str] = training && !inBlock ? DAILY : TILT_DAYS[weekday];
      const actLevel = days === RETEST ? 1 : level;   // keep the legs and trunk fresh for the retest
      return {
        activation: act.map(id => drill(id, actLevel)), stretch: str.map(id => drill(id, level)), training: training && inBlock,
        minutes: { activation: [2, 3, 3, 5][actLevel - 1], stretch: [3, 3, 4, 5][level - 1], routine: [6, 7, 8, 10][level - 1] },
      };
    },
  };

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
    tilt: apt ? tiltPlan : null,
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
      { weekNum: 1, blockLabel: BLOCK, label: '4 to 10 January', note: 'Find your weights. Stop each set with 2 reps left.', days: week(1) },
      { weekNum: 2, blockLabel: BLOCK, label: '11 to 17 January', note: 'Add weight where you earned it. The tempo run goes to 4 × 6 min.', days: week(2) },
      { weekNum: 3, blockLabel: BLOCK, label: '18 to 24 January — Peak', note: 'Heaviest week, 1 rep left. Extra sets on Friday and a faster tempo run.', days: week(3) },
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
