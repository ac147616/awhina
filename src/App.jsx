import { useEffect, useMemo, useState } from 'react';
import { buildPlan, cyclePhase, fmt, suggestions } from './planner';
import { Ring, Sheet, CycleCalendar, BreathingPlayer } from './components';
import { Icon, Face } from './icons';

const APP_NAME = 'Āwhina';

/* ------------------------------------------------- data ------- */
const todayISO = () => new Date().toISOString().slice(0, 10);
function todayPlus(days) {
  return new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
}

const SEED_TASKS = [
  { id: 1, title: 'Finish Q3 campaign report', category: 'work', priority: 'high', duration: 90, deadline: todayPlus(1), done: false },
  { id: 2, title: 'Team stand-up prep', category: 'work', priority: 'medium', duration: 30, done: false },
  { id: 3, title: 'Review supplier contract', category: 'work', priority: 'low', duration: 60, done: false },
  { id: 4, title: "Book Mia's dentist appointment", category: 'family', priority: 'high', duration: 10, deadline: todayPlus(2), done: false },
  { id: 5, title: 'Grocery order', category: 'home', priority: 'medium', duration: 20, done: false },
  { id: 6, title: "Buy Nana's birthday present", category: 'family', priority: 'low', duration: 30, deadline: todayPlus(6), done: false },
  { id: 7, title: 'Pay power bill', category: 'home', priority: 'medium', duration: 5, deadline: todayPlus(3), done: false },
];

const DEFAULT_CHECKIN = { energy: 4, mood: 4, symptoms: [], done: false };
const DEFAULT_HEALTH = { sleepHours: 7.5, lastPeriod: todayPlus(-20), cycleLength: 28, water: 3, fitnessMins: 0, fitnessGoal: 30 };
const DEFAULT_PROFILE = {
  name: 'Sarah', dob: '1988-04-12', heightCm: 165, weightKg: 65, bloodType: 'O+',
  allergies: 'Penicillin', medications: 'Iron supplement 65mg daily', conditions: 'Iron-deficiency anaemia (2024)',
  emergency: 'Tom — 021 555 0123', bloodTests: [{ id: 1, name: 'Ferritin', date: todayPlus(-40), result: '18 µg/L (low)' }],
  calendar: true, notifications: true,
};
const DEFAULT_SCHEDULE = { date: todayISO(), removed: [], custom: [] };

const CATEGORIES = [
  { id: 'work', label: 'Work', icon: 'briefcase' },
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'family', label: 'Family', icon: 'user' },
  { id: 'other', label: 'Other', icon: 'pin' },
];
const SYMPTOMS = ['Cramps', 'Headache', 'Fatigue', 'Low mood', 'Anxious', 'Bloating'];
const MOOD_WORDS = ['Struggling', 'Low', 'Neutral', 'Good', 'Great'];
const SLEEP_OPTS = [
  { label: 'Excellent', sub: '7–9 hrs', h: 8, face: 5 },
  { label: 'Good', sub: '6–7 hrs', h: 6.5, face: 4 },
  { label: 'Fair', sub: '5 hrs', h: 5, face: 3 },
  { label: 'Poor', sub: '3–4 hrs', h: 3.5, face: 2 },
];
const BREATHING = [
  { name: 'Equal Breathing', desc: 'Relax and concentrate', seq: [4, 0, 4, 0], tag: '4-0-4-0', mins: 3, tint: 'blush' },
  { name: 'Box Breathing', desc: 'Reduce stress', seq: [4, 4, 4, 4], tag: '4-4-4-4', mins: 4, tint: 'champagne' },
  { name: '4-7-8 Breathing', desc: 'Improve sleep', seq: [4, 7, 8, 0], tag: '4-7-8', mins: 5, tint: 'mint' },
  { name: '7-11 Breathing', desc: 'Ease anxiety', seq: [7, 0, 11, 0], tag: '7-11', mins: 7, tint: 'sky' },
];
const KIND_ICON = { work: 'briefcase', home: 'home', family: 'user', other: 'pin', health: 'dumbbell', wellbeing: 'leaf', personal: 'heart' };

/* Safe storage: merges saved data over defaults so old versions never crash the app */
function loadMerged(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    if (v == null) return fallback;
    if (Array.isArray(fallback)) return Array.isArray(v) ? v : fallback;
    if (typeof fallback === 'object') {
      const merged = { ...fallback };
      for (const k of Object.keys(fallback)) {
        if (v[k] !== undefined && v[k] !== null && !(typeof fallback[k] === 'number' && Number.isNaN(+v[k]))) merged[k] = v[k];
      }
      return merged;
    }
    return v;
  } catch {
    return fallback;
  }
}
const num = (v, fb = 0) => (Number.isFinite(+v) && v !== '' ? +v : fb);
const slotKey = (s) => `${s.time}|${s.label}`;

