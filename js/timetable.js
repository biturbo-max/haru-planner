// 교사 수업 시간표 (2026학년도). 하루 일정에는 TT_END 까지만 수업이 보인다.
import { HOLIDAYS } from './holidays.js';
import * as U from './util.js';

export const TT_YEAR = '2026학년도';
export const TT_START = '2026-03-02';
export const TT_END = '2027-02-28';

export const PERIODS = [
  ['08:30', '09:20'], ['09:30', '10:20'], ['10:30', '11:20'], ['11:30', '12:20'],
  ['13:20', '14:10'], ['14:20', '15:10'], ['15:20', '16:10']
];

// 처음 시간표 (설정에서 고치기 전 기본값, '처음 시간표로'를 누르면 이 값으로 돌아감)
// [요일(월=1…금=5), 교시, 과목, 반]
export const LESSONS = [
  [1, 1, '정일', '2-4'], [1, 2, '정보', '2-6'], [1, 7, '정보', '2-5'],
  [2, 2, '정보', '2-6'], [2, 3, '정보', '2-7'], [2, 5, '정보', '2-5'], [2, 7, '정일', '2-4'],
  [3, 2, '인기', '3-1'], [3, 3, '공강', '3-7'], [3, 4, '정일', '2-4'], [3, 6, '동아', ''],
  [4, 2, '정보', '2-5'], [4, 5, '정보', '2-6'], [4, 7, '정보', '2-7'],
  [5, 3, '정보', '2-7'], [5, 6, '공강', '3-8']
];

// 저장용 모양: { '요일-교시': { s: 과목, c: 반 } }
export const defaultTT = () => Object.fromEntries(LESSONS.map(([d, p, s, c]) => [`${d}-${p}`, { s, c }]));

// tt: state.tt (사용자가 고친 시간표)
export const lessonAt = (tt, day, p) => (tt[`${day}-${p}`]?.s ? tt[`${day}-${p}`] : null);   // 과목이 있어야 수업

// 그 날짜의 수업 (학년도 기간 밖이거나 공휴일이면 없음)
export function lessonsOn(tt, d) {
  if (d < TT_START || d > TT_END || HOLIDAYS[d]) return [];
  const day = U.dow(d);
  return PERIODS.map(([start, end], i) => ({ p: i + 1, ...lessonAt(tt, day, i + 1), start, end }))
    .filter(x => x.s).map(x => ({ p: x.p, subj: x.s, cls: x.c || '', start: x.start, end: x.end }));
}
