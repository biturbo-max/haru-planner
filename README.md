# 하루 다이어리 플래너

오늘 일정 · 다가오는 일정 · 캘린더 · 노트 · 가계부 · 장보기를 한 권의 다이어리처럼 쓰는 웹 플래너입니다.
빌드 도구 없이 HTML/CSS/JS 파일만으로 동작하고, GitHub Pages에 그대로 올려 씁니다.

- **로그인 없이:** 이 기기 브라우저(localStorage)에 저장
- **구글 연결 시:** 내 구글 드라이브의 JSON 파일 하나에 저장 → 휴대폰·PC 어디서나 같은 기록
- **구글 캘린더:** 플래너 일정을 캘린더에 올리고(추가·수정·삭제 반영), 캘린더 일정도 플래너에 표시

## 폴더 구조

```
index.html          화면 뼈대, 대화상자
css/style.css       다이어리 스타일 (반응형, 모바일은 아래쪽 탭)
js/config.js        ★ 구글 OAuth 클라이언트 ID
js/app.js           라우팅(#today 등), 클릭·폼 처리, 설정/일정/충돌 대화상자
js/views.js         탭별 화면 그리기
js/store.js         데이터 모델, localStorage 저장
js/sync.js          드라이브·캘린더 동기화 흐름 (충돌 처리, 자동 저장, 월 단위 캐시)
js/google-auth.js   Google Identity Services 로그인(토큰 방식) + 인증 fetch
js/drive.js         드라이브 파일 찾기·만들기·읽기·쓰기
js/gcal.js          캘린더 API + 일정 변환
js/holidays.js      공휴일 목록 (해마다 추가)
```

## 동기화 방식

| 대상 | 방식 |
|---|---|
| 모든 기록 | 드라이브 파일 `하루 다이어리 플래너 데이터.json` (권한 `drive.file`: 이 앱이 만든 파일만 접근) |
| 저장 시점 | 고친 뒤 1.5초 후 자동 저장, 탭으로 돌아오면 다른 기기 변경 확인 |
| 충돌 | 드라이브와 이 기기가 둘 다 바뀌었으면 어느 쪽을 남길지 물어봄 |
| 플래너 → 캘린더 | "구글 캘린더에도 올리기"를 켠 일정만. 구글 일정에 `haruId`를 심어 짝을 맞춤 |
| 캘린더 → 플래너 | 고른 캘린더의 일정을 월 단위로 불러와 표시 (보기 전용, 누르면 구글 캘린더에서 열림) |
| 오프라인 | 올릴 일정·지울 일정을 쌓아 두었다가 연결되면 반영 |

> 토큰 방식 로그인은 1시간마다 만료되고, 페이지를 새로 열면 오른쪽 위 **"구글 다시 연결"** 을 한 번 눌러야 합니다. (서버 없이 동작하는 앱의 한계)

## 구글 연동 설정 (한 번만)

1. [Google Cloud 콘솔](https://console.cloud.google.com/)에서 새 프로젝트를 만듭니다.
2. **API 및 서비스 → 라이브러리**에서 **Google Drive API**와 **Google Calendar API**를 사용 설정합니다.
3. **Google 인증 플랫폼(OAuth 동의 화면)**
   - 앱 이름, 지원 이메일을 입력하고 대상은 **외부**를 고릅니다.
   - **대상 → 테스트 사용자**에 이 플래너를 쓸 구글 계정을 추가합니다. 테스트 상태에서는 등록된 계정만 로그인할 수 있습니다. 여러 사람이 쓰려면 앱 게시와 구글 검수가 필요합니다.
   - **데이터 액세스**에 아래 세 범위를 추가합니다.
     - `.../auth/drive.file`
     - `.../auth/calendar.events`
     - `.../auth/calendar.calendarlist.readonly`
4. **클라이언트 → 클라이언트 만들기 → 웹 애플리케이션**
   - **승인된 JavaScript 원본**에 아래 두 주소를 넣습니다.
     - `https://<깃허브아이디>.github.io`
     - `http://localhost:8000` (내 PC에서 시험할 때)
   - 리디렉션 URI는 넣지 않아도 됩니다.
5. 만들어진 **클라이언트 ID**(`…apps.googleusercontent.com`)를 `js/config.js`의 `GOOGLE_CLIENT_ID`에 넣고 커밋·푸시합니다.
   클라이언트 ID는 공개돼도 되는 값입니다. **클라이언트 보안 비밀(secret)은 절대 넣지 마세요.**

> 학교·회사 Google Workspace 계정은 관리자가 외부 앱을 막아 두었을 수 있습니다. 그럴 때는 개인 Gmail 계정을 쓰거나, 관리자에게 이 앱의 클라이언트 ID를 허용해 달라고 요청하세요.

## GitHub Pages 배포

1. GitHub에 새 저장소를 만듭니다 (예: `haru-planner`, Public).
2. 이 폴더를 푸시합니다.
   ```
   git remote add origin https://github.com/<아이디>/haru-planner.git
   git push -u origin main
   ```
3. 저장소 **Settings → Pages → Build and deployment**에서 Source를 **Deploy from a branch**, 브랜치를 **main / (root)** 로 정합니다.
4. 1~2분 뒤 `https://<아이디>.github.io/haru-planner/`에서 열립니다.

## 내 PC에서 실행

ES 모듈을 쓰기 때문에 파일을 더블클릭하면 동작하지 않습니다. 간단한 서버로 여세요.

```
py -m http.server 8000
```
→ http://localhost:8000

## 데이터 모델 (요약)

```js
{
  v: 1, updatedAt, name,
  routine:  [{ id, time, title }],                         // 매일 반복
  events:   [{ id, date, start, end, title, memo, sync, gid, gcal, gDirty }],
  gDeleted: [{ cal, gid }],                                // 구글에서 지울 대기열
  todos:    [{ id, date, title, done }],
  done:     { 'YYYY-MM-DD': { routineId: 1 } },
  dayNotes: { 'YYYY-MM-DD': '메모' },
  pages:    [{ id, title, body, updatedAt }],
  money:    { incomes, bills: [{ id, name, amount, due, cat }], paid: { 'YYYY-MM': { billId: 1 } }, expenses },
  shopping: [{ id, title, items: [{ id, title, qty, done }] }],
  settings: { calendarId, defaultSync }
}
```