/* ------------------------------------------------- app ------- */
export default function App() {
  const [tab, setTab] = useState('home');
  const [tasks, setTasks] = useState(() => loadMerged('aw2.tasks', SEED_TASKS));
  const [checkin, setCheckin] = useState(() => loadMerged('aw2.checkin', DEFAULT_CHECKIN));
  const [health, setHealth] = useState(() => loadMerged('aw2.health', DEFAULT_HEALTH));
  const [profile, setProfile] = useState(() => loadMerged('aw2.profile', DEFAULT_PROFILE));
  const [schedule, setSchedule] = useState(() => {
    const s = loadMerged('aw2.schedule', DEFAULT_SCHEDULE);
    return s.date === todayISO() ? s : DEFAULT_SCHEDULE; // resets daily
  });

  useEffect(() => localStorage.setItem('aw2.tasks', JSON.stringify(tasks)), [tasks]);
  useEffect(() => localStorage.setItem('aw2.checkin', JSON.stringify(checkin)), [checkin]);
  useEffect(() => localStorage.setItem('aw2.health', JSON.stringify(health)), [health]);
  useEffect(() => localStorage.setItem('aw2.profile', JSON.stringify(profile)), [profile]);
  useEffect(() => localStorage.setItem('aw2.schedule', JSON.stringify(schedule)), [schedule]);

  const phase = useMemo(() => cyclePhase(health.lastPeriod, health.cycleLength), [health.lastPeriod, health.cycleLength]);
  const base = useMemo(
    () => buildPlan({ tasks, energy: checkin.energy, mood: checkin.mood, symptoms: checkin.symptoms, sleepHours: num(health.sleepHours, 7.5), phase }),
    [tasks, checkin, health.sleepHours, phase]
  );
  const plan = useMemo(() => {
    const kept = base.plan.filter((s) => !schedule.removed.includes(slotKey(s)));
    return [...kept, ...schedule.custom].sort((a, b) => a.time - b.time);
  }, [base.plan, schedule]);
  const tips = useMemo(
    () => suggestions({ energy: checkin.energy, mood: checkin.mood, symptoms: checkin.symptoms, phase, sleepHours: num(health.sleepHours, 7.5) }),
    [checkin, phase, health.sleepHours]
  );

  const doneRatio = tasks.length ? tasks.filter((t) => t.done).length / tasks.length : 0;
  const score = Math.round(10 * (0.25 * (checkin.energy / 5) + 0.2 * (checkin.mood / 5) + 0.25 * Math.min(num(health.sleepHours, 0) / 8, 1) + 0.15 * Math.min(num(health.water, 0) / 8, 1) + 0.15 * doneRatio) * 10) / 10;

  function removeSlot(s) {
    if (s.custom) setSchedule((sc) => ({ ...sc, custom: sc.custom.filter((c) => c.id !== s.id) }));
    else setSchedule((sc) => ({ ...sc, removed: [...sc.removed, slotKey(s)] }));
  }
  function addSlot(item) {
    setSchedule((sc) => ({ ...sc, custom: [...sc.custom, { ...item, id: Date.now(), custom: true }] }));
  }

  return (
    <div className="shell">
      <main className="screen">
        {tab === 'home' && (
          <Home profile={profile} score={score} plan={plan} carried={base.carried} checkin={checkin} phase={phase}
            goAI={() => setTab('ai')} removeSlot={removeSlot} addSlot={addSlot} />
        )}
        {tab === 'tasks' && <Tasks tasks={tasks} setTasks={setTasks} />}
        {tab === 'ai' && <AITab name={profile.name} tasks={tasks} health={health} phase={phase} checkin={checkin} setCheckin={setCheckin} setHealth={setHealth} tips={tips} carried={base.carried} goHome={() => setTab('home')} />}
        {tab === 'health' && <Health health={health} setHealth={setHealth} phase={phase} profile={profile} />}
        {tab === 'profile' && <Profile profile={profile} setProfile={setProfile} />}
      </main>

      <nav className="tabbar" aria-label="Main">
        <TabBtn id="home" cur={tab} set={setTab} icon="home" label="Home" />
        <TabBtn id="tasks" cur={tab} set={setTab} icon="check" label="Tasks" />
        <button className="tab-ai" onClick={() => setTab('ai')} aria-label="Āwhina AI"><Icon name="sparkle" size={24} /></button>
        <TabBtn id="health" cur={tab} set={setTab} icon="heart" label="Health" />
        <TabBtn id="profile" cur={tab} set={setTab} icon="user" label="Profile" />
      </nav>
    </div>
  );
}
const TabBtn = ({ id, cur, set, icon, label }) => (
  <button className={cur === id ? 'tab on' : 'tab'} onClick={() => set(id)}>
    <Icon name={icon} size={20} /><small>{label}</small>
  </button>
);

