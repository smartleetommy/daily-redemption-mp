export interface CheckInItem {
  id: string;
  name: string;
  cycle: 'daily' | 'weekly';
  weekdays: number[];
  targetDays: number;
  deadline: string; // HH:mm
  logs: string[]; // date strings YYYY-MM-DD
  createdAt: string;
}

const STORAGE_KEY = 'daily_redemption_data';

function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function nowMinutes(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

export function deadlineToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function loadData(): CheckInItem[] {
  try {
    return JSON.parse(uni.getStorageSync(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveData(data: CheckInItem[]): void {
  uni.setStorageSync(STORAGE_KEY, JSON.stringify(data));
}

export function addItem(name: string, cycle: 'daily' | 'weekly', weekdays: number[], targetDays: number, deadline: string): CheckInItem {
  const data = loadData();
  const item: CheckInItem = {
    id: genId(),
    name,
    cycle,
    weekdays,
    targetDays,
    deadline,
    logs: [],
    createdAt: todayStr(),
  };
  data.push(item);
  saveData(data);
  return item;
}

export function updateItem(id: string, updates: Partial<CheckInItem>): void {
  const data = loadData();
  const item = data.find(i => i.id === id);
  if (item) {
    Object.assign(item, updates);
    saveData(data);
  }
}

export function deleteItem(id: string): void {
  const data = loadData().filter(i => i.id !== id);
  saveData(data);
}

export function doCheckIn(id: string): boolean {
  const data = loadData();
  const item = data.find(i => i.id === id);
  if (!item) return false;
  if (!item.logs) item.logs = [];
  const t = todayStr();
  if (item.logs.includes(t)) return false;
  item.logs.push(t);
  saveData(data);
  return true;
}

export function isCheckedToday(item: CheckInItem): boolean {
  return item.logs && item.logs.includes(todayStr());
}

export function shouldCheckIn(item: CheckInItem): boolean {
  if (item.deadline && deadlineToMinutes(item.deadline) < nowMinutes()) return false;
  if (item.cycle === 'daily') return true;
  if (item.cycle === 'weekly' && item.weekdays && item.weekdays.length) {
    const day = new Date().getDay();
    return item.weekdays.includes(day);
  }
  return false;
}

export function isPastDeadline(item: CheckInItem): boolean {
  if (!item.deadline) return false;
  return deadlineToMinutes(item.deadline) < nowMinutes() && !isCheckedToday(item);
}

export function isNearDeadline(item: CheckInItem): boolean {
  if (!item.deadline || isCheckedToday(item)) return false;
  const dl = deadlineToMinutes(item.deadline);
  const now = nowMinutes();
  return now >= (dl - 60) && now < dl;
}

export function calcStreak(item: CheckInItem): number {
  if (!item.logs || !item.logs.length) return 0;
  const sorted = [...item.logs].sort().reverse();
  let streak = 0;
  let d = new Date();
  if (sorted[0] !== todayStr()) { d.setDate(d.getDate() - 1); }
  for (let i = 0; i < 3650; i++) {
    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (sorted.includes(ds)) { streak++; d.setDate(d.getDate() - 1); } else break;
  }
  return streak;
}

export function getProgress(item: CheckInItem): { done: number; total: number; pct: number } {
  const done = item.logs ? item.logs.length : 0;
  return { done, total: item.targetDays, pct: Math.min(100, Math.round(done / item.targetDays * 100)) };
}

export function getUrgentItems(): CheckInItem[] {
  return loadData().filter(item => isNearDeadline(item));
}

export function getStats(): { total: number; done: number; maxStreak: number } {
  const data = loadData();
  let maxStreak = 0;
  data.forEach(item => { const s = calcStreak(item); if (s > maxStreak) maxStreak = s; });
  return { total: data.length, done: data.filter(isCheckedToday).length, maxStreak };
}