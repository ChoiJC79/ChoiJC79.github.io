// 바탕화면 일정 위젯(Übersicht): 맥 캘린더 앱의 구글·네이버 일정을 사이트와 같은 카세트 테마로 오늘부터 7일 보여 준다
import { css } from 'uebersicht';

export const refreshFrequency = 5 * 60 * 1000; // 5분마다
const SEP = ' :: ';
export const command = `/opt/homebrew/bin/icalBuddy -nrd -npn -b "" -iep "datetime,title,location" -po "datetime,title,location" -ps "|${SEP}|" -df "%Y-%m-%d" -tf "%H:%M" -li 60 eventsToday+6`;
const SITE = 'https://choijc79.github.io/schedule.html';
const PALETTE = ['#f2a33a', '#7fb3c8', '#a9c46a', '#c9a0dc', '#e2603f', '#f2cc4d', '#e98aa0'];

// @parse-start
const RE_DT = /^(\d{4}-\d{2}-\d{2})(?: at (\d{2}:\d{2}))?(?: - (\d{4}-\d{2}-\d{2})?(?: at )?(\d{2}:\d{2})?)?$/;
function parse(out, sep) {
  return out.split('\n').map((line) => {
    const p = line.split(sep);
    const m = RE_DT.exec((p[0] || '').trim());
    if (!m || p.length < 2) return null;
    const t = p[1].trim(), c = /^(.*) \(([^()]*)\)$/.exec(t);
    return { sd: m[1], st: m[2] || '', ed: m[3] || m[1], et: m[4] || '', title: c ? c[1] : t, cal: c ? c[2] : '', loc: (p[2] || '').trim() };
  }).filter(Boolean);
}
// @parse-end

function colorOf(cal) {
  let h = 0;
  for (const ch of cal) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

export const className = css`
  top: 40px; right: 40px; width: 330px;
  font-family: 'Pretendard Variable', 'Noto Sans KR', -apple-system, sans-serif;
  color: #efe4cf; background: rgba(35, 28, 23, 0.88); border: 1px solid #4a3d32; border-radius: 16px;
  padding: 16px 18px 12px; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35);
  -webkit-backdrop-filter: blur(16px);
  .hd { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 10px; }
  .hd b { font-family: 'Noto Serif KR', serif; font-size: 17px; color: #fbf3e2; }
  .hd a { font-size: 11px; color: #b3a28a; text-decoration: none; }
  .lcd { background: #3d4a2a; color: #d7f08a; border-radius: 8px; padding: 6px 10px; margin-bottom: 10px; font-size: 12px; box-shadow: inset 0 2px 5px rgba(0,0,0,.45); }
  .lcd strong { font-family: 'DSEG7 Classic', ui-monospace, monospace; font-size: 20px; margin-right: 6px; }
  h4 { margin: 10px 0 4px; font-size: 12px; font-weight: 600; color: #f2a33a; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; gap: 8px; align-items: baseline; padding: 4px 0; border-bottom: 1px dotted #4a3d32; font-size: 13px; }
  li i { width: 8px; height: 8px; border-radius: 50%; flex: none; }
  li time { flex: none; width: 74px; color: #b3a28a; font-size: 12px; font-variant-numeric: tabular-nums; }
  li span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  li small { display: block; color: #b3a28a; font-size: 11px; overflow: hidden; text-overflow: ellipsis; }
  .ongoing { margin-top: 6px; font-size: 11.5px; color: #b3a28a; }
  .err { font-size: 12px; color: #f2cc4d; white-space: pre-wrap; }
`;

export const render = ({ output, error }) => {
  if (error) return <div><div className="hd"><b>일정</b></div><p className="err">맥 캘린더를 읽지 못했습니다.{'\n'}{String(error).slice(0, 200)}</p></div>;
  const items = parse(output || '', SEP);
  const now = new Date(), today = ymd(now), wd = '일월화수목금토';
  const days = [];
  for (let k = 0; k < 7; k++) { const d = new Date(now); d.setDate(d.getDate() + k); days.push(d); }
  const ongoing = items.filter((e) => e.sd < today && e.ed >= today);
  const todayCount = items.filter((e) => e.sd === today).length;
  return (
    <div>
      <div className="hd"><b>일정</b><a href={SITE}>사이트에서 보기 ›</a></div>
      <div className="lcd"><strong>{String(now.getMonth() + 1).padStart(2, '0')}.{String(now.getDate()).padStart(2, '0')}</strong>오늘 일정 {todayCount}건</div>
      {days.map((d) => {
        const key = ymd(d);
        const list = items.filter((e) => e.sd === key).sort((a, b) => (a.st || '99') < (b.st || '99') ? -1 : 1);
        if (!list.length) return null;
        return (
          <div key={key}>
            <h4>{key === today ? '오늘 · ' : ''}{d.getMonth() + 1}. {d.getDate()}. ({wd[d.getDay()]})</h4>
            <ul>{list.map((e, i) => (
              <li key={i}>
                <i style={{ background: colorOf(e.cal) }} />
                <time>{e.st ? e.st + (e.et ? '–' + e.et : '') : e.ed !== e.sd ? '~' + e.ed.slice(5).replace('-', '.') : '하루 종일'}</time>
                <span>{e.title}{e.loc ? <small>{e.loc}</small> : null}</span>
              </li>
            ))}</ul>
          </div>
        );
      })}
      {ongoing.length ? <p className="ongoing">이어지는 일정 {ongoing.length}건 (축제·기간 일정)</p> : null}
    </div>
  );
};
