# 일정관리 탭 설정 안내

한 번만 하면 된다. PC 브라우저를 권한다. 다 하면 checklist.md의 「설정」 항목에 표시한다.

## 1. 구글 캘린더 3개 만들기 (calendar.google.com)
1. 왼쪽 「다른 캘린더」 옆 + → 「새 캘린더 만들기」로 세 개를 만든다. 이름을 정확히 이렇게 쓴다.
   - `공개`: 방문자에게 보일 일정(강의·발표·행사)
   - `네이버`: 네이버 일정 복사본. 여기에 직접 넣지 않는다
   - `네이버로 보내기`: 여기 넣은 일정은 30분 안에 네이버로 옮겨지고 여기서는 지워진다
2. `공개` 캘린더 설정 → 「액세스 권한」 → 「공개 사용 설정」 체크 (「모든 일정 세부정보 보기」).
3. 세 캘린더 각각 설정 → 「캘린더 통합」의 **캘린더 ID**(…@group.calendar.google.com)를 메모한다.

## 2. Google Cloud (console.cloud.google.com)
1. 새 프로젝트를 만든다 (이름 예: choijc-site).
2. 「API 및 서비스 → 라이브러리」에서 **Google Calendar API** 사용 설정.
3. 「OAuth 동의 화면」: 외부, 앱 이름 아무거나, 테스트 사용자에 **내 구글 계정** 추가. (게시하지 않고 테스트 상태로 둬도 된다)
4. 「사용자 인증 정보 → 만들기 → OAuth 클라이언트 ID」: 웹 애플리케이션, **승인된 JavaScript 원본**에 `https://choijc79.github.io` → 클라이언트 ID 복사.
5. 「만들기 → API 키」 → 키 제한: 애플리케이션 제한 「HTTP 리퍼러」 `https://choijc79.github.io/*`, API 제한 「Google Calendar API」 → 키 복사.
6. 「만들기 → 서비스 계정」 (이름 예: naver-sync) → 만든 계정 → 「키 → 키 추가 → JSON」 → 파일이 내려받아진다. **이 파일은 비밀**이다. 저장소에 넣지 않는다.
7. 서비스 계정 이메일(…@….iam.gserviceaccount.com)을 복사해, 구글 캘린더 `네이버`와 `네이버로 보내기` 설정 → 「특정 사용자와 공유」에 추가하고 권한을 **「일정 변경」**으로 준다.

## 3. 네이버 앱 비밀번호
1. 네이버 → 내 정보 → 보안설정 → **2단계 인증** 켜기.
2. 같은 화면 「애플리케이션 비밀번호 관리」 → 종류 「기타」, 이름 `calendar-sync` → 생성된 비밀번호 복사.

## 4. GitHub Secrets (github.com/ChoiJC79/ChoiJC79.github.io → Settings → Secrets and variables → Actions → New repository secret)
| 이름 | 값 |
|---|---|
| `NAVER_ID` | 네이버 아이디 |
| `NAVER_APP_PASSWORD` | 3단계 앱 비밀번호 |
| `GOOGLE_SA_JSON` | 2-6에서 받은 JSON 파일 내용 전체 |
| `GCAL_MIRROR_ID` | `네이버` 캘린더 ID |
| `GCAL_OUTBOX_ID` | `네이버로 보내기` 캘린더 ID |
| `NAVER_CAL_NAME` | (선택) 일정을 넣을 네이버 캘린더 이름. 없으면 첫 캘린더 |

넣은 뒤 Actions 탭 → naver-sync → 「Run workflow」로 한 번 돌려 본다. 로그 끝에 「복사본 추가 N」이 나오면 성공.

## 5. 페이지 설정 (js/schedule.js 위쪽 CONFIG)
`clientId`(2-4), `apiKey`(2-5), `publicId`(`공개` 캘린더 ID)를 넣고 push한다. 세 값은 공개돼도 되는 값이다. 휴대폰 claude.ai/code에서 「일정 탭 CONFIG에 이 값 넣어 줘」라고 해도 된다.

## 6. 맥 바탕화면 위젯
- Übersicht와 icalBuddy는 설치돼 있다. 위젯은 `~/Library/Application Support/Übersicht/widgets/schedule.widget` → 저장소 `widgets/schedule.widget` 링크.
- 처음 켤 때 「데스크탑 폴더 접근」 허용을 눌러야 한다.
- 위젯은 맥 캘린더 앱의 일정을 읽는다. 네이버 일정도 보려면: 시스템 설정 → 인터넷 계정 → 계정 추가 → 기타 → CalDAV 계정, 서버 `caldav.calendar.naver.com`, 아이디·3단계 앱 비밀번호. (또는 위 동기화가 구글 `네이버` 캘린더로 복사해 주므로 구글 계정만 있어도 보인다)
- 위치·크기는 `widgets/schedule.widget/index.jsx`의 `top`·`right`·`width`.
- Übersicht 메뉴 막대 아이콘 → 「Launch Übersicht when I login」 체크하면 재부팅 뒤에도 뜬다.

### 「오늘」 위젯 (왼쪽 위)
- 오늘·내일 일정, 사이트 최신 칼럼·AI 가이드 4편, 정년·연금 개시 D-day를 한 장에 보여 준다. 30분마다 새로 읽는다.
- 연결은 터미널에서 한 줄. 저장소 폴더 위치에 맞게 앞 경로를 바꾼다.
  `ln -s ~/ChoiJC79.github.io/widgets/home.widget ~/Library/Application\ Support/Übersicht/widgets/home.widget`
- 사이트 글은 choijc79.github.io를 curl로 읽는다(push한 뒤라야 보임). 인터넷이 끊기면 「사이트에 연결하지 못했습니다」로 나온다.
- 출생·임용 연월은 `widgets/home.widget/index.jsx` 위쪽 `BIRTH`·`HIRED`. `build_retire.py`의 같은 상수와 함께 고친다.
