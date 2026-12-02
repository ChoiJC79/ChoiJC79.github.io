# 저장소의 git 커밋 전체를 날짜별 작업기록 페이지(worklog.html)로 만드는 스크립트. GitHub Actions가 push마다 실행한다
import html
import os
import re
import subprocess
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "worklog.html"
SELF_MSG = "작업기록 갱신"  # 이 스크립트가 만든 커밋은 기록에서 뺀다
AUTO = re.compile(r"🤖|자동 갱신|자동 분석|자동 반영|자동 배포")
LABEL = {"hand": "직접", "ai": "AI 협업", "auto": "자동 갱신"}


def commits():
    fmt = "%h%x1f%ad%x1f%s%x1f%b%x1e"
    out = subprocess.run(["git", "-C", str(ROOT), "log", "--date=format-local:%Y-%m-%d %H:%M", f"--pretty=format:{fmt}"],
                         capture_output=True, text=True, check=True, env=dict(os.environ, TZ="Asia/Seoul")).stdout
    for rec in out.split("\x1e"):
        parts = rec.strip("\n").split("\x1f")
        if len(parts) < 4 or SELF_MSG in parts[2]:
            continue
        h, when, subject, body = parts
        kind = "auto" if AUTO.search(subject) else ("ai" if "Co-Authored-By" in body else "hand")
        yield {"h": h, "date": when[:10], "time": when[11:], "s": subject, "kind": kind}


def build(rows):
    kinds = Counter(r["kind"] for r in rows)
    body, month, day = [], None, None
    for r in rows:
        if r["date"][:7] != month:
            if day:
                body.append("</ul></section>")
                day = None
            if month:
                body.append("</div>")
            month = r["date"][:7]
            body.append(f'<div class="month"><h2>{month[:4]}년 {int(month[5:])}월</h2>')
        if r["date"] != day:
            if day:
                body.append("</ul></section>")
            day = r["date"]
            body.append(f'<section class="day"><h3>{day[5:7]}. {day[8:]}.</h3><ul>')
        body.append(f'<li data-kind="{r["kind"]}"><span class="t">{r["time"]}</span>'
                    f'<span class="k">{LABEL[r["kind"]]}</span>'
                    f'<a href="https://github.com/ChoiJC79/ChoiJC79.github.io/commit/{r["h"]}" rel="noopener">{html.escape(r["s"])}</a></li>')
    body.append("</ul></section></div>")
    dot = lambda d: d.replace("-", ". ") + "."
    stamp = datetime.now(timezone(timedelta(hours=9))).strftime("%Y. %m. %d. %H:%M")
    return TEMPLATE.format(n=len(rows), hand=kinds["hand"], ai=kinds["ai"], auto=kinds["auto"],
                           first=dot(rows[-1]["date"]), last=dot(rows[0]["date"]), stamp=stamp, body="\n".join(body))


