// 홈이 아닌 모든 페이지 왼쪽 아래에 「뒤로」「홈」 버튼을 띄운다 (motion.js가 불러오고, motion.js 없는 페이지는 직접 연결)
(function () {
  var path = location.pathname;
  if (path === '/' || path === '/index.html' || document.getElementById('page-nav')) return;

  // 사이트 안에서 왔으면 브라우저 뒤로, 바로 들어왔으면 상위 목록으로
  var PARENT = { columns: '/column.html', guides: '/guides.html', practice: '/practice.html', vibe: '/vibe.html', 'changes-2027': '/changes-2027.html' };
  var parent = PARENT[path.split('/')[1]] || '/';
  var fromSite = document.referrer.indexOf(location.origin) === 0 && history.length > 1;

  var css = document.createElement('style');
  css.textContent =
    '#page-nav{position:fixed;top:auto;right:auto;width:auto;height:auto;margin:0;left:calc(12px + env(safe-area-inset-left));bottom:calc(12px + env(safe-area-inset-bottom));z-index:900;display:flex;gap:4px;padding:4px;border-radius:999px;' +
    'background:var(--surface,#fbf6ea);border:1px solid var(--border,#d8c9a8);box-shadow:0 4px 14px rgba(0,0,0,.18)}' +
    '#page-nav>a,#page-nav>button{margin:0;border:0;background:none;cursor:pointer;white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:.3em;min-width:44px;min-height:44px;padding:0 .8em;border-radius:999px;' +
    'color:var(--text,#2b2420);font:500 .8125rem/1 var(--font-body,system-ui,sans-serif);text-decoration:none}' +
    '#page-nav>a:hover,#page-nav>a:focus-visible,#page-nav>button:hover,#page-nav>button:focus-visible{background:color-mix(in srgb,var(--accent,#a74a1a) 14%,transparent);color:var(--accent,#a74a1a)}' +
    '@media (max-width:900px){body:has(#mqb) #page-nav{bottom:calc(84px + env(safe-area-inset-bottom))}}' +
    '@media print{#page-nav{display:none}}';
  document.head.appendChild(css);

  var nav = document.createElement('nav');
  nav.id = 'page-nav';
  nav.setAttribute('aria-label', '페이지 이동');
  nav.innerHTML = '<a href="' + parent + '" id="page-nav-back">← 뒤로</a><a href="/">⌂ 홈</a>';
  document.body.appendChild(nav);

  // 색 변수가 하나라도 없는 페이지는 글자·배경 짝이 어긋나므로 라이트 색 한 벌을 통째로 쓴다
  var LIGHT = { '--surface': '#fbf6ea', '--border': '#d8c9a8', '--text': '#2b2420', '--accent': '#a74a1a' };
  var page = getComputedStyle(nav);
  if (Object.keys(LIGHT).some(function (k) { return !page.getPropertyValue(k).trim(); })) {
    Object.keys(LIGHT).forEach(function (k) { nav.style.setProperty(k, LIGHT[k]); });
  }

  // 공통 헤더가 없는 페이지는 「전체 목차」도 이 자리에 만든다 (목록은 site-drawer.js)
  if (!document.querySelector('#navbar, .site-header')) {
    var link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = '/css/site-drawer.css';
    document.head.appendChild(link);
    var drawer = document.createElement('script');
    drawer.src = '/js/site-drawer.js';
    document.head.appendChild(drawer);
  }

  document.getElementById('page-nav-back').addEventListener('click', function (e) {
    if (fromSite) { e.preventDefault(); history.back(); }
  });
})();
