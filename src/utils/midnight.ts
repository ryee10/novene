export interface MidnightState {
  todayKey: string;
  elapsedDays: number;
  activeReasonNumber: number; // 1..1000
  unlockedCount: number; // 0..1000
  isBeforeStart: boolean;
  daysUntilStart: number;
  isCompletedFirstThousand: boolean;
  cycleNumber: number;
  nextMidnightDate: Date;
  countdown: {
    hours: string;
    minutes: string;
    seconds: string;
    totalMs: number;
  };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKeyToUtcDayNumber(dateKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    const now = new Date();
    return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

export function formatDateForReason(startDateKey: string, reasonNumber: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDateKey);
  const base = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date();
  const target = new Date(base.getFullYear(), base.getMonth(), base.getDate() + (reasonNumber - 1));
  return target.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatReadableDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function computeMidnightState(
  startDateKey: string,
  now: Date = new Date(),
  dayOffsetForSimulation: number = 0
): MidnightState {
  const todayKey = getLocalDateKey(now);
  const startDayNum = parseDateKeyToUtcDayNumber(startDateKey);
  const todayDayNum = parseDateKeyToUtcDayNumber(todayKey);
  const elapsedDays = todayDayNum - startDayNum + dayOffsetForSimulation;

  const nextMidnightDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  const totalMs = Math.max(0, nextMidnightDate.getTime() - now.getTime());
  const totalSeconds = Math.floor(totalMs / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');

  if (elapsedDays < 0) {
    return {
      todayKey,
      elapsedDays,
      activeReasonNumber: 1,
      unlockedCount: 0,
      isBeforeStart: true,
      daysUntilStart: Math.abs(elapsedDays),
      isCompletedFirstThousand: false,
      cycleNumber: 1,
      nextMidnightDate,
      countdown: { hours, minutes, seconds, totalMs },
    };
  }

  const isCompletedFirstThousand = elapsedDays >= 1000;
  const cycleNumber = Math.floor(elapsedDays / 1000) + 1;
  const activeReasonNumber = (elapsedDays % 1000) + 1;
  const unlockedCount = Math.min(1000, elapsedDays + 1);

  return {
    todayKey,
    elapsedDays,
    activeReasonNumber,
    unlockedCount,
    isBeforeStart: false,
    daysUntilStart: 0,
    isCompletedFirstThousand,
    cycleNumber,
    nextMidnightDate,
    countdown: { hours, minutes, seconds, totalMs },
  };
}
