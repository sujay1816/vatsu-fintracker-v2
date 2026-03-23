const STORAGE_KEY = 'fintrack_v3';

export const DEFAULT_CATEGORIES = [
  'Food', 'Rent', 'Groceries', 'Travel', 'Fuel', 'Shopping',
  'Bills', 'Health', 'EMI', 'Education', 'Entertainment',
  'Investments', 'Miscellaneous',
];

export const CATEGORY_EMOJIS = {
  food:'🍽️', groceries:'🛒', rent:'🏠', travel:'✈️', fuel:'⛽',
  shopping:'🛍️', bills:'📋', health:'💊', emi:'🏦', education:'📚',
  entertainment:'🎬', investments:'📈', miscellaneous:'📦',
};

export const CATEGORY_COLORS = {
  food:'#F97316', groceries:'#22C55E', rent:'#8B5CF6', travel:'#06B6D4',
  fuel:'#EAB308', shopping:'#EC4899', bills:'#3B82F6', health:'#EF4444',
  emi:'#6366F1', education:'#14B8A6', entertainment:'#F59E0B',
  investments:'#10B981', miscellaneous:'#94A3B8',
};

const DEFAULT_STATE = {
  profile: { name: 'You', emoji: '👤', color: '#06B6D4' },
  expenses: [],
  incomes: [],
  budgets: [],
  goals: [],
  challenges: [
    { id:'ch1', name:'Budget Keeper', desc:'Stay within budget for 30 days', progress:0, target:30, unit:'days', completed:false, icon:'🎯', badge:'💎' },
    { id:'ch2', name:'Daily Logger', desc:'Log expenses every day for a week', progress:0, target:7, unit:'days', completed:false, icon:'📊', badge:'🏅' },
    { id:'ch3', name:'Savings Sprint', desc:'Save 20% of income this month', progress:0, target:20, unit:'%', completed:false, icon:'💰', badge:'⭐' },
    { id:'ch4', name:'No-Spend Sunday', desc:'Have 4 zero-spend Sundays', progress:0, target:4, unit:'Sundays', completed:false, icon:'🚫', badge:'🥇' },
    { id:'ch5', name:'Emergency Builder', desc:'Build 3 months emergency fund', progress:0, target:3, unit:'months', completed:false, icon:'🛡️', badge:'🏆' },
  ],
  settings: { currency:'INR', customCategories:[] },
  lastLogDate: null,
  logStreak: 0,
  badges: [],
  xp: 0,
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      profile: { ...DEFAULT_STATE.profile, ...parsed.profile },
      settings: { ...DEFAULT_STATE.settings, ...parsed.settings },
      challenges: parsed.challenges || DEFAULT_STATE.challenges,
    };
  } catch { return DEFAULT_STATE; }
}

export function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (e) { console.error('Save failed:', e); }
}

export function clearState() { localStorage.removeItem(STORAGE_KEY); }

export function exportState(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fintrack-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importState(jsonStr) {
  try { return { ...DEFAULT_STATE, ...JSON.parse(jsonStr) }; }
  catch { throw new Error('Invalid backup file'); }
}
