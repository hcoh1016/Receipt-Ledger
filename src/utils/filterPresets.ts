import { monthRange } from './dateUtils';
import { shiftMonth } from '../state/form';
export type PeriodPreset = '이번 달' | '지난달' | '최근 3개월';
export function periodRange(preset: PeriodPreset, date: string) {
  const month = date.slice(0, 7);
  if (preset === '지난달') return monthRange(shiftMonth(month, -1));
  if (preset === '최근 3개월') return { startDate: monthRange(shiftMonth(month, -2)).startDate, endDate: date };
  return monthRange(month);
}
