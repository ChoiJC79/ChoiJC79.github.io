// 진로 나침반 심화판(career-compass.html, 전송 형식 v2) 응답을 받아 구글 시트 '응답2' 탭에 한 줄씩 쌓는 Apps Script 웹 앱
//
// 설치: 구글 시트(공유하지 않음) → [확장 프로그램] → [Apps Script]에 이 파일을 붙여 넣고 저장
//       → [배포] → 웹 앱(실행 사용자: 나 / 액세스: 모든 사용자). 나온 URL을 career-compass.html의 ENDPOINT에 넣는다.
// 수정: 코드를 고치면 [배포] → [배포 관리] → 연필 → 버전 '새 버전'으로 다시 배포해야 반영된다 (URL은 그대로).
// 보관: 화면에 '1년 후 삭제'라고 안내했으므로 deleteOlderThanOneYear를 주기적으로 실행한다.

var SHEET_NAME = '응답2';
var TK = ['R', 'I', 'A', 'S', 'E', 'C'];
var B5 = ['E', 'A', 'C', 'S', 'O'];
var C4 = ['concern', 'control', 'curiosity', 'confidence'];
var APT_N = { verbal: '언어', math: '수리·논리', space: '공간·시각', science: '과학 탐구', hands: '손재능', body: '신체·운동', music: '음악', art: '미술·디자인', create: '창의·발상', social: '대인관계', self: '자기관리', digital: '디지털·정보' };
var SUBJ_N = { kor: '국어', math: '수학', eng: '영어', hist: '역사', geo: '지리', soc: '일반사회', eth: '도덕·윤리', phy: '물리', chem: '화학', bio: '생명과학', earth: '지구과학', info: '정보', art: '미술', music: '음악', pe: '체육', tech: '기술·가정' };
var HEAD = ['받은 시각', '별칭', '학년', '회차', '흥미 코드']
  .concat(TK.map(function (k) { return '흥미 ' + k; }))
  .concat(['외향성', '친화성', '성실성', '정서 안정성', '개방성'])
  .concat(['관심', '통제', '호기심', '자신감'])
  .concat(['결정 준비도', '적성 상위 3', '교과 상위 3', '가치 1~5', '스스로 고른 계열', '계산된 계열 상위 3', '원자료(JSON)', '분석 상태']);

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > 45000) return out_('too_large');
    var d = JSON.parse(raw);
    if (d.hp) return out_('ok'); // 자동 입력 봇: 저장하지 않고 성공처럼 응답
    if (d.v !== 2 || !isNums_(d.interest, 48) || !isNums_(d.apt, 24) || !isNums_(d.subjLike, 16) || !isNums_(d.subjConf, 16) ||
        !isNums_(d.big5, 50) || !isNums_(d.adapt, 16) || !isNums_(d.decide, 8) || !isNums_(d.style, 10)) return out_('bad_format');

    // 분당 전송 상한 (공개 주소이므로 대량 전송 차단)
    var cache = CacheService.getScriptCache();
    var n = Number(cache.get('n') || 0);
    if (n >= 30) return out_('busy');
    cache.put('n', String(n + 1), 60);

    var sc = d.scores || {}, uni = d.uni || {};
    var fields = Array.isArray(sc.fields) ? sc.fields : [];
    var row = [new Date(), clip_(d.nick, 20), clip_(d.grade, 5), num_(d.round), clip_(sc.code, 3)]
      .concat(TK.map(function (k) { return num_(sc.riasec && sc.riasec[k]); }))
      .concat(B5.map(function (k) { return num_(sc.big5 && sc.big5[k]); }))
      .concat(C4.map(function (k) { return num_(sc.adapt && sc.adapt[k]); }))
      .concat([
        num_(sc.readiness),
        top3_(sc.apt, APT_N, function (v) { return v; }),
        top3_(sc.subj, SUBJ_N, function (v) { return Array.isArray(v) ? (Number(v[0]) + Number(v[1])) / 2 : NaN; }),
        list_(d.values, 5),
        list_(uni.fields, 3),
        fields.slice(0, 3).map(function (f) { return clip_(f && f.n, 20) + ' ' + num_(f && f.score); }).join(', '),
        clip_(raw, 45000),
        ''
      ]);

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try { sheet_().appendRow(row); } finally { lock.releaseLock(); }
    return out_('ok');
  } catch (err) {
    return out_('error');
  }
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) { sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}

// 숫자 배열(1~5 또는 비어 있음)인지 확인
function isNums_(a, len) {
  if (!Array.isArray(a) || a.length !== len) return false;
  for (var i = 0; i < a.length; i++) if (a[i] !== null && !(a[i] >= 1 && a[i] <= 5)) return false;
  return true;
}
function num_(x) { return typeof x === 'number' && isFinite(x) ? x : ''; }
// 길이를 자르고, =·+·-·@로 시작하는 값은 수식으로 실행되지 않게 앞에 ' 를 붙인다
function clip_(x, max) {
  var s = String(x == null ? '' : x).slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function list_(a, max) {
  return Array.isArray(a) ? clip_(a.slice(0, max).map(function (x) { return String(x).slice(0, 20); }).join(' > '), 120) : '';
}
// 점수 객체에서 높은 순으로 3개의 이름을 뽑는다 (이름표에 없는 키는 버린다)
function top3_(obj, names, val) {
  if (!obj || typeof obj !== 'object') return '';
  return Object.keys(names).map(function (k) { return [names[k], val(obj[k])]; })
    .filter(function (p) { return typeof p[1] === 'number' && isFinite(p[1]); })
    .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3).map(function (p) { return p[0]; }).join(', ');
}
function out_(status) {
  return ContentService.createTextOutput(JSON.stringify({ status: status })).setMimeType(ContentService.MimeType.JSON);
}

// 1년이 지난 응답 행을 지운다. 매년 한 번 직접 실행하거나 [트리거]에 월 1회로 등록한다.
function deleteOlderThanOneYear() {
  var sh = sheet_(), last = sh.getLastRow();
  if (last < 2) return;
  var limit = new Date(); limit.setFullYear(limit.getFullYear() - 1);
  var times = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var r = times.length - 1; r >= 0; r--) {
    if (times[r][0] instanceof Date && times[r][0] < limit) sh.deleteRow(r + 2);
  }
}
