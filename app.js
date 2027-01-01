// ── State ─────────────────────────────────────────────────────────────────────
const State = {
  programId: null,
  weekIndex:  null,
  dayIndex:   0,
  get program()  { return WORKOUT_DATA.programs.find(p => p.id === State.programId); },
  get week()     { return State.program?.weeks[State.weekIndex]; },
  get day()      { return State.week?.days[State.dayIndex]; },
};

// ── Persistence ───────────────────────────────────────────────────────────────
const Store = {
  key: (pid, wi, di, ei) => `haos:${pid}:w${wi}:d${di}:e${ei}`,
  isDone(pid, wi, di, ei) { return localStorage.getItem(Store.key(pid,wi,di,ei)) === '1'; },
  toggle(pid, wi, di, ei) {
    const k = Store.key(pid,wi,di,ei);
    localStorage.getItem(k)==='1' ? localStorage.removeItem(k) : localStorage.setItem(k,'1');
  },
  dayProgress(pid, wi, di, total) {
    let done = 0;
    for (let i=0; i<total; i++) if (Store.isDone(pid,wi,di,i)) done++;
    return { done, total };
  }
};

// ── Result log ────────────────────────────────────────────────────────────────
// Kept apart from the ticks. Keyed by program, week and movement id, so a log
// survives changes to the order of exercises. Everything stays on this device.
const Log = {
  key:  (pid, wi, id) => `haos:log:${pid}:w${wi}:${id}`,
  bkey: pid => `haos:baseline:${pid}`,
  read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } },
  write(k, field, value) {
    const data = Log.read(k), v = value.trim();
    if (v) data[field] = v; else delete data[field];
    Object.keys(data).length ? localStorage.setItem(k, JSON.stringify(data)) : localStorage.removeItem(k);
  },
  // Most recent earlier week with anything logged for this movement
  last(pid, wi, id) {
    for (let i = wi - 1; i >= 0; i--) {
      const data = Log.read(Log.key(pid, i, id));
      if (Object.keys(data).length) return { week: i, data };
    }
    return null;
  },
  // Scores for one side of the baseline table, e.g. { bench: '100', rounds: '6.5' }
  scores(pid, col) {
    const data = Log.read(Log.bkey(pid)), out = {};
    Object.keys(data).forEach(k => { const [c, f] = k.split('.'); if (c === col) out[f] = data[k]; });
    return out;
  },
  input(k, field, { label, hint, text }) {
    const el = document.createElement('input');
    el.type = 'text';
    el.inputMode = text ? 'text' : 'decimal';
    el.autocomplete = 'off';
    el.placeholder = hint || '';
    el.setAttribute('aria-label', label);
    el.value = Log.read(k)[field] || '';
    el.addEventListener('input', () => Log.write(k, field, el.value));
    return el;
  },
};

// ── Daily pelvic tilt block ───────────────────────────────────────────────────
// Ticks are kept by calendar date, so the home screen, the day view and the
// Pelvic Tilt screen always agree.
const Tilt = {
  iso:  d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
  key:  (date, id) => `haos:tilt:${Tilt.iso(date)}:${id}`,
  get program() { return WORKOUT_DATA.programs.find(p => p.tilt); },
  items(date) { const p = Tilt.program.tilt.forDate(date); return [...p.activation, ...p.stretch]; },
  isDone: (date, id) => localStorage.getItem(Tilt.key(date, id)) === '1',
  toggle(date, id) {
    const k = Tilt.key(date, id);
    Tilt.isDone(date, id) ? localStorage.removeItem(k) : localStorage.setItem(k, '1');
  },
  progress(date) {
    const items = Tilt.items(date);
    return { done: items.filter(x => Tilt.isDone(date, x.id)).length, total: items.length };
  },
  dateOf(wi, di) { const [y, m, d] = Tilt.program.tilt.start; return new Date(y, m, d + wi * 7 + di); },

  // A card of tickable drills
  card(date, title, sub, items, onChange) {
    const card = document.createElement('div');
    card.className = 'exercise-card type-mobility tilt-card';
    card.innerHTML = `
      <div class="type-badge type-mobility">Pelvic tilt</div>
      <div class="exercise-title">${title}</div>
      <div class="tilt-sub">${sub}</div>`;
    items.forEach(x => {
      const row = document.createElement('button');
      const paint = () => {
        const on = Tilt.isDone(date, x.id);
        row.className = `tilt-row${on ? ' on' : ''}`;
        row.setAttribute('aria-pressed', String(on));
      };
      row.innerHTML = `
        <span class="tilt-tick">✓</span>
        <span class="tilt-text"><b>${x.title}</b>${x.notes.map(n => `<small>${n}</small>`).join('')}</span>`;
      row.addEventListener('click', () => { Tilt.toggle(date, x.id); paint(); onChange && onChange(); });
      paint();
      card.appendChild(row);
    });
    return card;
  },
};

