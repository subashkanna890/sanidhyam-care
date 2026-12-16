const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseTimeOnDay(baseDate: Date, hhmm: string): Date {
  const [hhStr, mmStr] = hhmm.split(':');
  const hh = Number(hhStr) || 9;
  const mm = Number(mmStr) || 0;
  const d = new Date(baseDate);
  d.setHours(hh, mm, 0, 0);
  return d;
}

export function generateShiftWindows(opts: {
  startDate?: Date | null;
  endDate?: Date | null;
  workingDays?: string[];
  shiftStartTime?: string;
  shiftEndTime?: string;
  maxDays?: number;
}): { date: Date; startTime: Date; endTime: Date }[] {
  const start = new Date(opts.startDate || new Date());
  start.setHours(0, 0, 0, 0);

  const defaultEnd = new Date(start);
  defaultEnd.setDate(defaultEnd.getDate() + (opts.maxDays ?? 14));
  const end = opts.endDate ? new Date(opts.endDate) : defaultEnd;
  end.setHours(23, 59, 59, 999);

  const allowedDays =
    opts.workingDays && opts.workingDays.length > 0
      ? new Set(opts.workingDays.map((d) => d.slice(0, 3).toLowerCase()))
      : new Set(['mon', 'tue', 'wed', 'thu', 'fri', 'sat']);

  const startStr = opts.shiftStartTime || '09:00';
  const endStr = opts.shiftEndTime || '18:00';

  const windows: { date: Date; startTime: Date; endTime: Date }[] = [];
  const cursor = new Date(start);
  let safety = 0;

  while (cursor <= end && safety < 90) {
    safety += 1;
    const dayKey = DAY_NAMES[cursor.getDay()].toLowerCase();
    if (allowedDays.has(dayKey)) {
      const shiftStart = parseTimeOnDay(cursor, startStr);
      let shiftEnd = parseTimeOnDay(cursor, endStr);
      if (shiftEnd <= shiftStart) {
        shiftEnd = new Date(shiftEnd.getTime() + 24 * 60 * 60 * 1000);
      }
      windows.push({
        date: new Date(cursor),
        startTime: shiftStart,
        endTime: shiftEnd,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return windows;
}