TEMPLATE = """<!doctype html>
<html lang="ko">
<head>
<!-- build_worklog.py가 git 커밋 전체로 만드는 홈페이지 작업기록 (직접 고치지 말 것) -->
<!-- 커밋 메시지 원문을 그대로 옮기므로 말투 검사를 끈다
slop-gate: off
-->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>작업기록 | 최승환</title>
<meta name="description" content="이 홈페이지를 만들고 고친 기록 {n}건. {first}부터 {last}까지 날짜별로 모았다.">
<meta property="og:title" content="작업기록 | 최승환">
<meta property="og:description" content="홈페이지를 만들고 고친 기록 {n}건을 날짜별로 모았다.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://choijc79.github.io/worklog.html">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@600;700&family=Noto+Sans+KR:wght@300;400;500&display=swap">
<script>try{{document.documentElement.setAttribute("data-theme",localStorage.getItem("choijc-theme")||"dark")}}catch(e){{}}</script>
<style>
:root{{color-scheme:dark;--bg:#231c17;--surface:#2f2620;--border:#4a3d32;--text:#efe4cf;--muted:#b3a28a;--accent:#f2a33a;--accent2:#f2cc4d;
--serif:"Noto Serif KR",ui-serif,Georgia,serif;--sans:"Noto Sans KR","Apple SD Gothic Neo",system-ui,sans-serif}}
:root[data-theme="light"]{{color-scheme:light;--bg:#f4ecd8;--surface:#fbf6ea;--border:#d8c9a8;--text:#2b2420;--muted:#7a6a56;--accent:#c4571f;--accent2:#9a6a12}}
body{{margin:0;background:var(--bg);color:var(--text);font-family:var(--sans);font-weight:300;line-height:1.7;font-size:15px}}
.wrap{{max-width:860px;margin:0 auto;padding:40px max(16px,env(safe-area-inset-left,0px)) 80px}}
h1,h2,h3{{font-family:var(--serif);margin:0}}
a{{color:var(--text);text-decoration:none}}a:hover{{color:var(--accent);text-decoration:underline}}
a:focus-visible,button:focus-visible,input:focus-visible{{outline:2px solid var(--accent);outline-offset:2px}}
.back{{color:var(--muted);font-size:14px}}
header{{border-top:1px solid var(--text);padding-top:22px;margin-top:14px}}
header h1{{font-size:30px}}
.sum{{color:var(--muted);margin:8px 0 0}}
.tools{{display:flex;flex-wrap:wrap;gap:8px;margin:24px 0 8px;position:sticky;top:0;background:var(--bg);padding:10px 0;z-index:2}}
.tools button{{font:inherit;font-size:14px;color:var(--muted);background:var(--surface);border:1px solid var(--border);border-radius:999px;padding:6px 14px;cursor:pointer;min-height:36px}}
.tools button[aria-pressed="true"]{{color:var(--bg);background:var(--accent);border-color:var(--accent)}}
.tools input{{flex:1 1 200px;font:inherit;font-size:14px;color:var(--text);background:var(--surface);border:1px solid var(--border);border-radius:999px;padding:6px 14px;min-height:36px}}
.month h2{{font-size:20px;margin:34px 0 6px;padding-bottom:6px;border-bottom:1px solid var(--border)}}
.day{{display:grid;grid-template-columns:64px 1fr;gap:0 12px;padding:10px 0;border-bottom:1px dashed var(--border)}}
.day h3{{font-size:15px;color:var(--accent);padding-top:2px}}
.day ul{{list-style:none;margin:0;padding:0}}
.day li{{display:grid;grid-template-columns:44px 64px 1fr;gap:8px;padding:3px 0;font-size:14px}}
.t{{color:var(--muted);font-variant-numeric:tabular-nums}}
.k{{font-size:12px;color:var(--muted);border:1px solid var(--border);border-radius:4px;text-align:center;align-self:start;padding:0 4px}}
li[data-kind="hand"] .k{{color:var(--accent);border-color:var(--accent)}}
li[data-kind="ai"] .k{{color:var(--accent2);border-color:var(--accent2)}}
.hide{{display:none!important}}
footer{{margin-top:40px;color:var(--muted);font-size:13px}}
@media (max-width:560px){{.day{{grid-template-columns:1fr}}.day li{{grid-template-columns:40px 1fr}}.k{{display:none}}}}
</style>
</head>
<body>
<div class="wrap">
<a class="back" href="/">← 홈으로</a>
<header>
<h1>작업기록</h1>
<p class="sum">{first}부터 {last}까지 {n}건. 직접 {hand}건 · AI 협업 {ai}건 · 자동 갱신 {auto}건.</p>
</header>
<div class="tools" role="group" aria-label="기록 거르기">
<button type="button" data-f="all" aria-pressed="true">전체</button>
<button type="button" data-f="hand" aria-pressed="false">직접</button>
<button type="button" data-f="ai" aria-pressed="false">AI 협업</button>
<button type="button" data-f="auto" aria-pressed="false">자동 갱신</button>
<input type="search" id="q" placeholder="기록 검색 (예: 칼럼, 의회)" aria-label="기록 검색">
</div>
<main id="log">
{body}
</main>
<footer>git 커밋 기록으로 자동 생성 · 마지막 갱신 {stamp}</footer>
</div>
<script>
(function(){{
  var f="all",q=document.getElementById("q"),btns=document.querySelectorAll(".tools button");
  function apply(){{
    var w=q.value.trim().toLowerCase();
    document.querySelectorAll("#log li").forEach(function(li){{
      li.classList.toggle("hide",(f!=="all"&&li.dataset.kind!==f)||(w&&li.textContent.toLowerCase().indexOf(w)<0));
    }});
    document.querySelectorAll("#log .day").forEach(function(d){{d.classList.toggle("hide",!d.querySelector("li:not(.hide)"));}});
    document.querySelectorAll("#log .month").forEach(function(m){{m.classList.toggle("hide",!m.querySelector(".day:not(.hide)"));}});
  }}
  btns.forEach(function(b){{b.addEventListener("click",function(){{f=b.dataset.f;btns.forEach(function(x){{x.setAttribute("aria-pressed",x===b);}});apply();}});}});
  q.addEventListener("input",apply);
}})();
</script>
<script src="https://cdn.jsdelivr.net/npm/motion@13.4.6/dist/motion.js" defer></script>
<script src="/js/motion.js" defer></script>
</body>
</html>
"""

if __name__ == "__main__":
    rows = list(commits())
    assert rows, "커밋을 읽지 못함"
    OUT.write_text(build(rows), "utf-8")
    print(f"{len(rows)}건 → {OUT.name}")
