// 앱 데이터: 이 기기의 localStorage에 먼저 저장하고, 구글 연결 시 sync.js가 드라이브와 맞춘다.
import { uid, today, addDays } from './util.js';
import { defaultTT } from './timetable.js';

const KEY = 'haru-planner.v1';
const META_KEY = 'haru-planner.meta';

export function blank() {
  const T = today();
  return {
    v: 1, updatedAt: 0, name: '',
    // 매일 반복하는 일정
    routine: [
      { id: uid(), time: '07:00', title: '기상 · 물 한 잔' },
      { id: uid(), time: '12:30', title: '점심 먹고 10분 산책' },
      { id: uid(), time: '22:30', title: '하루 돌아보며 메모 쓰기' }
    ],
    // 날짜가 있는 일정. sync=true면 구글 캘린더에 올린다 (gid: 구글 일정 id, gcal: 올린 캘린더)
    events: [
      { id: uid(), date: addDays(T, 1), start: '15:00', end: '16:00', title: '예시 일정 — 눌러서 고쳐 보세요', memo: '', sync: false, gid: '', gcal: '', gDirty: false }
    ],
    gDeleted: [],                 // 구글 캘린더에서 지워야 할 일정 (오프라인일 때 쌓아 둠)
    todos: [
      { id: uid(), date: T, title: '플래너 둘러보기', done: false },
      { id: uid(), date: T, title: '설정에서 구글 계정 연결하기', done: false }
    ],
    done: {},                     // { 날짜: { routineId: 1 } }
    dayNotes: {},                 // { 날짜: '메모' }
    pages: [{ id: uid(), title: '올해 꼭 하고 싶은 것', body: '1.\n2.\n3.', updatedAt: Date.now() }],
    money: {
      incomes: [{ id: uid(), name: '월급', amount: 3000000 }],
      bills: [
        { id: uid(), name: '관리비', amount: 150000, due: 25, cat: '주거' },
        { id: uid(), name: '휴대폰 요금', amount: 55000, due: 15, cat: '통신·구독' }
      ],
      paid: {},                   // { 'YYYY-MM': { billId: 1 } }
      expenses: []
    },
    shopping: [{ id: uid(), title: '이번 주 장보기', items: [
      { id: uid(), title: '달걀', qty: '1판', done: false },
      { id: uid(), title: '두부', qty: '1모', done: false }
    ] }],
    tt: defaultTT(),              // 수업 시간표 { '요일-교시': { s: 과목, c: 반 } } — 설정 아이콘으로 고침
    settings: { calendarId: 'primary', defaultSync: true }
  };
}

export function normalize(s) {
  const b = blank();
  if (!s || typeof s !== 'object' || s.v !== 1) return b;
  const o = { ...b, ...s };
  o.money = { ...b.money, ...(s.money || {}) };
  o.settings = { ...b.settings, ...(s.settings || {}) };
  for (const k of ['routine', 'events', 'gDeleted', 'todos', 'pages', 'shopping']) if (!Array.isArray(o[k])) o[k] = [];
  for (const k of ['incomes', 'bills', 'expenses']) if (!Array.isArray(o.money[k])) o.money[k] = [];
  for (const k of ['done', 'dayNotes']) if (!o[k] || typeof o[k] !== 'object') o[k] = {};
  if (!o.tt || typeof o.tt !== 'object') o.tt = defaultTT();   // 예전 기록에는 시간표가 없음 → 처음 시간표로
  if (!o.money.paid || typeof o.money.paid !== 'object') o.money.paid = {};
  return o;
}

const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

export let state = normalize(read(KEY));
// fileId: 드라이브 파일, remoteModified: 마지막으로 맞춘 드라이브 수정 시각, dirty: 그 뒤로 이 기기에서 고침
export const meta = { fileId: '', remoteModified: '', dirty: false, seq: 0, connected: false, ...(read(META_KEY) || {}) };

const subs = new Set();
export const onCommit = f => subs.add(f);

export function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch { /* 저장 공간 없음 */ } }
function saveLocal() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveMeta(); return true; }
  catch { return false; }
}

let t;
export function flushLocal() { clearTimeout(t); return saveLocal(); }

// 사용자가 무언가를 바꿀 때마다 호출
export function commit() {
  touch();
  subs.forEach(f => f());
}
// 바뀐 것으로 표시만 하고 자동 동기화는 부르지 않음 (sync.js 내부용)
export function touch() {
  state.updatedAt = Date.now();
  meta.dirty = true; meta.seq++;
  clearTimeout(t); t = setTimeout(saveLocal, 150);
}
export function replaceState(s) { state = normalize(s); flushLocal(); }

addEventListener('pagehide', flushLocal);
