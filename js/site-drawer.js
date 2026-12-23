// 사이트 전체 목차 서랍: 홈(#navbar)·서브페이지(.site-header) 헤더, 헤더 없는 페이지는 왼쪽 아래 버튼(#page-nav)에 「전체 목차」 버튼과 목록을 만든다. 목록은 이 파일 한 곳에서만 고친다
(function () {
  var ROWS = [
    ['A면 · 일과 연구', [
      ['/about.html', '소개'], ['/research.html', '연구·분석'], ['/column.html', '칼럼'],
      ['/council.html', '시의회 분석'], ['/minseon9.html', '민선9기'], ['/work.html', '업무노트'], ['/vibe.html', '바이브 코딩 과정'],
      ['/retire.html', '퇴직이후'], ['/schedule.html', '일정'],
      ['https://integrated-care-national-dashboard.xgfox54.chatgpt.site/', '복지FIND'],
      ['/construction_registration.html', '건설업 등록기준'], ['/%EC%A0%9C%EC%B2%9C%EC%8B%9C_%EB%8B%B4%EB%8B%B9%EB%B6%80%EC%84%9C%EC%B0%BE%EA%B8%B0.html', '담당부서 찾기'],
      ['https://gonggong-ax-sillok.pages.dev/#/family', '공공AX'], ['/ai-archive.html', 'AI 기록']]],
    ['B면 · 삶과 도구', [
      ['/local.html', '제천 소개'], ['/tour.html', '바이크·여행'], ['/whisky.html', '위스키'], ['/jisikinside.html', '지식 노트'],
      ['/guides.html', 'AI 가이드'], ['/guestbook.html', '방명록'], ['/career-compass.html', '진로 나침반'],
      ['/flights.html', '항공권 검색'], ['/game.html', '블록 카세트'], ['/leaflet.html', '리플릿 제작기'], ['/saju-roast.html', '매운맛 AI 사주'], ['/webcam.html', '세계 라이브 웹캠']]],
    ['가족 학습 · 보관함', [
      ['/yeonwoo_suneung_roadmap.html', '연우 로드맵'], ['/yeonwoo_suneung_map.html', '연우 출제지도'],
      ['/yeonwoo_ebs_winter_2028.html', 'EBS 겨울 설명회'], ['/yeonwoo_hakpyeong.html', '연우 학평 대비'],
      ['/yeonwoo_admission_talk.html', '연우 설명회 정리'], ['/yeonwoo_career_prep.html', '연우 진로 준비'],
      ['/yeonwoo_career_guide.html', '연우 진로·학업'], ['/uirim-final-notes.html', '의림여중 기말노트']]]
  ];

  var header = document.getElementById('navbar') || document.querySelector('.site-header') || document.getElementById('page-nav');
  if (!header) return;

  // 버튼: 홈은 HTML에 이미 있고, 서브페이지는 테마 버튼 앞에 만든다
  var btn = header.querySelector('.nav-drawer-btn');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-drawer-btn';
    btn.textContent = '전체 목차';
    var theme = header.querySelector('#theme-toggle, #theme-btn, .theme-btn');
    if (theme) theme.parentNode.insertBefore(btn, theme); else header.appendChild(btn);
  }
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'site-drawer');

  var drawer = document.createElement('div');
  drawer.className = 'tm';
  drawer.id = 'site-drawer';
  drawer.setAttribute('role', 'navigation');
  drawer.setAttribute('aria-label', '전체 사이트 메뉴');
  var here = location.pathname;
  drawer.innerHTML = '<div class="tm-inner">' + ROWS.map(function (row) {
    return '<div class="tm-row"><span class="tm-k">' + row[0] + '</span>' + row[1].map(function (l) {
      var ext = /^https?:/.test(l[0]);
      return '<a href="' + l[0] + '"' + (ext ? ' target="_blank" rel="noopener"' : '') +
        (l[0] === here ? ' aria-current="page"' : '') + '>' + l[1] + '</a>';
    }).join('') + '</div>';
  }).join('') + '</div>';
  header.appendChild(drawer);

  function sync(open) {
    header.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  }
  btn.addEventListener('click', function () { sync(!header.classList.contains('open')); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header.classList.contains('open')) { sync(false); btn.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (header.classList.contains('open') && !header.contains(e.target)) sync(false);
  });
})();