// ── Screen Navigation ─────────────────────────────────────────────────────────
const App = {
  showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => {
      s.classList.remove('active','slide-out');
    });
    document.getElementById(id).classList.add('active');
  },

  renderPrograms() {
    const list = document.getElementById('program-list');
    list.innerHTML = '';
    if (Tilt.program) list.appendChild(App.tiltHomeCard());
    const archive = document.createElement('div');
    archive.className = 'archive-list';
    archive.hidden = true;
    WORKOUT_DATA.programs.forEach(prog => {
      const el = document.createElement('div');
      el.className = 'program-card';
      el.innerHTML = `
        <div class="program-card-header">
          <div class="program-emoji">${prog.emoji}</div>
          <div class="program-info">
            <div class="program-name">${prog.name}</div>
            <div class="program-sub">${prog.subtitle}</div>
          </div>
        </div>
        <div class="program-card-footer">
          <div class="program-stat">
            <div class="program-stat-val" style="color:${prog.color||'#cc2200'}">${prog.weeks.length}</div>
            <div class="program-stat-key">Weeks</div>
          </div>
          <div class="program-stat">
            <div class="program-stat-val" style="color:${prog.color||'#cc2200'}">${prog.daysPerWeek || prog.weeks[0]?.days.length || 7}</div>
            <div class="program-stat-key">Days/Week</div>
          </div>
          <div class="program-stat">
            <div class="program-stat-val" style="color:${prog.color||'#cc2200'}">${prog.pattern || '3+1'}</div>
            <div class="program-stat-key">Pattern</div>
          </div>
          <div class="program-arrow">›</div>
        </div>
      `;
      el.addEventListener('click', () => App.openProgram(prog.id));
      (prog.archived ? archive : list).appendChild(el);
    });
    if (archive.children.length) {
      const btn = document.createElement('button');
      btn.className = 'archive-toggle';
      const label = () => {
        btn.textContent = `${archive.hidden ? '▸' : '▾'} Archive (${archive.children.length})`;
        btn.setAttribute('aria-expanded', String(!archive.hidden));
      };
      btn.addEventListener('click', () => { archive.hidden = !archive.hidden; label(); });
      label();
      list.append(btn, archive);
    }
  },

  // Home screen: is today's pelvic tilt block done, and how has this week gone?
  tiltHomeCard() {
    const now = new Date(), { done, total } = Tilt.progress(now), all = done === total;
    const el = document.createElement('button');
    el.className = `tilt-home${all ? ' on' : ''}`;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7);
    const dots = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const p = Tilt.progress(d), cls = p.done === p.total ? 'full' : p.done ? 'part' : '';
      return `<span class="tilt-dot ${cls}${Tilt.iso(d) === Tilt.iso(now) ? ' today' : ''}">${'MTWTFSS'[i]}</span>`;
    }).join('');
    el.innerHTML = `
      <span class="tilt-home-main">
        <b>${all ? '✓ Pelvic tilt done today' : 'Pelvic tilt: not done today'}</b>
        <small>${done} of ${total} exercises ticked</small>
      </span>
      <span class="tilt-dots">${dots}</span>`;
    el.addEventListener('click', () => App.openTilt());
    return el;
  },

  openTilt() {
    const now = new Date(), plan = Tilt.program.tilt.forDate(now);
    const content = document.getElementById('tilt-content');
    content.innerHTML = `
      <div class="day-header">${now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <div class="day-progress"></div>`;
    const count = () => {
      const { done, total } = Tilt.progress(now);
      content.querySelector('.day-progress').textContent = done === total ? 'All done for today' : `${done} of ${total} done`;
    };
    if (plan.activation.length) content.appendChild(Tilt.card(now, 'Activation',
      plan.training ? `Before the lifts, about ${plan.minutes.activation} min.` : `About ${plan.minutes.routine} min.`, plan.activation, count));
    if (plan.stretch.length) content.appendChild(Tilt.card(now, 'Stretches',
      plan.training ? `To finish, about ${plan.minutes.stretch} min.` : `About ${plan.minutes.routine} min.`, plan.stretch, count));
    count();
    content.scrollTop = 0;
    App.showScreen('screen-tilt');
  },

  closeTilt() { App.renderPrograms(); App.showScreen('screen-programs'); },

  openProgram(id) {
    State.programId = id;
    App.renderWeeks();
    App.showScreen('screen-weeks');
  },

  renderWeeks() {
    const prog = State.program;
    document.getElementById('weeks-program-name').textContent = prog.name;
    const list = document.getElementById('week-list');
    list.innerHTML = '';
    let lastBlock = '';
    if (prog.baseline) {
      const el = document.createElement('div');
      el.className = 'week-card baseline-card';
      el.innerHTML = `
        <div class="week-card-left">
          <div class="week-num">Scores</div>
          <div class="week-label">Baseline & Retest</div>
          <div class="week-note">${prog.baseline.intro}</div>
        </div>
        <div class="week-arrow">›</div>
      `;
      el.addEventListener('click', () => App.openBaseline('screen-weeks'));
      list.appendChild(el);
    }
    prog.weeks.forEach((week, i) => {
      if (week.blockLabel !== lastBlock) {
        lastBlock = week.blockLabel;
        const lbl = document.createElement('div');
        lbl.className = 'block-section-label';
        lbl.textContent = week.blockLabel;
        list.appendChild(lbl);
      }
      const isRecovery = week.label.toLowerCase().includes('recovery') || week.label.toLowerCase().includes('deload');
      const isPeak     = week.label.toLowerCase().includes('peak');
      const el = document.createElement('div');
      el.className = `week-card${isRecovery?' is-recovery':isPeak?' is-peak':''}`;
      el.innerHTML = `
        <div class="week-card-left">
          <div class="week-num">Week ${week.weekNum}</div>
          <div class="week-label">${week.label}</div>
          ${week.note ? `<div class="week-note">${week.note}</div>` : ''}
        </div>
        <div class="week-arrow">›</div>
      `;
      el.addEventListener('click', () => App.openWeek(i));
      list.appendChild(el);
    });
  },

  openWeek(weekIndex) {
    State.weekIndex = weekIndex;
    State.dayIndex  = 0;
    App.renderDayView();
    App.showScreen('screen-days');
  },

  renderDayView() {
    const week = State.week;
    document.getElementById('days-week-label').textContent = `Wk ${week.weekNum} — ${week.label}`;
    App.renderDayTabs();
    App.renderDayContent();
  },

  renderDayTabs() {
    const tabs = document.getElementById('day-tabs');
    tabs.innerHTML = '';
    State.week.days.forEach((day, i) => {
      const short = day.label.split('—')[0].trim().split(' ')[0]; // MON, TUE etc
      const btn = document.createElement('button');
      btn.className = `day-tab${i===State.dayIndex?' active':''}`;
      btn.textContent = short;
      btn.addEventListener('click', () => {
        State.dayIndex = i;
        App.renderDayTabs();
        App.renderDayContent();
      });
      tabs.appendChild(btn);
    });
  },

  renderDayContent() {
    const day = State.day;
    const pid = State.programId;
    const wi  = State.weekIndex;
    const di  = State.dayIndex;
    const prog = State.week?.days[di]?.exercises || [];
    const { done, total } = Store.dayProgress(pid, wi, di, prog.length);
    const pct = total ? Math.round((done/total)*100) : 0;

    const content = document.getElementById('day-content');
    const sameDay = content.dataset.day === `${pid}:${wi}:${di}`;
    const scroll  = sameDay ? content.scrollTop : 0;
    content.dataset.day = `${pid}:${wi}:${di}`;
    const scores = State.program.baseline ? Log.scores(pid, State.program.baseline.keys[0]) : {};
    content.innerHTML = `
      <div class="day-header">${day.label}</div>
      <div class="day-progress">${done} of ${total} completed</div>
      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
    `;

    // Pelvic tilt block: activation before the first lifts, stretches at the end.
    // Rest days show the whole short routine.
    const tilt = State.program.tilt ? State.program.tilt.forDate(Tilt.dateOf(wi, di)) : null;
    const tiltDate = tilt && Tilt.dateOf(wi, di);
    const addTilt = (title, sub, items) => { if (items.length) content.appendChild(Tilt.card(tiltDate, title, sub, items)); };
    const firstLift = day.exercises.findIndex(ex => ex.type === 'strength');
    if (tilt && !tilt.training) addTilt('Pelvic Tilt Routine', `About ${tilt.minutes.routine} min.`, [...tilt.activation, ...tilt.stretch]);

    day.exercises.forEach((ex, ei) => {
      if (tilt && tilt.training && ei === firstLift) addTilt('Activation', `Before the lifts, about ${tilt.minutes.activation} min.`, tilt.activation);

      const isDone = Store.isDone(pid, wi, di, ei);
      const card = document.createElement('div');
      card.className = `exercise-card type-${ex.type}${isDone?' done':''}`;
      card.dataset.ei = ei;

      const typeLabel = { strength:'Strength', run:'Run', bike:'Bike', conditioning:'Conditioning', mobility:'Mobility', rest:'Rest' }[ex.type] || ex.type;
      const logIcon   = isDone ? '✓ Completed' : (State.program.baseline ? 'Mark as done' : '+ Log Result');
      const notes     = ex.notes.concat(ex.dynamic ? ex.dynamic(scores) : []);

      card.innerHTML = `
        <div class="type-badge type-${ex.type}">${typeLabel}</div>
        <div class="exercise-title">${ex.title}</div>
        ${notes.length ? `<ul class="exercise-notes">${notes.map(n=>`<li>${n}</li>`).join('')}</ul>` : ''}
        ${ex.type!=='rest' ? `<button class="log-btn">${logIcon}</button>` : ''}
      `;

      if (ex.type !== 'rest') {
        card.querySelector('.log-btn').addEventListener('click', (e) => {
          e.stopPropagation();
          Store.toggle(pid, wi, di, ei);
          App.renderDayContent();
        });
      }
      const btn = card.querySelector('.log-btn');
      (ex.log || []).forEach(mv => card.insertBefore(App.logBlock(pid, wi, mv), btn));
      if (ex.openBaseline) {
        const open = document.createElement('button');
        open.className = 'score-btn';
        open.textContent = 'Enter your scores';
        open.addEventListener('click', () => App.openBaseline('screen-days'));
        card.insertBefore(open, btn);
      }

      content.appendChild(card);
    });
    if (tilt && tilt.training) addTilt('Stretches', `To finish, about ${tilt.minutes.stretch} min.`, tilt.stretch);
    content.scrollTop = scroll;
  },

  // Boxes for one movement, with the last logged week shown for reference
  logBlock(pid, wi, mv) {
    const key = Log.key(pid, wi, mv.id);
    const box = document.createElement('div');
    box.className = 'log-block';
    const name = document.createElement('div');
    name.className = 'log-name';
    name.textContent = mv.name;
    box.appendChild(name);
    const last = Log.last(pid, wi, mv.id);
    if (last) {
      const el = document.createElement('div');
      el.className = 'log-last';
      el.textContent = `Week ${State.program.weeks[last.week].weekNum}: ` +
        mv.fields.filter(f => last.data[f.k]).map(f => `${f.label} ${last.data[f.k]}`).join(', ');
      box.appendChild(el);
    }
    const row = document.createElement('div');
    row.className = 'log-fields';
    mv.fields.forEach(f => {
      const wrap = document.createElement('label');
      wrap.className = 'log-field';
      const cap = document.createElement('span');
      cap.textContent = f.label;
      wrap.append(cap, Log.input(key, f.k, { ...f, label: `${mv.name}, ${f.label}` }));
      row.appendChild(wrap);
    });
    box.appendChild(row);
    return box;
  },

  // ── Baseline & Retest ───────────────────────────────────────────────────────
  openBaseline(from) {
    const prog = State.program, base = prog.baseline;
    App.baselineFrom = from;
    const content = document.getElementById('baseline-content');
    content.innerHTML = `<p class="baseline-intro">${base.intro}</p>`;
    base.groups.forEach(group => {
      const card = document.createElement('div');
      card.className = 'exercise-card baseline-table';
      card.innerHTML = `
        <div class="baseline-row baseline-head">
          <div>${group.title}</div><div>${base.dates[0]}</div><div>${base.dates[1]}</div>
        </div>`;
      group.rows.forEach(f => {
        const row = document.createElement('div');
        row.className = 'baseline-row';
        row.innerHTML = `<div>${f.label}<span>${f.unit}</span></div>`;
        base.keys.forEach((col, i) => row.appendChild(
          Log.input(Log.bkey(prog.id), `${col}.${f.k}`, { label: `${f.label}, ${base.dates[i]}`, text: f.text })));
        card.appendChild(row);
      });
      content.appendChild(card);
    });
    const title = document.createElement('div');
    title.className = 'block-section-label';
    title.textContent = 'The session';
    content.appendChild(title);
    base.session.forEach(ex => {
      const card = document.createElement('div');
      card.className = `exercise-card type-${ex.type}`;
      card.innerHTML = `
        <div class="exercise-title">${ex.title}</div>
        <ul class="exercise-notes">${ex.notes.map(n => `<li>${n}</li>`).join('')}</ul>`;
      content.appendChild(card);
    });
    content.scrollTop = 0;
    App.showScreen('screen-baseline');
  },

  closeBaseline() {
    if (App.baselineFrom === 'screen-days') App.renderDayContent();   // pick up new scores
    App.showScreen(App.baselineFrom || 'screen-weeks');
  },

  back() {
    App.renderPrograms();   // today's pelvic tilt status may have changed
    App.showScreen('screen-programs');
  },

  goToWeeks() {
    App.showScreen('screen-weeks');
  },
};

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  App.renderPrograms();
  App.showScreen('screen-programs');

  // Reopened from the background, possibly on a new day
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && document.getElementById('screen-programs').classList.contains('active')) App.renderPrograms();
  });

  // Register service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(()=>{});
  }
});
