# 인스타그램 '저장됨' 내보내기(JSON)를 insta_saved.json에 합치고, 주제별 링크 모음 insta.html을 만든다
"""
사용법:
  python3 build_insta.py import 내보내기폴더   # saved_posts.json·saved_collections.json을 찾아 insta_saved.json에 합침
  python3 build_insta.py                      # insta_saved.json → insta.html 생성
  python3 build_insta.py --check              # 분류 현황만 출력

insta_saved.json
  cats     : 분류 목록(탭 순서)
  authors  : {"계정": "분류"}  계정 단위로 분류를 정해 두면 그 계정 게시물이 모두 따라감
  collect  : {"인스타 컬렉션 이름": "분류"}
  posts    : [{url, author, saved(YYYY-MM-DD), collection, cat}]  cat을 직접 쓰면 가장 우선
페이지에는 링크·계정·저장일만 싣고 이미지·본문은 옮기지 않는다.
"""
import html, json, re, sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
from build_practice import head, foot, SITE

BASE = Path(__file__).resolve().parent
DATA = BASE / "insta_saved.json"
KST = timezone(timedelta(hours=9))
URL_RE = re.compile(r"^https://(www\.)?instagram\.com/(p|reel|reels|tv)/[A-Za-z0-9_-]+/?")
e = html.escape


def load():
    if DATA.exists():
        return json.loads(DATA.read_text("utf-8"))
    return {"cats": [], "authors": {}, "collect": {}, "posts": []}


def day(ts):
    return datetime.fromtimestamp(int(ts), KST).strftime("%Y-%m-%d") if ts else ""


def links_in(node):
    """항목 안의 (게시물 주소, 시각)을 모두 찾는다. 내보내기 키 이름이 언어마다 달라 값 모양으로 찾는다"""
    out = []
    if isinstance(node, dict):
        href = node.get("href")
        if isinstance(href, str) and URL_RE.match(href):
            out.append((href, node.get("timestamp"), node.get("value")))
        for v in node.values():
            out += links_in(v)
    elif isinstance(node, list):
        for v in node:
            out += links_in(v)
    return out


def entries(obj):
    """최상위 키 하나에 항목 배열이 들어 있는 형식(saved_saved_media 등)과 배열 자체 형식을 모두 받는다"""
    if isinstance(obj, list):
        return obj
    for v in obj.values():
        if isinstance(v, list):
            return v
    return []


def norm(url):
    return URL_RE.match(url).group(0).rstrip("/").replace("://instagram", "://www.instagram") + "/"


def import_export(folder):
    d = load()
    have = {p["url"]: p for p in d["posts"]}
    added = 0
    files = sorted(Path(folder).rglob("*.json"))
    posts_f = [f for f in files if "saved_posts" in f.name]
    coll_f = [f for f in files if "saved_collections" in f.name]
    if not posts_f and not coll_f:
        sys.exit(f"{folder}에서 saved_posts.json / saved_collections.json을 찾지 못했습니다.")

    for f in posts_f:
        for it in entries(json.loads(f.read_text("utf-8"))):
            for href, ts, _ in links_in(it):
                url = norm(href)
                if url not in have:
                    have[url] = {"url": url, "author": it.get("title", ""), "saved": day(ts), "collection": "", "cat": ""}
                    added += 1

    for f in coll_f:
        current = ""
        for it in entries(json.loads(f.read_text("utf-8"))):
            found = links_in(it)
            if not found:  # 링크 없는 항목은 컬렉션 이름 머리줄
                names = [v.get("value") for v in (it.get("string_map_data") or {}).values() if isinstance(v, dict) and v.get("value")]
                current = names[0] if names else it.get("title", current)
                continue
            for href, ts, author in found:
                url = norm(href)
                p = have.get(url)
                if not p:
                    p = have[url] = {"url": url, "author": author or it.get("title", ""), "saved": day(ts), "collection": "", "cat": ""}
                    added += 1
                if current and not p["collection"]:
                    p["collection"] = current

    d["posts"] = sorted(have.values(), key=lambda p: p["saved"], reverse=True)
    DATA.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", "utf-8")
    return added, len(d["posts"])


def cat_of(p, d):
    return p.get("cat") or d["authors"].get(p["author"]) or d["collect"].get(p.get("collection", "")) or "미분류"


