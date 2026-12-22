// 바탕화면 「오늘」 위젯(Übersicht): 오늘·내일 일정, 사이트 최신 칼럼·AI 가이드, 정년·연금 개시까지 남은 날을 한 장에 보여 준다
import { css } from 'uebersicht';

export const refreshFrequency = 30 * 60 * 1000; // 30분마다
const SITE = 'https://choijc79.github.io';
const SEP = ' :: ';
// 사이트 두 쪽은 필요한 줄만 grep으로 남기고, 일정은 schedule.widget과 같은 icalBuddy 형식으로 오늘·내일만 읽는다
export const command = `echo '@@COL'; curl -s -m 8 ${SITE}/column.html | grep 'class="col-item'; `
  + `echo '@@GUI'; curl -s -m 8 ${SITE}/guides.html | grep 'class="col-card'; `
  + `echo '@@CAL'; /opt/homebrew/bin/icalBuddy -nrd -npn -b "" -iep "datetime,title,location" -po "datetime,title,location" -ps "|${SEP}|" -df "%Y-%m-%d" -tf "%H:%M" -li 20 eventsToday+1 || echo '@@CALERR'`;

// build_retire.py 위쪽 상수와 같게 둔다 (바꾸면 두 곳 다)
const BIRTH = [1979, 11], HIRED = [2007, 1];