/* ------------------------------------------------- home ------- */
function Home({ profile, score, plan, carried, checkin, phase, goAI, removeSlot, addSlot }) {
  const [page, setPage] = useState(null); // null | 'book'
  const [addOpen, setAddOpen] = useState(false);
  const [ev, setEv] = useState({ time: '15:00', label: '', duration: 30, category: 'other' });
  if (page === 'book') return <BookPage onBack={() => setPage(null)} />;

  const hour = new Date().getHours();
  const dateStr = new Date().toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long' });

  function saveEvent() {
    if (!ev.label.trim()) return;
    const [h, m] = ev.time.split(':').map(Number);
    addSlot({ time: h * 60 + (m || 0), dur: num(ev.duration, 30), label: ev.label.trim(), kind: ev.category });
    setEv({ time: '15:00', label: '', duration: 30, category: 'other' });
    setAddOpen(false);
  }

  return (
    <section>
      <header className="apphead">
        <div>
          <p className="eyebrow">{dateStr}</p>
          <h1>{hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}, {profile.name}</h1>
        </div>
        <div className="avatar">{(profile.name || 'A')[0]}</div>
      </header>

      <div className="card hero">
        <Ring size={108} stroke={10} value={Math.min(score / 10, 1)} color="var(--rose)">
          <strong className="score-num">{score.toFixed(1)}</strong>
          <span className="score-sub">wellness</span>
        </Ring>
        <div className="hero-side">
          <div className="hero-chips">
            <span><Icon name="zap" size={12} /> {checkin.energy}/5</span>
            {phase && <span><Icon name="flower" size={12} /> Day {phase.day}</span>}
          </div>
          <p className="hero-line">{carried.length > 0 ? `${carried.length} task${carried.length > 1 ? 's' : ''} carried for you` : 'Your day is balanced'}</p>
          <button className="btn-mini grad" onClick={goAI}><Icon name="sparkle" size={12} /> Create AI plan</button>
        </div>
      </div>

      <div className="card plan-card">
        <div className="row-between plan-head">
          <h3>Today's plan</h3>
          <button className="btn-mini" onClick={() => setAddOpen(true)}>＋ Add</button>
        </div>
        <ol className="plan-scroll">
          {plan.map((item, i) => (
            <li key={item.id || i} className={`slot k-${item.kind}`}>
              <span className="slot-time">{fmt(item.time)}</span>
              <span className="slot-icon"><Icon name={KIND_ICON[item.kind] || 'pin'} size={15} /></span>
              <div className="slot-body">
                <strong>{item.label}</strong>
                <em>{num(item.dur, 15)} min{item.note ? ` · ${item.note}` : ''}</em>
              </div>
              <button className="slot-x" onClick={() => removeSlot(item)} aria-label={`Remove ${item.label}`}>✕</button>
            </li>
          ))}
          {plan.length === 0 && <li className="empty">Nothing planned yet — tap ＋ Add or Create AI plan.</li>}
        </ol>
      </div>

      {carried.length > 0 && (
        <div className="card carried-card">
          <div className="row-between"><h3 className="h-ic"><Icon name="balloon" size={16} /> Carried for you</h3><span className="muted-s">rescheduled</span></div>
          {carried.map((x) => <p key={x.id} className="carried-item">{x.title}</p>)}
        </div>
      )}

      <button className="card book-card" onClick={() => setPage('book')}>
        <div className="book-thumb"><Icon name="book" size={22} /></div>
        <div>
          <h3>The Invisible Backpack</h3>
          <p>A story about Sharing the Caring</p>
        </div>
        <span className="chev">›</span>
      </button>

      <Sheet open={addOpen} title="Add to today" onClose={() => setAddOpen(false)}>
        <label className="field">What
          <input value={ev.label} onChange={(e) => setEv((v) => ({ ...v, label: e.target.value }))} placeholder="e.g. School pickup, gym class" autoFocus />
        </label>
        <div className="field-row">
          <label className="field">Time<input type="time" value={ev.time} onChange={(e) => setEv((v) => ({ ...v, time: e.target.value }))} /></label>
          <label className="field">Minutes<input type="number" min="5" step="5" value={ev.duration} onChange={(e) => setEv((v) => ({ ...v, duration: e.target.value }))} /></label>
        </div>
        <label className="field">Category
          <select value={ev.category} onChange={(e) => setEv((v) => ({ ...v, category: e.target.value }))}>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <button className="btn-primary" onClick={saveEvent}>Add to today</button>
      </Sheet>
    </section>
  );
}

