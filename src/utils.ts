import { Task, FocusSession, ScheduleEvent, Settings, JournalEntry, CategoryOption } from './types';

// ==========================================
// 1. Storage Helpers
// ==========================================

const KEYS = {
  TASKS: 'focus_tasks',
  SESSIONS: 'focus_sessions',
  SCHEDULE: 'focus_schedule',
  SETTINGS: 'focus_settings',
  JOURNAL: 'focus_journal_entries',
};

export const DEFAULT_CATEGORIES: CategoryOption[] = [
  { id: 'cat-study', name: 'Study', color: '#f59e0b' },
  { id: 'cat-work', name: 'Work', color: '#10b981' },
  { id: 'cat-coding', name: 'Coding', color: '#6366f1' },
  { id: 'cat-reading', name: 'Reading', color: '#38bdf8' },
  { id: 'cat-wellness', name: 'Wellness', color: '#ec4899' },
  { id: 'cat-exam', name: 'Exam Prep', color: '#ef4444' },
  { id: 'cat-writing', name: 'Writing', color: '#8b5cf6' },
  { id: 'cat-general', name: 'General', color: '#64748b' },
];

export const DEFAULT_SETTINGS: Settings = {
  focusDuration: 25,
  shortBreak: 5,
  longBreak: 15,
  longBreakInterval: 4,
  dailyTarget: 4,
  ambientSound: 'none',
  ambientVolume: 0.5,
  alarmSound: 'chime',
  alarmVolume: 0.8,
  autoStartBreaks: false,
  autoStartFocus: false,
  theme: 'emerald',
  autoPiPOnTabLeave: true,
  autoClosePiPOnFocus: true,
  floatingMiniPlayerEnabled: true,
  earlyTerminationPromptEnabled: true,
  watchModeShowSeconds: true,
  watchModeAutoOpenOnStart: false,
  categories: DEFAULT_CATEGORIES,
};

