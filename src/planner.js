// planner.js — Āwhina's planning engine.
// Takes everything on her mind (tasks, health, wellbeing, cycle) and
// returns a humane day plan + a list of things Āwhina is carrying for her.

const MIN = 60 * 1000;

function t(h, m = 0) {
  return h * 60 + m; // minutes since midnight
}

export function fmt(mins) {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const ampm = h24 >= 12 ? 'pm' : 'am';
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, '0')}${ampm}`;
}

export function cyclePhase(lastPeriodISO, cycleLength = 28) {
  if (!lastPeriodISO) return null;
  const days = Math.floor((Date.now() - new Date(lastPeriodISO).getTime()) / (24 * 60 * MIN));
  const d = ((days % cycleLength) + cycleLength) % cycleLength;
  if (d < 5) return { name: 'Menstrual', day: d + 1, tip: 'Energy is naturally lower. Gentle movement, iron-rich meals, and earlier nights help.' };
  if (d < 13) return { name: 'Follicular', day: d + 1, tip: 'Rising energy. A good window for harder workouts and big-thinking work tasks.' };
  if (d < 16) return { name: 'Ovulation', day: d + 1, tip: 'Peak energy and focus. Schedule presentations and social commitments here.' };
  return { name: 'Luteal', day: d + 1, tip: 'Energy tapers. Protect sleep, add magnesium-rich foods, and keep evenings light.' };
}

const FITNESS = {
  high: { label: 'Strength or HIIT session', dur: 40, note: 'Your energy is up — make it count.' },
  medium: { label: 'Brisk walk or yoga flow', dur: 30, note: 'Steady movement to keep momentum.' },
  low: { label: 'Gentle stretch + short walk', dur: 20, note: 'Movement that gives energy instead of taking it.' },
};

export function suggestions({ energy, mood, symptoms = [], phase, sleepHours }) {
  const out = [];
  if (symptoms.includes('Cramps')) out.push('Heat pack + magnesium-rich foods (dark leafy greens, nuts) can ease cramps.');
  if (symptoms.includes('Headache')) out.push('You may be under-hydrated — Āwhina has added water reminders through the afternoon.');
  if (symptoms.includes('Fatigue') || energy <= 2) out.push('Iron and B12 support energy: try eggs, lentils or lean red meat today.');
  if (symptoms.includes('Low mood') || mood <= 2) out.push('A 10-minute outdoor walk in daylight is one of the fastest evidence-backed mood lifts.');
  if (symptoms.includes('Anxious')) out.push('A 4-7-8 breathing break is scheduled before your busiest block.');
  if (symptoms.includes('Bloating')) out.push('Lighter dinners and less salt tonight; ginger or peppermint tea can help.');
  if (sleepHours && sleepHours < 7) out.push(`You slept ${sleepHours}h. Wind-down has been moved 30 minutes earlier tonight.`);
  if (phase?.name === 'Luteal') out.push('Luteal phase: cravings are normal — complex carbs beat restriction.');
  if (phase?.name === 'Menstrual') out.push('Menstrual phase: workout intensity has been dialled down automatically.');
  if (!out.length) out.push('You are on track. Āwhina has protected your personal time tonight — keep it.');
  return out;
}

export function buildPlan({ tasks, energy = 3, mood = 3, symptoms = [], sleepHours = 7.5, phase = null, workStart = t(9), workEnd = t(17) }) {
  const plan = [];
  const carried = [];
  const lowEnergy = energy <= 2 || mood <= 2 || (phase && phase.name === 'Menstrual');
  const fitnessLevel = lowEnergy ? 'low' : energy >= 4 ? 'high' : 'medium';

  // 1) Split tasks
  const active = tasks.filter((x) => !x.done);
  const workTasks = active.filter((x) => x.category === 'work');
  const lifeTasks = active.filter((x) => x.category !== 'work');

  // Priority score: deadline soonness + priority flag
  const score = (x) => {
    let s = x.priority === 'high' ? 100 : x.priority === 'medium' ? 50 : 10;
    if (x.deadline) {
      const daysLeft = (new Date(x.deadline) - Date.now()) / (24 * 60 * MIN);
      if (daysLeft <= 1) s += 200; else if (daysLeft <= 3) s += 80; else s += 20;
    }
    return s;
  };
  workTasks.sort((a, b) => score(b) - score(a));
  lifeTasks.sort((a, b) => score(b) - score(a));

  // 2) When she's depleted, Āwhina carries the low-stakes items
  const defer = (list, keep) => {
    const kept = list.slice(0, keep);
    list.slice(keep).forEach((x) => {
      if (score(x) < 100) carried.push(x); else kept.push(x);
    });
    return kept;
  };
  const todaysWork = lowEnergy ? defer(workTasks, 2) : defer(workTasks, 4);
  const todaysLife = lowEnergy ? defer(lifeTasks, 2) : defer(lifeTasks, 3);

  // 3) Anchors
  const wake = workStart - t(2);
  plan.push({ time: wake, dur: 30, label: 'Slow start — coffee before chaos', kind: 'personal' });
  const fit = FITNESS[fitnessLevel];

  // Morning fitness if energy allows, otherwise evening gentle option
  let cursor = wake + 30;
  if (!lowEnergy) {
    plan.push({ time: cursor, dur: fit.dur, label: fit.label, kind: 'health', note: fit.note });
    cursor += fit.dur;
  }
  plan.push({ time: cursor, dur: Math.max(workStart - 30 - cursor, 20), label: 'Family launch — breakfast & school run', kind: 'family' });
  plan.push({ time: workStart - 30, dur: 30, label: 'Commute buffer (podcast, not emails)', kind: 'personal' });

  // 4) Work blocks with a mid-morning break and lunch
  let wcursor = workStart;
  const lunch = t(12, 30);
  const slots = [];
  todaysWork.forEach((task) => slots.push({ task, dur: Math.min(task.duration || 60, 90) }));
  if (symptoms.includes('Anxious') || lowEnergy) {
    plan.push({ time: workStart, dur: 10, label: '4-7-8 breathing before you dive in', kind: 'wellbeing' });
    wcursor += 10;
  }
  for (const s of slots) {
    if (wcursor < lunch && wcursor + s.dur > lunch) {
      plan.push({ time: lunch, dur: 40, label: 'Lunch away from your desk', kind: 'health' });
      wcursor = lunch + 40;
    }
    if (wcursor + s.dur > workEnd) { carried.push(s.task); continue; }
    plan.push({ time: wcursor, dur: s.dur, label: s.task.title, kind: 'work', deadline: s.task.deadline });
    wcursor += s.dur;
    if (wcursor - workStart >= 100 && wcursor < lunch - 15) {
      plan.push({ time: wcursor, dur: 10, label: 'Micro-break — stand, water, breathe', kind: 'wellbeing' });
      wcursor += 10;
    }
  }
  if (wcursor <= lunch) {
    plan.push({ time: lunch, dur: 40, label: 'Lunch away from your desk', kind: 'health' });
  }

  // 5) After work: life admin, dinner, personal time
  let ecursor = workEnd + 30;
  for (const task of todaysLife) {
    const dur = Math.min(task.duration || 30, 45);
    plan.push({ time: ecursor, dur, label: task.title, kind: task.category, deadline: task.deadline });
    ecursor += dur;
    if (ecursor > t(18, 45)) break;
  }
  plan.push({ time: t(19), dur: 45, label: lowEnergy ? 'Easy dinner — leftovers or 15-minute meal' : 'Dinner with the family', kind: 'family' });
  if (lowEnergy) {
    plan.push({ time: t(19, 45), dur: fit.dur, label: fit.label, kind: 'health', note: fit.note });
  }
  const windDown = sleepHours < 7 ? t(20, 30) : t(21);
  plan.push({ time: windDown, dur: 60, label: 'Your time', kind: 'personal', note: 'Read, take a bath, call a friend, or do nothing at all.' });
  plan.push({ time: windDown + 60, dur: 30, label: 'Wind-down & lights out', kind: 'health', note: sleepHours < 7 ? 'Moved earlier to repay last night\u2019s sleep debt.' : 'On track for a full night.' });

  plan.sort((a, b) => a.time - b.time);
  return { plan, carried, fitnessLevel };
}