// @parse-start
const RE_DT = /^(\d{4}-\d{2}-\d{2})(?: at (\d{2}:\d{2}))?(?: - (\d{4}-\d{2}-\d{2})?(?: at )?(\d{2}:\d{2})?)?$/;
function parseCal(out, sep) { // schedule.widget의 parse와 같음
  return out.split('\n').map((line) => {
    const p = line.split(sep);
    const m = RE_DT.exec((p[0] || '').trim());
    if (!m || p.length < 2) return null;
    const t = p[1].trim(), c = /^(.*) \(([^()]*)\)$/.exec(t);
    return { sd: m[1], st: m[2] || '', ed: m[3] || m[1], et: m[4] || '', title: c ? c[1] : t, cal: c ? c[2] : '', loc: (p[2] || '').trim() };
  }).filter(Boolean);
}
function unesc(s) {
  return s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
function parsePosts(col, gui) {
  const out = [];
  for (const m of col.matchAll(/data-slug="([^"]+)"[\s\S]*?class="col-title">([^<]*)<[\s\S]*?class="col-date">([^<]*)</g))
    out.push({ kind: '칼럼', url: '/columns/' + m[1] + '.html', title: unesc(m[2]), date: m[3] });
  for (const m of gui.matchAll(/<a class="col-card" href="([^"]+)">[\s\S]*?class="col-date">([^<]*)<[\s\S]*?class="col-title">([^<]*)</g))
    out.push({ kind: '가이드', url: m[1], title: unesc(m[3]), date: m[2] });
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
function startAge(y) { // 공무원연금법 부칙 제11조 (build_retire.py start_age와 같음)
  return y <= 2021 ? 60 : y <= 2023 ? 61 : y <= 2026 ? 62 : y <= 2029 ? 63 : y <= 2032 ? 64 : 65;
}
function retire(today, birth, hired) {
  const ry = birth[0] + 60, rm = birth[1] <= 6 ? 6 : 12, age = startAge(ry);
  const sy = birth[0] + age, sm = birth[1];
  const retireDay = new Date(ry, rm, 0), pensionDay = new Date(sy, sm - 1, 1); // 정년은 그달 말일
  const days = (d) => Math.ceil((d - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
  const left = ry * 12 + rm - (today.getFullYear() * 12 + today.getMonth() + 1);
  const served = today.getFullYear() * 12 + today.getMonth() + 1 - (hired[0] * 12 + hired[1]);
  return { ry, rm, sy, sm, age, left, served, dRetire: days(retireDay), dPension: days(pensionDay) };
}
// @parse-end

function split(out) {
  const part = (k) => ((out.split('@@' + k + '\n')[1] || '').split(/\n@@/)[0]);
  return { col: part('COL'), gui: part('GUI'), cal: part('CAL'), calErr: out.includes('@@CALERR') };
}
function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const ym = (m) => `${Math.floor(m / 12)}년 ${m % 12}개월`;

export const className = css`
  top: 40px; left: 40px; width: 320px;
  font-family: 'Pretendard Variable', 'Noto Sans KR', -apple-system, sans-serif;
  color: #efe4cf; background: rgba(35, 28, 23, 0.88); border: 1px solid #4a3d32; border-radius: 16px;
  padding: 16px 18px 14px; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35);
  -webkit-backdrop-filter: blur(16px);
  .hd { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 10px; }
  .hd b { font-family: 'Noto Serif KR', serif; font-size: 17px; color: #fbf3e2; }
  .hd a { font-size: 11px; color: #b3a28a; text-decoration: none; }
  .lcd { display: flex; justify-content: space-between; background: #3d4a2a; color: #d7f08a; border-radius: 8px; padding: 6px 10px; font-size: 11.5px; box-shadow: inset 0 2px 5px rgba(0,0,0,.45); }
  .lcd strong { display: block; font-family: 'DSEG7 Classic', ui-monospace, monospace; font-size: 19px; }
  .sub { margin: 5px 0 0; font-size: 11px; color: #b3a28a; }
  h4 { margin: 12px 0 4px; font-size: 12px; font-weight: 600; color: #f2a33a; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; gap: 8px; align-items: baseline; padding: 4px 0; border-bottom: 1px dotted #4a3d32; font-size: 13px; }
  li time, li em { flex: none; color: #b3a28a; font-size: 11.5px; font-style: normal; font-variant-numeric: tabular-nums; }
  li time { width: 70px; }
  li em { width: 38px; color: #f2cc4d; }
  li span, li a { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: inherit; text-decoration: none; }
  .none { font-size: 12px; color: #b3a28a; margin: 2px 0; }
`;

export const render = ({ output }) => {
  const now = new Date(), today = ymd(now);
  const tmr = new Date(now); tmr.setDate(tmr.getDate() + 1);
  const { col, gui, cal, calErr } = split(output || '');
  const events = parseCal(cal, SEP).filter((e) => e.sd <= ymd(tmr) && e.ed >= today)
    .sort((a, b) => (a.sd + (a.st || '99') < b.sd + (b.st || '99') ? -1 : 1));
  const posts = parsePosts(col, gui).slice(0, 4);
  const r = retire(now, BIRTH, HIRED);
  return (
    <div>
      <div className="hd"><b>오늘</b><a href={SITE}>사이트 ›</a></div>

      <div className="lcd">
        <div><strong>D-{r.dRetire}</strong>정년 {r.ry}.{r.rm}</div>
        <div><strong>D-{r.dPension}</strong>연금 {r.sy}.{r.sm} ({r.age}세)</div>
      </div>
      <p className="sub">재직 {ym(r.served)} · 정년까지 {ym(r.left)}</p>

      <h4>오늘·내일 일정</h4>
      {calErr ? <p className="none">맥 캘린더를 읽지 못했습니다.</p>
        : events.length ? <ul>{events.slice(0, 6).map((e, i) => (
          <li key={i}>
            <time>{e.sd < today ? '진행 중' : (e.sd === today ? '' : '내일 ') + (e.st || '종일')}</time>
            <span>{e.title}</span>
          </li>
        ))}</ul> : <p className="none">잡힌 일정이 없습니다.</p>}

      <h4>사이트 새 글</h4>
      {posts.length ? <ul>{posts.map((p, i) => (
        <li key={i}><em>{p.kind}</em><a href={SITE + p.url}>{p.title}</a><time style={{ width: 'auto' }}>{p.date.slice(5).replace('-', '.')}</time></li>
      ))}</ul> : <p className="none">사이트에 연결하지 못했습니다.</p>}
    </div>
  );
};