export function getSettings(): Settings {
  try {
    const saved = localStorage.getItem(KEYS.SETTINGS);
    if (saved) {
      const parsed = JSON.parse(saved);
      const categories = (Array.isArray(parsed.categories) && parsed.categories.length > 0) 
        ? parsed.categories 
        : DEFAULT_CATEGORIES;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        categories,
      };
    }
  } catch (e) {
    console.error('Error loading settings', e);
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: Settings) {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function getTasks(): Task[] {
  try {
    const saved = localStorage.getItem(KEYS.TASKS);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Error loading tasks', e);
  }
  return [];
}

export function saveTasks(tasks: Task[]) {
  localStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
}

export function getSessions(): FocusSession[] {
  try {
    const saved = localStorage.getItem(KEYS.SESSIONS);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Error loading sessions', e);
  }
  return [];
}

export function saveSessions(sessions: FocusSession[]) {
  localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
}

export function getSchedule(): ScheduleEvent[] {
  try {
    const saved = localStorage.getItem(KEYS.SCHEDULE);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Error loading schedule', e);
  }
  return [];
}

export function saveSchedule(schedule: ScheduleEvent[]) {
  localStorage.setItem(KEYS.SCHEDULE, JSON.stringify(schedule));
}

export function getJournalEntries(): JournalEntry[] {
  try {
    const saved = localStorage.getItem(KEYS.JOURNAL);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Error loading journal entries', e);
  }
  return [];
}

export function saveJournalEntries(entries: JournalEntry[]) {
  localStorage.setItem(KEYS.JOURNAL, JSON.stringify(entries));
}

// ==========================================
// 2. Data Seeding & Demoware
// ==========================================

export function seedDemoData() {
  const tasks: Task[] = [
    {
      id: 't1',
      title: 'Design UI layout in Figma',
      description: 'Create high-fidelity wireframes for the workspace and dashboard.',
      priority: 'high',
      estimatedPomodoros: 4,
      completedPomodoros: 3,
      status: 'in_progress',
      starred: true,
      isStarred: true,
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 't2',
      title: 'Develop database schema',
      description: 'Write Drizzle relations and tables for the focus metrics.',
      priority: 'medium',
      estimatedPomodoros: 2,
      completedPomodoros: 2,
      status: 'completed',
      starred: false,
      isStarred: false,
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 't3',
      title: 'Draft weekly marketing newsletter',
      description: 'Write copy about productivity habits and release schedule.',
      priority: 'low',
      estimatedPomodoros: 2,
      completedPomodoros: 0,
      status: 'todo',
      starred: false,
      isStarred: false,
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 't4',
      title: 'Code review and refactoring',
      description: 'Inspect pull requests and optimize core API hooks.',
      priority: 'high',
      estimatedPomodoros: 3,
      completedPomodoros: 1,
      status: 'in_progress',
      starred: true,
      isStarred: true,
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 't5',
      title: 'Morning workout & Hydration',
      description: 'Stretch and perform cardio to kickstart metabolism.',
      priority: 'medium',
      estimatedPomodoros: 1,
      completedPomodoros: 1,
      status: 'completed',
      starred: false,
      isStarred: false,
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const schedule: ScheduleEvent[] = [
    {
      id: 's1',
      title: 'Morning Yoga & Meditation',
      startTime: '07:30',
      endTime: '08:15',
      category: 'Wellness',
      notes: 'Deep breathing exercises & light stretching.',
    },
    {
      id: 's2',
      title: 'Team Standup & Daily Goals',
      startTime: '09:00',
      endTime: '09:30',
      category: 'Work',
      notes: 'Align with team on daily milestones.',
    },
    {
      id: 's3',
      title: 'Deep Focus block: Frontend Refactor',
      startTime: '09:45',
      endTime: '12:00',
      category: 'Study',
      notes: 'Rewrite state manager using clean custom context.',
    },
    {
      id: 's4',
      title: 'Lunch & Screen-free walk',
      startTime: '12:00',
      endTime: '13:00',
      category: 'Leisure',
      notes: 'Get fresh air and hydrate. Avoid checking phone.',
    },
    {
      id: 's5',
      title: 'Strategic Planning & Admin tasks',
      startTime: '13:30',
      endTime: '15:00',
      category: 'Work',
      notes: 'Reply to emails, finalize project deliverables, file reports.',
    },
    {
      id: 's6',
      title: 'Cardio Session / Gym',
      startTime: '17:30',
      endTime: '18:45',
      category: 'Exercise',
      notes: 'Keep the body active!',
    },
    {
      id: 's7',
      title: 'Tech Reading & Learning',
      startTime: '20:30',
      endTime: '21:30',
      category: 'Study',
      notes: 'Read chapter 3 of System Design Fundamentals.',
    },
  ];

  // Generate 7 days of historical focus sessions leading up to today
  const sessions: FocusSession[] = [];
  const categories = ['Work', 'Study', 'Coding', 'Reading', 'Wellness'];
  const tasksForSessions = [
    { id: 't1', title: 'Design UI layout in Figma' },
    { id: 't2', title: 'Develop database schema' },
    { id: 't4', title: 'Code review and refactoring' },
    { id: 't5', title: 'Morning workout & Hydration' },
  ];

  const failureReasons = [
    { reason: 'Distraction / Social Media', note: 'Got pulled into notifications and checked social feeds.' },
    { reason: 'Fatigue / Low Energy', note: 'Feeling sluggish after heavy lunch, stepped away for green tea.' },
    { reason: 'Unexpected Call / Interruption', note: 'Urgent phone call from family member.' },
    { reason: 'Urgent Task / Priority Shift', note: 'Team pinged for quick production hotfix bug check.' },
    { reason: 'Lost Focus / Mental Block', note: 'Stuck on complex logic problem, took a mental breather.' },
  ];

  const now = new Date();

  for (let i = 6; i >= 0; i--) {
    const dayDate = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    // Number of sessions for this day
    const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;
    const sessionCount = isWeekend ? Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 3);

    for (let j = 0; j < sessionCount; j++) {
      const category = categories[Math.floor(Math.random() * categories.length)];
      const taskIndex = Math.floor(Math.random() * tasksForSessions.length);
      const isLinked = Math.random() > 0.4;
      const targetDuration = Math.random() > 0.6 ? 50 : (Math.random() > 0.5 ? 45 : 25);
      const timerType: 'pomodoro' | 'deep' | 'custom' = targetDuration === 25 ? 'pomodoro' : (targetDuration === 50 ? 'deep' : 'custom');
      
      const sessionHour = 9 + Math.floor(Math.random() * 10);
      const sessionMin = Math.floor(Math.random() * 60);

      const sTime = new Date(dayDate);
      sTime.setHours(sessionHour, sessionMin, 0);

      const isFailed = (i === 1 && j === 1) || (i === 3 && j === 0) || (i === 5 && j === 2) || (Math.random() < 0.18);
      const actualDuration = isFailed ? Math.max(4, Math.floor(targetDuration * (0.3 + Math.random() * 0.4))) : targetDuration;
      const eTime = new Date(sTime.getTime() + actualDuration * 60 * 1000);

      const failObj = failureReasons[Math.floor(Math.random() * failureReasons.length)];

      sessions.push({
        id: `sess-${i}-${j}`,
        startTime: sTime.toISOString(),
        endTime: eTime.toISOString(),
        durationMinutes: actualDuration,
        targetMinutes: targetDuration,
        timerType,
        category,
        taskId: isLinked ? tasksForSessions[taskIndex].id : undefined,
        taskTitle: isLinked ? tasksForSessions[taskIndex].title : undefined,
        completed: !isFailed,
        status: isFailed ? 'interrupted' : 'completed',
        interruptionReason: isFailed ? failObj.reason : undefined,
        notes: isFailed ? `[Interrupted: ${failObj.reason}] ${failObj.note}` : (Math.random() > 0.5 ? 'High concentration flow, finished milestone.' : 'Completed cleanly.'),
      });
    }
  }

  // Seed sample Journal entries
  const journals: JournalEntry[] = [
    {
      id: 'journal-1',
      title: 'Mindful Morning Intentions & Focus Strategy',
      date: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      createdAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      mood: 'focused',
      tags: ['Strategy', 'Mindset', 'Productivity'],
      wordCount: 142,
      content: `### Morning Intentions\n\nToday I am committing to **three dedicated deep work blocks** without checking Slack or social media before noon.\n\n* **Top Priority:** Complete the architectural database schema refactor.\n* **Mindset:** Embrace resistance as an indicator of meaningful growth.\n* **Physical Health:** Take a 10-minute walk after every two Pomodoros.\n\n> "Focus is not the absence of distraction, but the mastery of attention."`,
    },
    {
      id: 'journal-2',
      title: 'Weekly Reflection: Dealing with Afternoon Fatigue',
      date: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      createdAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      mood: 'good',
      tags: ['Reflections', 'Energy', 'Habits'],
      wordCount: 118,
      content: `Reflecting on my session logs from this past week, I noticed a recurring dip around 2:30 PM where I terminated sessions early due to fatigue.\n\n### Key Takeaways:\n1. Lighten carb intake during lunch.\n2. Use the Brown Noise ambient synthesizer during 50m deep work.\n3. Drink at least 500ml of cold water before starting the 2:00 PM session.`,
    },
    {
      id: 'journal-3',
      title: 'Victory Log: Milestone Breakthrough',
      date: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      mood: 'great',
      tags: ['Milestone', 'Wins'],
      wordCount: 88,
      content: `Huge milestone today! Finished the complete UI layout in Figma ahead of schedule. The Pomodoro rhythm kept me in a continuous state of flow without feeling drained at the end of the day.`,
    }
  ];

  saveTasks(tasks);
  saveSchedule(schedule);
  saveSessions(sessions);
  saveJournalEntries(journals);
}

// ==========================================
// 3. Web Audio Synth Engine
// ==========================================

class AudioSynthEngine {
  private ctx: AudioContext | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private gainNode: GainNode | null = null;
  private lfoNode: OscillatorNode | null = null;
  private natureTimer: number | null = null;
  private currentType: string = 'none';

  private initCtx() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Generates different types of noise buffers
  private createNoiseBuffer(color: 'white' | 'brown' | 'pink'): AudioBuffer {
    if (!this.ctx) throw new Error('No context');
    const bufferSize = this.ctx.sampleRate * 2; // 2 seconds of audio
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    let lastOut = 0.0; // For brown noise

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      
      if (color === 'white') {
        output[i] = white;
      } else if (color === 'brown') {
        // Brown noise is integrated white noise (random walk)
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5; // Gain compensation
      } else {
        // Pink noise approximation
        output[i] = (lastOut + (0.12 * white)) / 1.12;
        lastOut = output[i];
        output[i] *= 2.5; // Gain compensation
      }
    }

    return noiseBuffer;
  }

  public playAlarm(sound: 'chime' | 'bowl' | 'digital' | 'gong' | 'harp' = 'chime', volume: number = 0.8) {
    try {
      this.initCtx();
      if (!this.ctx || volume <= 0) return;
      const ctx = this.ctx;
      const vol = Math.max(0.05, Math.min(1.0, volume));

      if (sound === 'chime') {
        // Classic high-clarity dual-tone bell chime (D5 & A5)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(880, ctx.currentTime); // A5
        osc2.connect(gain2);
        gain2.connect(ctx.destination);

        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(vol * 0.35, ctx.currentTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.2);

        gain2.gain.setValueAtTime(0, ctx.currentTime);
        gain2.gain.linearRampToValueAtTime(vol * 0.2, ctx.currentTime + 0.04);
        gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.6);

        osc.start(ctx.currentTime);
        osc2.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 2.3);
        osc2.stop(ctx.currentTime + 1.7);
      } else if (sound === 'bowl') {
        // Tibetan Singing Bowl (Rich resonant low frequency with subtle vibrato)
        const baseFreq = 261.63; // C4
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const osc3 = ctx.createOscillator();
        const masterGain = ctx.createGain();

        masterGain.connect(ctx.destination);
        masterGain.gain.setValueAtTime(0, ctx.currentTime);
        masterGain.gain.linearRampToValueAtTime(vol * 0.45, ctx.currentTime + 0.15);
        masterGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 4.5);

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(baseFreq, ctx.currentTime);
        osc1.connect(masterGain);

        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(baseFreq * 2.76, ctx.currentTime); // Harmonic overtone
        const gainOvertone = ctx.createGain();
        gainOvertone.gain.value = 0.3;
        osc2.connect(gainOvertone);
        gainOvertone.connect(masterGain);

        osc3.type = 'sine';
        osc3.frequency.setValueAtTime(baseFreq * 5.4, ctx.currentTime); // Shimmering upper harmonic
        const gainShimmer = ctx.createGain();
        gainShimmer.gain.value = 0.12;
        osc3.connect(gainShimmer);
        gainShimmer.connect(masterGain);

        osc1.start(ctx.currentTime);
        osc2.start(ctx.currentTime);
        osc3.start(ctx.currentTime);
        osc1.stop(ctx.currentTime + 4.6);
        osc2.stop(ctx.currentTime + 3.8);
        osc3.stop(ctx.currentTime + 2.5);
      } else if (sound === 'digital') {
        // Modern crisp digital double beep (1046Hz C6)
        const times = [0, 0.18];
        times.forEach(delay => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(1046.5, ctx.currentTime + delay);
          
          gain.connect(ctx.destination);
          gain.gain.setValueAtTime(0, ctx.currentTime + delay);
          gain.gain.linearRampToValueAtTime(vol * 0.2, ctx.currentTime + delay + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.12);

          osc.connect(gain);
          osc.start(ctx.currentTime + delay);
          osc.stop(ctx.currentTime + delay + 0.13);
        });
      } else if (sound === 'gong') {
        // Mindful ceremonial gong (Deep fundamental + metallic shimmer)
        const baseFreq = 146.83; // D3
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 3.0);

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(baseFreq * 0.98, ctx.currentTime + 3.5);

        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(vol * 0.5, ctx.currentTime + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3.8);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 4.0);
      } else if (sound === 'harp') {
        // Ascending gentle 4-note harp arpeggio (C5 - E5 - G5 - C6)
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, idx) => {
          const startTime = ctx.currentTime + idx * 0.12;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, startTime);

          gain.gain.setValueAtTime(0, startTime);
          gain.gain.linearRampToValueAtTime(vol * 0.25, startTime + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.4);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(startTime);
          osc.stop(startTime + 1.5);
        });
      }
    } catch (e) {
      console.error('Failed to play alarm sound', e);
    }
  }

  public playChime() {
    this.playAlarm('chime', 0.8);
  }

  public stopAmbient() {
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
      } catch (e) {}
      this.ambientSource = null;
    }
    if (this.lfoNode) {
      try {
        this.lfoNode.stop();
      } catch (e) {}
      this.lfoNode = null;
    }
    if (this.natureTimer) {
      clearInterval(this.natureTimer);
      this.natureTimer = null;
    }
    this.currentType = 'none';
  }

  public playAmbient(type: 'none' | 'rain' | 'whitenoise' | 'brownnoise' | 'forest', volume: number = 0.5) {
    try {
      this.stopAmbient();
      if (type === 'none' || volume <= 0) return;

      this.initCtx();
      if (!this.ctx) return;

      this.currentType = type;
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.setValueAtTime(volume * 0.3, this.ctx.currentTime); // keep it ambient & soft
      this.gainNode.connect(this.ctx.destination);

      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.connect(this.gainNode);

      if (type === 'whitenoise') {
        const buffer = this.createNoiseBuffer('white');
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        
        this.filterNode.type = 'lowpass';
        this.filterNode.frequency.setValueAtTime(1200, this.ctx.currentTime); // Soften the harshness
        
        source.connect(this.filterNode);
        source.start();
        this.ambientSource = source;
      } 
      
      else if (type === 'brownnoise') {
        const buffer = this.createNoiseBuffer('brown');
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        this.filterNode.type = 'lowpass';
        this.filterNode.frequency.setValueAtTime(800, this.ctx.currentTime);

        source.connect(this.filterNode);
        source.start();
        this.ambientSource = source;
      } 
      
      else if (type === 'rain') {
        // Rain is filtered pink noise with LFO modulation (wind gust simulation)
        const buffer = this.createNoiseBuffer('pink');
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        this.filterNode.type = 'bandpass';
        this.filterNode.frequency.setValueAtTime(1000, this.ctx.currentTime);
        this.filterNode.Q.setValueAtTime(1.0, this.ctx.currentTime);

        // LFO for swaying wind/droplets
        const lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.15, this.ctx.currentTime); // Slow sweep (0.15Hz)

        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(300, this.ctx.currentTime); // Sweep frequency range +/- 300Hz

        lfo.connect(lfoGain);
        lfoGain.connect(this.filterNode.frequency);

        lfo.start();
        this.lfoNode = lfo;

        // Background rumble for storminess
        const deepGain = this.ctx.createGain();
        deepGain.gain.setValueAtTime(volume * 0.15, this.ctx.currentTime);
        deepGain.connect(this.ctx.destination);

        const deepFilter = this.ctx.createBiquadFilter();
        deepFilter.type = 'lowpass';
        deepFilter.frequency.setValueAtTime(120, this.ctx.currentTime);
        deepFilter.connect(deepGain);

        const brownBuffer = this.createNoiseBuffer('brown');
        const brownSource = this.ctx.createBufferSource();
        brownSource.buffer = brownBuffer;
        brownSource.loop = true;
        brownSource.connect(deepFilter);
        brownSource.start();

        // Chain primary rain
        source.connect(this.filterNode);
        source.start();
        
        // Wrap sources in a cleanup proxy
        const origStop = source.stop.bind(source);
        source.stop = () => {
          try { origStop(); } catch(e) {}
          try { brownSource.stop(); } catch(e) {}
        };

        this.ambientSource = source;
      } 
      
      else if (type === 'forest') {
        // Forest is soft pink noise (leaves rustling) + procedural bird chirps at intervals
        const buffer = this.createNoiseBuffer('pink');
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        this.filterNode.type = 'lowpass';
        this.filterNode.frequency.setValueAtTime(500, this.ctx.currentTime);

        source.connect(this.filterNode);
        source.start();
        this.ambientSource = source;

        // Procedural birds chirping!
        this.natureTimer = window.setInterval(() => {
          if (!this.ctx || this.currentType !== 'forest') return;
          this.triggerBirdChirp();
        }, 8000); // Try a chirp sequence every 8s
      }
    } catch (e) {
      console.error('Failed to start ambient synthesizer', e);
    }
  }

  private triggerBirdChirp() {
    if (!this.ctx || this.ctx.state === 'suspended') return;

    try {
      const now = this.ctx.currentTime;
      const chirpsCount = 2 + Math.floor(Math.random() * 3);
      let chirpTime = now;

      const baseFreq = 1800 + Math.random() * 1200; // High frequency bird noises

      for (let i = 0; i < chirpsCount; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        const duration = 0.08 + Math.random() * 0.05;
        
        osc.frequency.setValueAtTime(baseFreq, chirpTime);
        // Exponential frequency sweep up for a chirp
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, chirpTime + duration);

        gain.gain.setValueAtTime(0, chirpTime);
        gain.gain.linearRampToValueAtTime(this.gainNode ? this.gainNode.gain.value * 0.4 : 0.08, chirpTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, chirpTime + duration);

        osc.start(chirpTime);
        osc.stop(chirpTime + duration + 0.01);

        chirpTime += duration + 0.05 + Math.random() * 0.1; // Staggered chirps
      }
    } catch (e) {
      console.error('Bird chirp synthesis failed', e);
    }
  }

  public setVolume(volume: number) {
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setValueAtTime(volume * 0.3, this.ctx.currentTime);
    }
  }
}

export const audioSynth = new AudioSynthEngine();
