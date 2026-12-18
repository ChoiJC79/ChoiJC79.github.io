// 홈 상단 주 메뉴(.nav-primary)를 liquid-glass-js Container 유리 패널로 감싸고, 못 쓰는 환경은 반투명 배경으로 대체
(function () {
  var nav = document.querySelector('#navbar .nav-primary');
  if (!nav) return;

  var gl2 = document.createElement('canvas').getContext('webgl2');
  // 동작 줄이기·투명도 줄이기·대비 높이기 중 하나라도 켜져 있으면 유리 효과를 쓰지 않는다
  var reduce = matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (prefers-contrast: more)').matches;
  var shown = getComputedStyle(nav).display !== 'none'; // 920px 이하에선 메뉴가 숨으므로 무거운 캡처를 하지 않는다
  if (!gl2 || reduce || !shown) { nav.classList.add('glass-fallback'); return; }

  function load(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }

  function start() {
    // 페이지 전체를 한 장의 텍스처로 찍으므로, 그래픽 카드 한도보다 길면 유리를 포기한다
    var max = gl2.getParameter(gl2.MAX_TEXTURE_SIZE);
    if (document.documentElement.scrollHeight > max) { nav.classList.add('glass-fallback'); return; }

    // 셰이더 색칠이 흰색 고정이라 낮추고, 글자 대비는 CSS 막(.nav-glass::after)이 맡는다
    var glass = new Container({ type: 'pill', tintOpacity: 0.15 });
    glass.element.classList.add('nav-glass');
    nav.parentNode.insertBefore(glass.element, nav);
    glass.element.appendChild(nav);
    glass.updateSizeFromDOM();

    // 라이브러리는 캡처가 실패해도 콘솔에만 남기므로, 10초 안에 유리가 안 그려지면 반투명 배경으로 바꾼다
    setTimeout(function () {
      if (glass.webglInitialized) return;
      glass.canvas.remove();
      nav.classList.add('glass-fallback');
    }, 10000);

    // 테마를 바꾸면 찍어 둔 배경이 옛 색이 되므로 다시 찍어 텍스처만 바꾼다
    new MutationObserver(function () {
      var r = glass.gl_refs;
      if (!r.gl) return;
      html2canvas(document.body, {
        scale: 1, useCORS: true, backgroundColor: null,
        ignoreElements: function (el) { return el.classList.contains('glass-container'); }
      }).then(function (shot) {
        r.gl.bindTexture(r.gl.TEXTURE_2D, r.texture);
        r.gl.texImage2D(r.gl.TEXTURE_2D, 0, r.gl.RGBA, r.gl.RGBA, r.gl.UNSIGNED_BYTE, shot);
        r.gl.uniform2f(r.textureSizeLoc, shot.width, shot.height);
        glass.render();
      });
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  // 글꼴·사진이 다 들어온 뒤 찍어야 유리에 비치는 배경이 실제 화면과 맞는다
  window.addEventListener('load', function () {
    // 원래 html2canvas 1.4.1은 이 사이트의 color-mix() 색을 못 읽어 캡처가 멈춘다. 그래서 같은 사용법의 html2canvas-pro를 쓴다
    load('https://cdn.jsdelivr.net/npm/html2canvas-pro@2.6.7/dist/html2canvas-pro.min.js')
      .then(function () { return load('/js/vendor/liquid-glass-container.js'); })
      .then(start)
      .catch(function () { nav.classList.add('glass-fallback'); });
  });
})();