def build():
    d = load()
    groups = {}
    for p in d["posts"]:
        groups.setdefault(cat_of(p, d), []).append(p)
    order = [c for c in d["cats"] if c in groups] + sorted(c for c in groups if c not in d["cats"])
    tabs = '<button class="is-on" data-c="">전체 <small>{}</small></button>'.format(len(d["posts"])) + "".join(
        f'<button data-c="{e(c)}">{e(c)} <small>{len(groups[c])}</small></button>' for c in order)
    items = "".join(
        f'<li data-c="{e(c)}"><a href="{e(p["url"])}" target="_blank" rel="noopener noreferrer">'
        f'<b>@{e(p["author"] or "알 수 없음")}</b><span>{e(p["saved"])}</span></a></li>'
        for c in order for p in groups[c]) or "<li>아직 모은 게시물이 없습니다.</li>"

    css = """<style>
.ig-wrap{max-width:860px;margin:0 auto;padding:32px 16px 80px}
.ig-wrap h1{font-family:var(--font-display);font-size:clamp(1.6rem,4vw,2.2rem);margin:.2em 0 .3em}
.ig-lead,.ig-small{color:var(--muted);line-height:1.7}
.ig-small{font-size:.85rem}
.ig-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0}
.ig-tabs button{font:inherit;font-size:.9rem;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:999px;padding:6px 14px;cursor:pointer}
.ig-tabs button.is-on{border-color:var(--accent);color:var(--accent)}
.ig-tabs small{font-family:var(--font-mono);color:var(--muted)}
.ig-list{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.ig-list a{display:flex;justify-content:space-between;gap:10px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;color:var(--text);text-decoration:none}
.ig-list a:hover{border-color:var(--accent)}
.ig-list b{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ig-list span{font-family:var(--font-mono);font-size:.78rem;color:var(--muted);flex:none}
.ig-list [hidden]{display:none}
</style>"""
    body = f"""
<main class="ig-wrap">
  <p class="ig-small">LOUNGE · 인스타 저장함</p>
  <h1>인스타그램에 저장해 둔 게시물</h1>
  <p class="ig-lead">다시 보려고 저장한 게시물을 주제별로 모았습니다. 누르면 인스타그램 원래 게시물이 열립니다.</p>
  <div class="ig-tabs" role="tablist">{tabs}</div>
  <ul class="ig-list">{items}</ul>
  <p class="ig-small">게시물의 저작권은 각 계정에 있으며, 이 페이지에는 링크만 둡니다.</p>
</main>
<script>
(function () {{
  var btns = document.querySelectorAll(".ig-tabs button"), rows = document.querySelectorAll(".ig-list li[data-c]");
  btns.forEach(function (b) {{
    b.addEventListener("click", function () {{
      btns.forEach(function (x) {{ x.classList.toggle("is-on", x === b); }});
      rows.forEach(function (r) {{ r.hidden = !!b.dataset.c && r.dataset.c !== b.dataset.c; }});
    }});
  }});
}})();
</script>
"""
    desc = "인스타그램에 저장해 둔 게시물 링크를 주제별로 모아 둔 페이지"
    page = head("인스타 저장함 | 최승환", desc, f"{SITE}/insta.html", "website").replace("</head>", css + "\n</head>") + body + foot()
    page = page.replace("<!DOCTYPE html>", "<!DOCTYPE html>\n<!-- 인스타 저장함: build_insta.py가 insta_saved.json으로 생성. 직접 고치지 않는다 -->", 1)
    page = page.replace("최승환 · 가이드", "최승환 · 라운지").replace('<a href="/guides.html" aria-current="page">', '<a href="/guides.html">')
    (BASE / "insta.html").write_text(page, "utf-8")
    return {c: len(groups[c]) for c in order}


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "import":
        n, total = import_export(sys.argv[2])
        print(f"새로 {n}건 추가, 모두 {total}건")
    elif sys.argv[1:] == ["--check"]:
        d = load()
        cnt = {}
        for p in d["posts"]:
            cnt[cat_of(p, d)] = cnt.get(cat_of(p, d), 0) + 1
        print(cnt)
    else:
        print("insta.html 생성:", build())
