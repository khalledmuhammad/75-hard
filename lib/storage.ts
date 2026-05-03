export type PrayerName = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";

export interface DayRecord {
  date: string; // "YYYY-MM-DD"
  wakeUp6am: boolean;
  coldShower: boolean;
  prayers: Record<PrayerName, boolean>;
  waterMl: number; // goal: 3000ml
  creatine: boolean;
  noAlcohol: boolean;
  noPorn: boolean;
  workout: boolean;
  studyFrench: boolean;
  studyCoding: boolean;
}

export const PRAYERS: PrayerName[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
export const WATER_GOAL_ML = 3000;

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function emptyDay(date: string): DayRecord {
  return {
    date,
    wakeUp6am: false,
    coldShower: false,
    prayers: { Fajr: false, Dhuhr: false, Asr: false, Maghrib: false, Isha: false },
    waterMl: 0,
    creatine: false,
    noAlcohol: false,
    noPorn: false,
    workout: false,
    studyFrench: false,
    studyCoding: false,
  };
}

const PREFIX = "75hard_";

export function loadDay(date: string): DayRecord {
  if (typeof window === "undefined") return emptyDay(date);
  try {
    const raw = localStorage.getItem(PREFIX + date);
    if (!raw) return emptyDay(date);
    return JSON.parse(raw) as DayRecord;
  } catch {
    return emptyDay(date);
  }
}

export function saveDay(record: DayRecord): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PREFIX + record.date, JSON.stringify(record));
}

export function loadAllDays(): DayRecord[] {
  if (typeof window === "undefined") return [];
  const days: DayRecord[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(PREFIX)) {
      try {
        const raw = localStorage.getItem(key);
        if (raw) days.push(JSON.parse(raw) as DayRecord);
      } catch {}
    }
  }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

export function isDayComplete(day: DayRecord): boolean {
  const allPrayers = PRAYERS.every((p) => day.prayers[p]);
  return (
    day.wakeUp6am &&
    day.coldShower &&
    allPrayers &&
    day.waterMl >= WATER_GOAL_ML &&
    day.creatine &&
    day.noAlcohol &&
    day.noPorn &&
    day.workout &&
    day.studyFrench &&
    day.studyCoding
  );
}

export function calcStreak(allDays: DayRecord[]): number {
  const today = todayKey();
  let streak = 0;
  let cursor = new Date(today);

  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    const day = allDays.find((d) => d.date === key);
    if (!day) break;
    if (!isDayComplete(day)) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function completionPercent(day: DayRecord): number {
  const checks = [
    day.wakeUp6am,
    day.coldShower,
    ...PRAYERS.map((p) => day.prayers[p]),
    day.waterMl >= WATER_GOAL_ML,
    day.creatine,
    day.noAlcohol,
    day.noPorn,
    day.workout,
    day.studyFrench,
    day.studyCoding,
  ];
  const done = checks.filter(Boolean).length;
  return Math.round((done / checks.length) * 100);
}