/* ------------------------------------------------- tasks ------- */
const EMPTY_TASK = { title: '', category: 'work', priority: 'medium', deadline: '', duration: 30 };
function Tasks({ tasks, setTasks }) {
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState('list'); // list | calendar
  const [sheet, setSheet] = useState(null);
  const [form, setForm] = useState(EMPTY_TASK);

  function openAdd(deadline = '') { setForm({ ...EMPTY_TASK, deadline }); setSheet({ mode: 'add' }); }
  function openEdit(task) { setForm({ ...task, deadline: task.deadline || '' }); setSheet({ mode: 'edit', id: task.id }); }
  function save() {
    if (!form.title.trim()) return;
    const clean = { ...form, duration: num(form.duration, 30), deadline: form.deadline || undefined };
    if (sheet.mode === 'add') setTasks((t) => [...t, { ...clean, id: Date.now(), done: false }]);
    else setTasks((t) => t.map((x) => (x.id === sheet.id ? { ...x, ...clean } : x)));
    setSheet(null);
  }
  function remove(id) { setTasks((t) => t.filter((x) => x.id !== id)); setSheet(null); }
  function toggle(id) { setTasks((t) => t.map((x) => (x.id === id ? { ...x, done: !x.done } : x))); }

  const shown = tasks.filter((x) => filter === 'all' || x.category === filter);

  return (
    <section>
      <header className="apphead">
        <h1>Tasks</h1>
        <div className="seg">
          <button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>List</button>
          <button className={view === 'calendar' ? 'on' : ''} onClick={() => setView('calendar')}>Calendar</button>
        </div>
      </header>
      {view === 'calendar' && <TaskCalendar tasks={tasks} onEdit={openEdit} onAdd={openAdd} onToggle={toggle} />}
      {view === 'list' && <>
      <div className="chip-row scroll">
        <button className={filter === 'all' ? 'chip on' : 'chip'} onClick={() => setFilter('all')}>All</button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={filter === c.id ? 'chip on' : 'chip'} onClick={() => setFilter(c.id)}><Icon name={c.icon} size={13} /> {c.label}</button>
        ))}
      </div>

      <ul className="tasklist">
        {shown.map((x) => (
          <li key={x.id} className={x.done ? 'done' : ''}>
            <button className={x.done ? 'check on' : 'check'} onClick={() => toggle(x.id)} aria-label={x.done ? 'Mark not done' : 'Mark done'}>✓</button>
            <div className="task-body" onClick={() => openEdit(x)}>
              <strong>{x.title}</strong>
              <p>
                <span className={`pri p-${x.priority}`}>{x.priority}</span>
                {x.deadline && <span className="due">Due {x.deadline}</span>}
              </p>
            </div>
            <button className="icon-btn" onClick={() => openEdit(x)} aria-label="Edit">✎</button>
          </li>
        ))}
        {shown.length === 0 && <li className="empty">No tasks here yet.</li>}
      </ul>
      </>}

      <button className="fab" onClick={() => openAdd()} aria-label="Add task">＋</button>

      <Sheet open={!!sheet} title={sheet?.mode === 'add' ? 'New task' : 'Edit task'} onClose={() => setSheet(null)}>
        <label className="field">Title
          <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Book dentist appointment" autoFocus />
        </label>
        <div className="field-row">
          <label className="field">Category
            <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label className="field">Priority
            <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
              <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
            </select>
          </label>
        </div>
        <div className="field-row">
          <label className="field">Deadline<input type="date" value={form.deadline} onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))} /></label>
          <label className="field">Minutes<input type="number" min="5" step="5" value={form.duration} onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))} /></label>
        </div>
        <button className="btn-primary" onClick={save}>{sheet?.mode === 'add' ? 'Add task' : 'Save changes'}</button>
        {sheet?.mode === 'edit' && <button className="btn-danger" onClick={() => remove(sheet.id)}>Delete task</button>}
      </Sheet>
    </section>
  );
}


/* ---- task calendar view ---- */
function TaskCalendar({ tasks, onEdit, onAdd, onToggle }) {
  const now = new Date();
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [sel, setSel] = useState(todayISO());

  const first = new Date(view.y, view.m, 1);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const monthName = first.toLocaleDateString('en-NZ', { month: 'long', year: 'numeric' });

  const byDay = {};
  for (const t of tasks) if (t.deadline) (byDay[t.deadline] = byDay[t.deadline] || []).push(t);

  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${view.y}-${String(view.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  const selTasks = byDay[sel] || [];
  const selLabel = new Date(sel + 'T00:00:00').toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long' });
  const undated = tasks.filter((t) => !t.deadline && !t.done);
  const CAT_CLASS = { work: 'c-work', home: 'c-home', family: 'c-family', other: 'c-other' };

  return (
    <div>
      <div className="card">
        <div className="cal-head">
          <button className="icon-btn" onClick={() => setView((v) => ({ y: v.m === 0 ? v.y - 1 : v.y, m: (v.m + 11) % 12 }))} aria-label="Previous month">‹</button>
          <strong>{monthName}</strong>
          <button className="icon-btn" onClick={() => setView((v) => ({ y: v.m === 11 ? v.y + 1 : v.y, m: (v.m + 1) % 12 }))} aria-label="Next month">›</button>
        </div>
        <div className="cal-grid">
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <span key={d} className="cal-dow">{d}</span>)}
          {cells.map((iso, i) => {
            if (!iso) return <span key={i} />;
            const dayTasks = byDay[iso] || [];
            return (
              <button key={i} className={`tcal-day ${sel === iso ? 'sel' : ''} ${iso === todayISO() ? 'today' : ''}`} onClick={() => setSel(iso)}>
                <span>{+iso.slice(8)}</span>
                <span className="tdots">
                  {dayTasks.slice(0, 3).map((t, j) => <i key={j} className={`tdot ${CAT_CLASS[t.category] || 'c-other'}`} />)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="row-between">
          <h3>{selLabel}</h3>
          <button className="btn-mini" onClick={() => onAdd(sel)}>＋ Add</button>
        </div>
        {selTasks.length === 0 && <p className="muted-s">Nothing due this day.</p>}
        {selTasks.map((x) => (
          <div key={x.id} className="dayline">
            <button className={x.done ? 'check on' : 'check'} onClick={() => onToggle(x.id)} aria-label={x.done ? 'Mark not done' : 'Mark done'}>✓</button>
            <div className="task-body" onClick={() => onEdit(x)}>
              <strong className={x.done ? 'strike' : ''}>{x.title}</strong>
              <p><span className={`pri p-${x.priority}`}>{x.priority}</span></p>
            </div>
            <button className="icon-btn" onClick={() => onEdit(x)} aria-label="Edit">✎</button>
          </div>
        ))}
      </div>

      {undated.length > 0 && (
        <div className="card">
          <h3>No date yet</h3>
          {undated.map((x) => (
            <div key={x.id} className="dayline">
              <div className="task-body" onClick={() => onEdit(x)}>
                <strong>{x.title}</strong>
                <p><span className={`pri p-${x.priority}`}>{x.priority}</span></p>
              </div>
              <button className="icon-btn" onClick={() => onEdit(x)} aria-label="Edit">✎</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------- AI assistant ------- */
function AITab({ name, tasks, health, phase, checkin, setCheckin, setHealth, tips, carried, goHome }) {
  const [step, setStep] = useState('chat'); // chat | form | thinking | done
  const [mood, setMood] = useState(checkin.mood);
  const [energy, setEnergy] = useState(checkin.energy);
  const [sleep, setSleep] = useState(1);
  const [symptoms, setSymptoms] = useState(checkin.symptoms || []);

  function toggleSymptom(s) {
    setSymptoms((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  }
  const activeTasks = tasks.filter((t) => !t.done);
  const deadlined = activeTasks.filter((t) => t.deadline);
  const thinkingLines = [
    { icon: 'check', text: `${activeTasks.length} tasks · ${deadlined.length} deadlines` },
    { icon: 'moon', text: `Sleep · ${SLEEP_OPTS[sleep].sub} last night` },
    phase ? { icon: 'flower', text: `Cycle · ${phase.name}, day ${phase.day}` } : null,
    { icon: 'zap', text: `Energy ${energy}/5 · mood ${MOOD_WORDS[mood - 1].toLowerCase()}` },
    { icon: 'leaf', text: symptoms.length ? `Symptoms · ${symptoms.join(', ').toLowerCase()}` : 'Symptoms · none today' },
    { icon: 'heart', text: 'Your personal time · protected' },
  ].filter(Boolean);

  function generate() {
    setStep('thinking');
    setTimeout(() => {
      setCheckin({ energy, mood, symptoms, done: true });
      setHealth((h) => ({ ...h, sleepHours: SLEEP_OPTS[sleep].h }));
      setStep('done');
    }, thinkingLines.length * 430 + 1100);
  }

  if (step === 'thinking') {
    return <Thinking lines={thinkingLines} />;
  }

  if (step === 'done') {
    return (
      <section>
        <AIHeader />
        <div className="bubble ai">
          {carried.length > 0
            ? `Done. I've rebuilt today and carried ${carried.length} task${carried.length > 1 ? 's' : ''} to lighter days — you're holding less.`
            : 'Done. Today is balanced — your plan is ready.'}
        </div>
        {tips.map((t, i) => <div className="bubble ai soft" key={i}>{t}</div>)}
        <button className="btn-primary" onClick={goHome}>View my day</button>
        <button className="btn-secondary" onClick={() => setStep('form')}>Check in again</button>
        <p className="fineprint">General wellbeing guidance, not medical advice.</p>
      </section>
    );
  }

  if (step === 'chat') {
    return (
      <section>
        <AIHeader />
        <div className="bubble ai">Kia ora {name} — I don't just schedule tasks. I plan your whole day around your whole life:</div>
        <div className="balance-grid">
          <span><Icon name="check" size={13} /> Tasks & deadlines</span>
          <span><Icon name="moon" size={13} /> Sleep</span>
          <span><Icon name="flower" size={13} /> Cycle & hormones</span>
          <span><Icon name="zap" size={13} /> Energy & mood</span>
          <span><Icon name="leaf" size={13} /> Symptoms</span>
          <span><Icon name="heart" size={13} /> Your personal time</span>
        </div>
        <div className="bubble ai soft">A 30-second check-in is all I need.</div>
        <button className="btn-primary" onClick={() => setStep('form')}><Icon name="sparkle" size={15} /> Create my AI plan</button>
        <p className="ai-note">Your plan updates instantly when tasks change or life happens.</p>
      </section>
    );
  }

  return (
    <section>
      <AIHeader small />
      <div className="card">
        <p className="q">How's your mood?</p>
        <div className="mood-dial">
          <Face level={mood} size={72} className="mood-face" />
          <p className="mood-word">{MOOD_WORDS[mood - 1]}</p>
          <input type="range" min="1" max="5" value={mood} onChange={(e) => setMood(+e.target.value)} />
        </div>
      </div>
      <div className="card">
        <p className="q">How was your sleep?</p>
        <div className="sleep-opts">
          {SLEEP_OPTS.map((o, i) => (
            <button key={o.label} className={sleep === i ? 'sleep-opt on' : 'sleep-opt'} onClick={() => setSleep(i)}>
              <Face level={o.face} size={30} /><strong>{o.label}</strong><small>{o.sub}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="card">
        <p className="q">Energy</p>
        <input type="range" min="1" max="5" value={energy} onChange={(e) => setEnergy(+e.target.value)} />
        <div className="range-labels"><span>Empty</span><span>Full</span></div>
      </div>
      <div className="card">
        <p className="q">Symptoms</p>
        <div className="chip-row wrap">
          {SYMPTOMS.map((s) => (
            <button key={s} className={symptoms.includes(s) ? 'chip on' : 'chip'} onClick={() => toggleSymptom(s)}>{s}</button>
          ))}
        </div>
      </div>
      <button className="btn-primary" onClick={generate}><Icon name="sparkle" size={15} /> Generate my plan</button>
    </section>
  );
}

function Thinking({ lines }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((x) => (x < lines.length ? x + 1 : x)), 430);
    return () => clearInterval(t);
  }, [lines.length]);
  return (
    <section className="ai-thinking">
      <div className="ai-orb" />
      <h2>Weighing everything that matters</h2>
      <ul className="think-list">
        {lines.map((l, i) => (
          <li key={i} className={i < n ? 'in' : ''}>
            <Icon name={l.icon} size={15} />
            <span>{l.text}</span>
            <b>✓</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

const AIHeader = ({ small }) => (
  <header className={small ? 'ai-head sm' : 'ai-head'}>
    <div className="ai-avatar"><Icon name="sparkle" size={22} /></div>
    <div>
      <h1>{APP_NAME} AI</h1>
      <p className="muted-s">Your personal planner</p>
    </div>
  </header>
);

/* ------------------------------------------------- health ------- */
const TILES = [
  { id: 'cycle', title: 'Cycle', sub: 'Track your rhythm', icon: 'flower', tint: 'blush' },
  { id: 'meals', title: 'Nourish', sub: 'Meals & hydration', icon: 'bowl', tint: 'mint' },
  { id: 'fitness', title: 'Move', sub: 'Log your movement', icon: 'dumbbell', tint: 'sunsetT' },
  { id: 'mind', title: 'Recharge', sub: 'Breathe & reset', icon: 'leaf', tint: 'sky' },
  { id: 'sleep', title: 'Dream', sub: 'Rest deeper', icon: 'moon', tint: 'champagneT' },
];
function Health({ health, setHealth, phase, profile }) {
  const [page, setPage] = useState(null);
  const back = () => setPage(null);
  if (page === 'cycle') return <CyclePage onBack={back} health={health} setHealth={setHealth} phase={phase} />;
  if (page === 'meals') return <MealsPage onBack={back} health={health} setHealth={setHealth} phase={phase} />;
  if (page === 'fitness') return <FitnessPage onBack={back} health={health} setHealth={setHealth} phase={phase} />;
  if (page === 'mind') return <MindPage onBack={back} />;
  if (page === 'sleep') return <SleepPage onBack={back} health={health} setHealth={setHealth} />;

  const daysToNext = phase ? Math.max(health.cycleLength - phase.day + 1, 0) : null;
  return (
    <section>
      <header className="apphead"><h1>Health</h1></header>
      <div className="mini-stats">
        <span><Icon name="droplet" size={13} /> {num(health.water)}/8</span>
        <span><Icon name="dumbbell" size={13} /> {num(health.fitnessMins)} min</span>
        <span><Icon name="moon" size={13} /> {num(health.sleepHours, 0)}h</span>
        {phase && <span><Icon name="flower" size={13} /> {daysToNext}d to next</span>}
      </div>
      <div className="tile-grid">
        {TILES.map((t) => (
          <button key={t.id} className={`tile t-${t.tint}`} onClick={() => setPage(t.id)}>
            <span className="tile-icon"><Icon name={t.icon} size={24} /></span>
            <span className="tile-arrow">→</span>
            <strong>{t.title}</strong>
            <small>{t.sub}</small>
          </button>
        ))}
      </div>
      {phase && <div className="card"><h3>{phase.name} phase · Day {phase.day}</h3><p className="tip-line">{phase.tip}</p></div>}
    </section>
  );
}

const SubHead = ({ title, onBack }) => (
  <header className="apphead">
    <button className="icon-btn back" onClick={onBack} aria-label="Back">‹</button>
    <h1>{title}</h1>
    <span style={{ width: 30 }} />
  </header>
);

function CyclePage({ onBack, health, setHealth, phase }) {
  const daysToNext = phase ? Math.max(health.cycleLength - phase.day + 1, 0) : null;
  return (
    <section>
      <SubHead title="Cycle" onBack={onBack} />
      <div className="card">
        {phase && (
          <div className="cycle-status">
            <div><strong>Day {phase.day}</strong><span>{phase.name}</span></div>
            <div><strong>{daysToNext}</strong><span>days to next</span></div>
            <div><strong>{health.cycleLength}</strong><span>cycle length</span></div>
          </div>
        )}
        <button className="btn-primary" onClick={() => setHealth((h) => ({ ...h, lastPeriod: todayISO() }))}>＋ Log period today</button>
      </div>
      <div className="card">
        <CycleCalendar lastPeriod={health.lastPeriod} cycleLength={health.cycleLength} />
      </div>
      {phase && <div className="card"><p className="tip-line">{phase.tip}</p></div>}
    </section>
  );
}

function MealsPage({ onBack, health, setHealth, phase }) {
  const meals = phase?.name === 'Menstrual'
    ? ['Porridge with berries & seeds', 'Lentil soup + citrus', 'Beef stir-fry with greens']
    : phase?.name === 'Luteal'
      ? ['Oats with banana & cacao', 'Salmon poke bowl', 'Chicken, kumara & broccoli']
      : ['Eggs on wholegrain toast', 'Tuna & quinoa salad', 'Salmon, rice & greens'];
  return (
    <section>
      <SubHead title="Nourish" onBack={onBack} />
      <div className="card stat wide">
        <Ring size={92} stroke={10} value={Math.min(num(health.water) / 8, 1)} color="var(--sky-d)" track="#e3edf7">
          <strong>{num(health.water)}</strong><span>of 8</span>
        </Ring>
        <p>Water today</p>
        <div className="stat-btns">
          <button className="icon-btn" onClick={() => setHealth((h) => ({ ...h, water: Math.max(0, num(h.water) - 1) }))} aria-label="Remove glass">−</button>
          <button className="icon-btn" onClick={() => setHealth((h) => ({ ...h, water: Math.min(8, num(h.water) + 1) }))} aria-label="Add glass">＋</button>
        </div>
      </div>
      <div className="card">
        <h3>Nutrition focus</h3>
        <p className="tip-line">{phase?.name === 'Luteal' ? 'Magnesium & complex carbs' : phase?.name === 'Menstrual' ? 'Iron & vitamin C' : 'Protein & omega-3'}</p>
      </div>
      <div className="card">
        <h3>Today's meal ideas</h3>
        {meals.map((m, i) => <p key={i} className="meal-line"><Icon name={['sunrise', 'sun', 'moon'][i]} size={15} /> {m}</p>)}
      </div>
    </section>
  );
}

function FitnessPage({ onBack, health, setHealth, phase }) {
  const mins = num(health.fitnessMins);
  const goal = num(health.fitnessGoal, 30);
  const workout = phase?.name === 'Menstrual' ? 'Gentle stretch + short walk · 20 min'
    : phase?.name === 'Follicular' || phase?.name === 'Ovulation' ? 'Strength or HIIT · 40 min'
    : 'Brisk walk or yoga · 30 min';
  return (
    <section>
      <SubHead title="Move" onBack={onBack} />
      <div className="card stat wide">
        <Ring size={100} stroke={11} value={Math.min(mins / goal, 1)} color="var(--rose)">
          <strong>{mins}</strong><span>of {goal} min</span>
        </Ring>
        <p>Minutes today</p>
        <div className="stat-btns">
          {[10, 20, 30].map((n) => (
            <button key={n} className="btn-mini" onClick={() => setHealth((h) => ({ ...h, fitnessMins: num(h.fitnessMins) + n }))}>＋{n}</button>
          ))}
          <button className="btn-mini ghosty" onClick={() => setHealth((h) => ({ ...h, fitnessMins: 0 }))}>Reset</button>
        </div>
      </div>
      <div className="card">
        <h3>Suggested for today</h3>
        <p className="tip-line">{workout}</p>
        <small className="muted-s">Auto-adjusted to your cycle. Missed sessions reschedule — no guilt.</small>
      </div>
      <div className="card">
        <h3>Daily goal</h3>
        <input type="range" min="10" max="60" step="5" value={goal} onChange={(e) => setHealth((h) => ({ ...h, fitnessGoal: +e.target.value }))} />
        <div className="range-labels"><span>10 min</span><span>{goal} min</span><span>60 min</span></div>
      </div>
    </section>
  );
}

function MindPage({ onBack }) {
  const [breathing, setBreathing] = useState(null);
  if (breathing) return <BreathingPlayer pattern={breathing} onClose={() => setBreathing(null)} />;
  return (
    <section>
      <SubHead title="Recharge" onBack={onBack} />
      <div className="breath-list">
        {BREATHING.map((b) => (
          <button key={b.name} className={`breath-card t-${b.tint}`} onClick={() => setBreathing(b)}>
            <div>
              <strong>{b.name}</strong>
              <p>{b.desc}</p>
              <small><Icon name="clock" size={12} /> {b.mins} min</small>
            </div>
            <span className="breath-tag">{b.tag}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function SleepPage({ onBack, health, setHealth }) {
  const h = num(health.sleepHours, 7.5);
  return (
    <section>
      <SubHead title="Dream" onBack={onBack} />
      <div className="card stat wide">
        <Ring size={100} stroke={11} value={Math.min(h / 8, 1)} color="var(--rose)">
          <strong>{h}</strong><span>hours</span>
        </Ring>
        <p>Last night</p>
        <input className="mini-range" type="range" min="4" max="10" step="0.5" value={h} onChange={(e) => setHealth((x) => ({ ...x, sleepHours: +e.target.value }))} />
      </div>
      <div className="card">
        <p className="tip-line">{h < 7 ? 'Under 7 hours — tonight\u2019s wind-down moves 30 minutes earlier in your plan.' : 'A full night. Your plan keeps its normal rhythm.'}</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------- book ------- */
function BookPage({ onBack }) {
  return (
    <section>
      <SubHead title="The Invisible Backpack" onBack={onBack} />
      <div className="book-cover">
        <img src="/book-cover.png" alt="The Invisible Backpack — book cover" onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'grid'; }} />
        <div className="cover-fallback" style={{ display: 'none' }}>
          <span><Icon name="book" size={40} /></span>
          <small>Add your cover as<br /><code>public/book-cover.png</code></small>
        </div>
      </div>
      <div className="card book-info">
        <p className="ai-badge">A story about Sharing the Caring</p>
        <h3>The Invisible Backpack</h3>
        <p className="quote">“A family isn't one person doing everything. It's everyone caring for one another.”</p>
        <p className="body-p">Created by our team — a picture book that makes mothers' invisible work visible to kids, so the next generation shares the load by default.</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------- profile ------- */
function Profile({ profile, setProfile }) {
  const [testSheet, setTestSheet] = useState(false);
  const [test, setTest] = useState({ name: '', date: '', result: '' });
  const set = (k) => (e) => setProfile((p) => ({ ...p, [k]: e.target.value }));
  const setNum = (k) => (e) => setProfile((p) => ({ ...p, [k]: e.target.value === '' ? '' : +e.target.value }));
  const hOk = num(profile.heightCm) > 0, wOk = num(profile.weightKg) > 0;
  const bmi = hOk && wOk ? (num(profile.weightKg) / ((num(profile.heightCm) / 100) ** 2)).toFixed(1) : '—';
  const bloodTests = profile.bloodTests || [];

  function addTest() {
    if (!test.name.trim()) return;
    setProfile((p) => ({ ...p, bloodTests: [...(p.bloodTests || []), { ...test, id: Date.now() }] }));
    setTest({ name: '', date: '', result: '' });
    setTestSheet(false);
  }
  const removeTest = (id) => setProfile((p) => ({ ...p, bloodTests: (p.bloodTests || []).filter((t) => t.id !== id) }));

  return (
    <section>
      <header className="apphead"><h1>Profile</h1></header>

      <div className="card id-card">
        <div className="avatar lg">{(profile.name || 'A')[0]}</div>
        <div className="id-body">
          <input className="name-input" value={profile.name} onChange={set('name')} aria-label="Name" />
          <p className="muted-s">Health profile · private to you</p>
        </div>
      </div>

      <div className="card">
        <h3>Basics</h3>
        <div className="field-row">
          <label className="field">Date of birth<input type="date" value={profile.dob} onChange={set('dob')} /></label>
          <label className="field">Blood type
            <select value={profile.bloodType} onChange={set('bloodType')}>
              {['A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−'].map((b) => <option key={b}>{b}</option>)}
            </select>
          </label>
        </div>
        <div className="field-row">
          <label className="field">Height (cm)<input type="number" value={profile.heightCm} onChange={setNum('heightCm')} /></label>
          <label className="field">Weight (kg)<input type="number" value={profile.weightKg} onChange={setNum('weightKg')} /></label>
        </div>
        <p className="bmi-line">BMI <strong>{bmi}</strong></p>
      </div>

      <div className="card">
        <h3>Medical</h3>
        <label className="field">Allergies<input value={profile.allergies} onChange={set('allergies')} placeholder="e.g. Penicillin" /></label>
        <label className="field">Medications<input value={profile.medications} onChange={set('medications')} placeholder="Name, dose, frequency" /></label>
        <label className="field">Conditions & disabilities<textarea rows="2" value={profile.conditions} onChange={set('conditions')} placeholder="Diagnoses, concerns, accessibility needs" /></label>
        <label className="field">Emergency contact<input value={profile.emergency} onChange={set('emergency')} /></label>
      </div>

      <div className="card">
        <div className="row-between">
          <h3>Blood test results</h3>
          <button className="btn-mini" onClick={() => setTestSheet(true)}>＋ Add</button>
        </div>
        {bloodTests.length === 0 && <p className="muted-s">No results yet.</p>}
        {bloodTests.map((t) => (
          <div key={t.id} className="test-row">
            <div><strong>{t.name}</strong><span>{t.date}</span></div>
            <p>{t.result}</p>
            <button className="icon-btn" onClick={() => removeTest(t.id)} aria-label={`Delete ${t.name}`}>✕</button>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Settings</h3>
        <ToggleRow label="Google Calendar sync" on={!!profile.calendar} toggle={() => setProfile((p) => ({ ...p, calendar: !p.calendar }))} />
        <ToggleRow label="Notifications" on={!!profile.notifications} toggle={() => setProfile((p) => ({ ...p, notifications: !p.notifications }))} />
      </div>
      <p className="fineprint">Data is stored on your device in this prototype.</p>

      <Sheet open={testSheet} title="Add blood test" onClose={() => setTestSheet(false)}>
        <label className="field">Test name<input value={test.name} onChange={(e) => setTest((t) => ({ ...t, name: e.target.value }))} placeholder="e.g. Ferritin, HbA1c, TSH" autoFocus /></label>
        <div className="field-row">
          <label className="field">Date<input type="date" value={test.date} onChange={(e) => setTest((t) => ({ ...t, date: e.target.value }))} /></label>
          <label className="field">Result<input value={test.result} onChange={(e) => setTest((t) => ({ ...t, result: e.target.value }))} placeholder="e.g. 18 µg/L (low)" /></label>
        </div>
        <button className="btn-primary" onClick={addTest}>Save result</button>
      </Sheet>
    </section>
  );
}

function ToggleRow({ label, on, toggle }) {
  return (
    <div className="toggle-row">
      <span>{label}</span>
      <button className={on ? 'switch on' : 'switch'} onClick={toggle} aria-pressed={on}><i /></button>
    </div>
  );
}
