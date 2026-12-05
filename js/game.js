// 블록 카세트 게임 로직: 블록 생성·배치·줄 지우기·점수·콤보·기록·연출·효과음
(function () {
  'use strict';
  var N = 8;
  var COLORS = ['#f2a33a', '#f2cc4d', '#e2603f', '#a9c46a', '#7fb3c8', '#c9a0dc', '#e98aa0'];
  // [모양, 뽑힐 비중]  # = 칸, | = 줄바꿈
  var BASE = [
    ['#', 1], ['##', 3], ['###', 3], ['####', 2], ['#####', 1],
    ['##|##', 3], ['###|###', 2], ['###|###|###', 1],
    ['##|#.', 3], ['#..|###', 3], ['#..|#..|###', 2],
    ['.#.|###', 2], ['.##|##.', 2], ['#.|.#', 1]
  ];
  var DRAG_GAIN = 1.45; // 폰에서 블록이 손가락보다 빨리 움직이는 배율
  var COMBO_LIFE = 3; // 줄을 못 지우고 이만큼 놓으면 콤보가 끊긴다

  // ── 순수 로직 (node 검사용으로 밖에 내보냄) ──
  function parse(s) {
    var out = [];
    s.split('|').forEach(function (row, r) {
      for (var c = 0; c < row.length; c++) if (row[c] === '#') out.push([r, c]);
    });
    return out;
  }
  function norm(cells) {
    var mr = Math.min.apply(null, cells.map(function (x) { return x[0]; }));
    var mc = Math.min.apply(null, cells.map(function (x) { return x[1]; }));
    return cells.map(function (x) { return [x[0] - mr, x[1] - mc]; })
      .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
  }
  function rotations(cells) {
    var seen = {}, out = [], cur = norm(cells);
    for (var k = 0; k < 4; k++) {
      var key = JSON.stringify(cur);
      if (!seen[key]) { seen[key] = 1; out.push(cur); }
      cur = norm(cur.map(function (x) { return [x[1], -x[0]]; }));
    }
    return out;
  }
  var SHAPES = BASE.map(function (b) { return { w: b[1], rots: rotations(parse(b[0])) }; });
  var TOTAL_W = SHAPES.reduce(function (s, x) { return s + x.w; }, 0);

  function makePiece(cells, color) {
    var h = 0, w = 0;
    cells.forEach(function (x) { h = Math.max(h, x[0] + 1); w = Math.max(w, x[1] + 1); });
    return { cells: cells, h: h, w: w, color: color };
  }
  function randomPiece() {
    var r = Math.random() * TOTAL_W, s = SHAPES[0];
    for (var i = 0; i < SHAPES.length; i++) { r -= SHAPES[i].w; if (r < 0) { s = SHAPES[i]; break; } }
    return makePiece(s.rots[Math.floor(Math.random() * s.rots.length)], Math.floor(Math.random() * COLORS.length));
  }
  function canPlace(board, cells, r0, c0) {
    return cells.every(function (x) {
      var r = r0 + x[0], c = c0 + x[1];
      return r >= 0 && r < N && c >= 0 && c < N && !board[r * N + c];
    });
  }
  function fits(board, cells) {
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (canPlace(board, cells, r, c)) return true;
    return false;
  }
  // 블록을 놓고 꽉 찬 가로·세로줄을 지운 결과
  function applyPlace(board, cells, r0, c0, color) {
    var b = board.slice(), full = {}, lines = 0, cleared = [], rows = [], cols = [];
    cells.forEach(function (x) { b[(r0 + x[0]) * N + c0 + x[1]] = color + 1; });
    for (var r = 0; r < N; r++) {
      var rowFull = true;
      for (var c = 0; c < N; c++) if (!b[r * N + c]) { rowFull = false; break; }
      if (rowFull) { lines++; rows.push(r); for (c = 0; c < N; c++) full[r * N + c] = 1; }
    }
    for (var cc = 0; cc < N; cc++) {
      var colFull = true;
      for (var rr = 0; rr < N; rr++) if (!b[rr * N + cc]) { colFull = false; break; }
      if (colFull) { lines++; cols.push(cc); for (rr = 0; rr < N; rr++) full[rr * N + cc] = 1; }
    }
    Object.keys(full).forEach(function (k) { cleared.push({ i: +k, v: b[k] }); b[k] = 0; });
    return { board: b, lines: lines, rows: rows, cols: cols, cleared: cleared, allClear: lines > 0 && b.every(function (v) { return !v; }) };
  }
  function lineScore(n) { return n <= 4 ? [0, 100, 300, 600, 1000][n] : 1000 + 500 * (n - 4); }
  function pointsFor(cellCount, lines, combo, allClear) {
    return cellCount * 10 + lineScore(lines) * Math.max(1, combo) + (allClear ? 3000 : 0);
  }
  // 놓을 자리가 하나도 없는 세트는 다시 뽑는다
  function newTray(board) {
    var t;
    for (var k = 0; k < 30; k++) {
      t = [randomPiece(), randomPiece(), randomPiece()];
      if (t.some(function (p) { return fits(board, p.cells); })) break;
    }
    return t;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { N: N, parse: parse, rotations: rotations, canPlace: canPlace, fits: fits, applyPlace: applyPlace, pointsFor: pointsFor, newTray: newTray, SHAPES: SHAPES };
    return;
  }

  // ── 화면 ──
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('bc-board'), trayEl = $('bc-tray'), fxEl = $('bc-fx');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cellEls = [], slotEls = [];
  var S = {}; // board, tray, score, combo, miss, newRec
  var busy = false, drag = null;
  var stats = Object.assign({ best: 0, bestCombo: 0, allClears: 0, games: 0 }, readJSON('bc-stats'));

  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function saveStats() { localStorage.setItem('bc-stats', JSON.stringify(stats)); }
  function saveGame() { localStorage.setItem('bc-save', JSON.stringify(S)); }

  for (var i = 0; i < N * N; i++) { var d = document.createElement('div'); d.className = 'cell'; boardEl.appendChild(d); cellEls.push(d); }
  for (i = 0; i < 3; i++) {
    var s = document.createElement('div'); s.className = 'bc-slot'; s.dataset.i = i;
    s.addEventListener('pointerdown', startDrag);
    s.addEventListener('pointermove', moveDrag);
    s.addEventListener('pointerup', endDrag);
    s.addEventListener('pointercancel', endDrag);
    trayEl.appendChild(s); slotEls.push(s);
  }

  function pieceEl(p, size, gap) {
    var el = document.createElement('div');
    el.className = 'bc-piece';
    el.style.gridTemplateColumns = 'repeat(' + p.w + ',' + size + 'px)';
    el.style.gap = gap + 'px';
    var on = {};
    p.cells.forEach(function (x) { on[x[0] * 10 + x[1]] = 1; });
    for (var r = 0; r < p.h; r++) for (var c = 0; c < p.w; c++) {
      var b = document.createElement('i');
      b.style.width = b.style.height = size + 'px';
      if (on[r * 10 + c]) b.style.setProperty('--c', COLORS[p.color]); else b.className = 'x';
      el.appendChild(b);
    }
    return el;
  }

  var pend = {}, gen = 0; // 지워졌지만 아직 깨지는 연출을 기다리는 칸: 칸 번호 → 색
  function paintCell(k) {
    var el = cellEls[k], v = S.board[k] || pend[k];
    el.className = 'cell' + (v ? ' on' : '') + (!S.board[k] && pend[k] ? ' charge' : '');
    if (v) el.style.setProperty('--c', COLORS[v - 1]); else el.style.removeProperty('--c');
  }
  function renderBoard() { for (var k = 0; k < N * N; k++) paintCell(k); }
  function renderTray() {
    var small = Math.min(18, Math.floor((trayEl.clientWidth / 3 - 16) / 5));
    S.tray.forEach(function (p, k) {
      var slot = slotEls[k];
      slot.innerHTML = '';
      slot.classList.remove('dead', 'lifted');
      if (!p) return;
      slot.appendChild(pieceEl(p, small, 2));
      if (!fits(S.board, p.cells)) slot.classList.add('dead');
    });
  }
  function renderHUD(bumped) {
    var sc = $('bc-score');
    sc.textContent = S.score;
    if (bumped && !reduced) { sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump'); }
    $('bc-best').textContent = Math.max(stats.best, S.score);
    var cb = $('bc-combo');
    cb.hidden = S.combo < 2;
    $('bc-combo-n').textContent = '×' + S.combo;
    var life = '';
    for (var k = 0; k < COMBO_LIFE; k++) life += '<i' + (k < COMBO_LIFE - S.miss ? '' : ' class="off"') + '></i>';
    $('bc-combo-life').innerHTML = life;
  }

  // ── 미리보기 ──
  function clearPreview() {
    cellEls.forEach(function (el, k) {
      if (el.classList.contains('ghost') || el.classList.contains('willclear')) paintCell(k);
    });
  }
  function showPreview(p, r0, c0) {
    clearPreview();
    var res = applyPlace(S.board, p.cells, r0, c0, p.color);
    p.cells.forEach(function (x) {
      var el = cellEls[(r0 + x[0]) * N + c0 + x[1]];
      el.classList.add('ghost'); el.style.setProperty('--c', COLORS[p.color]);
    });
    res.cleared.forEach(function (x) {
      var el = cellEls[x.i];
      el.classList.remove('ghost'); el.classList.add('willclear'); el.style.setProperty('--c', COLORS[p.color]);
    });
  }

  // ── 끌어 놓기 ──
  function startDrag(e) {
    var k = +e.currentTarget.dataset.i, p = S.tray[k];
    if (busy || !p || drag) return;
    unlockAudio();
    var r0 = cellEls[0].getBoundingClientRect(), r1 = cellEls[1].getBoundingClientRect();
    var size = r0.width, gap = r1.left - r0.right;
    var el = pieceEl(p, size, gap);
    var wrap = document.createElement('div');
    wrap.className = 'bc-drag'; wrap.appendChild(el);
    document.body.appendChild(wrap);
    var touch = e.pointerType !== 'mouse';
    drag = { k: k, p: p, wrap: wrap, pitch: size + gap, lift: touch, gain: touch ? DRAG_GAIN : 1, sx: e.clientX, sy: e.clientY, r: null, c: null };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add('lifted');
    sfx.pick();
    moveDrag(e);
  }
  function moveDrag(e) {
    if (!drag) return;
    var w = drag.wrap.offsetWidth, h = drag.wrap.offsetHeight;
    // 잡은 지점 기준으로 손가락 이동량의 gain배만큼 움직이고, 손가락에 가리지 않게 위로 띄움
    var x = drag.sx - w / 2 + (e.clientX - drag.sx) * drag.gain;
    var y = (drag.lift ? drag.sy - h - 48 : drag.sy - h / 2) + (e.clientY - drag.sy) * drag.gain;
    drag.wrap.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    var o = cellEls[0].getBoundingClientRect();
    var c = Math.round((x - o.left) / drag.pitch), r = Math.round((y - o.top) / drag.pitch);
    if (canPlace(S.board, drag.p.cells, r, c)) {
      if (r !== drag.r || c !== drag.c) { drag.r = r; drag.c = c; showPreview(drag.p, r, c); }
    } else if (drag.r !== null) { drag.r = drag.c = null; clearPreview(); }
  }
  function endDrag(e) {
    if (!drag) return;
    var d0 = drag; drag = null;
    d0.wrap.remove();
    clearPreview();
    slotEls[d0.k].classList.remove('lifted');
    if (e.type === 'pointerup' && d0.r !== null) place(d0.k, d0.r, d0.c);
  }

  // ── 놓기·점수 ──
  function place(k, r0, c0) {
    var p = S.tray[k];
    var res = applyPlace(S.board, p.cells, r0, c0, p.color);
    S.board = res.board;
    S.tray[k] = null;
    if (res.lines) { S.combo++; S.miss = 0; }
    else if (++S.miss >= COMBO_LIFE) { S.combo = 0; S.miss = 0; }
    var pts = pointsFor(p.cells.length, res.lines, S.combo, res.allClear);
    S.score += pts;
    if (S.combo > stats.bestCombo) stats.bestCombo = S.combo;
    if (S.combo > (S.maxCombo || 0)) S.maxCombo = S.combo;
    if (res.allClear) stats.allClears++;
    renderBoard();
    var placed = p.cells.map(function (x) { return (r0 + x[0]) * N + c0 + x[1]; });
    if (!reduced) placed.forEach(function (idx) {
      if (S.board[idx]) cellEls[idx].animate([{ transform: 'scale(.84)' }, { transform: 'scale(1)' }], { duration: 170, easing: 'cubic-bezier(.2,.8,.3,1)' });
    });
    if (res.lines) celebrate(res, pts, placed); else sfx.place();
    if (S.tray.every(function (x) { return !x; })) S.tray = newTray(S.board);
    renderTray();
    checkRecord();
    renderHUD(true);
    saveStats(); saveGame();
    if (!S.tray.some(function (x) { return x && fits(S.board, x.cells); })) {
      busy = true;
      setTimeout(gameOver, res.lines ? 1200 : 600);
    }
  }
  function checkRecord() {
    if (!S.newRec && stats.best > 0 && S.score > stats.best) {
      S.newRec = true;
      pop('NEW RECORD!', 'big', 0.2, 300);
      setTimeout(sfx.record, 300);
    }
  }

  // ── 연출: 캔버스 파편 엔진 (조각·불꽃·먼지·빛줄기·충격파) ──
  var cv = document.createElement('canvas'), cx = cv.getContext('2d');
  cv.className = 'bc-canvas'; fxEl.appendChild(cv);
  var dpr = 1, W = 0, H = 0, parts = [], running = false, lastT = 0, GRAV = 2200;
  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  sizeCanvas(); window.addEventListener('resize', sizeCanvas);
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  var RGB = COLORS.map(rgb);
  function tint(c, k, a) { // k>0 밝게, k<0 어둡게
    var t = k > 0 ? 255 : 0, m = Math.min(Math.abs(k), 1);
    return 'rgba(' + Math.round(c[0] + (t - c[0]) * m) + ',' + Math.round(c[1] + (t - c[1]) * m) + ',' + Math.round(c[2] + (t - c[2]) * m) + ',' + a + ')';
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function startFx() { if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    var dt = Math.min((now - lastT) / 1000, 0.033); lastT = now;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.t += dt;
      if (p.t >= p.life) { parts.splice(i, 1); continue; }
      DRAW[p.type](p, dt);
    }
    if (parts.length) requestAnimationFrame(tick); else { running = false; cx.clearRect(0, 0, W, H); }
  }
  function fade(p, from) { var f = p.t / p.life; return f < from ? 1 : 1 - (f - from) / (1 - from); }
  var DRAW = {
    shard: function (p, dt) {
      p.vy += GRAV * dt; p.vx *= 0.992; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.flip += p.vf * dt;
      // 세로로 납작해졌다 펴지며 뒤집혀 보이게: 뒤집힌 면은 어둡게, 기울기에 따라 밝기가 바뀜
      var a = fade(p, 0.6), sq = Math.cos(p.flip), back = sq < 0;
      var light = p.shade + 0.28 * Math.sin(p.flip) * (back ? -1 : 1) - (back ? 0.25 : 0);
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(1, Math.max(Math.abs(sq), 0.12));
      cx.beginPath(); cx.moveTo(p.pts[0][0], p.pts[0][1]);
      for (var k = 1; k < p.pts.length; k++) cx.lineTo(p.pts[k][0], p.pts[k][1]);
      cx.closePath();
      cx.fillStyle = tint(p.c, light, a); cx.fill();
      cx.lineWidth = 1; cx.strokeStyle = 'rgba(0,0,0,' + 0.3 * a + ')'; cx.stroke();
      // 블록 겉면이던 변에 반사광
      cx.beginPath(); cx.moveTo(p.pts[0][0], p.pts[0][1]); cx.lineTo(p.pts[1][0], p.pts[1][1]);
      cx.strokeStyle = 'rgba(255,255,255,' + 0.6 * a + ')'; cx.lineWidth = 1.4; cx.stroke();
      cx.restore();
    },
    spark: function (p, dt) {
      p.vy += GRAV * 0.35 * dt; p.vx *= 0.96; p.vy *= 0.96; p.x += p.vx * dt; p.y += p.vy * dt;
      var a = fade(p, 0.3);
      cx.globalCompositeOperation = 'lighter';
      cx.strokeStyle = tint(p.c, 0.65, a); cx.lineWidth = p.w; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); cx.stroke();
      cx.globalCompositeOperation = 'source-over';
    },
    dust: function (p, dt) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      var a = 0.22 * (1 - p.t / p.life);
      var g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, tint(p.c, 0.2, a)); g.addColorStop(1, tint(p.c, 0.2, 0));
      cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.2832); cx.fill();
    },
    beam: function (p) { // 지워지는 줄을 따라 번쩍이는 빛
      var f = p.t / p.life, a = (1 - f) * (1 - f) * 0.85, grow = 1 + f * 0.9;
      var mx = p.x + p.w / 2, my = p.y + p.h / 2, w = p.horiz ? p.w : p.w * grow, h = p.horiz ? p.h * grow : p.h;
      var g = p.horiz ? cx.createLinearGradient(0, my - h / 2, 0, my + h / 2) : cx.createLinearGradient(mx - w / 2, 0, mx + w / 2, 0);
      g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(0.5, 'rgba(255,248,225,' + a + ')'); g.addColorStop(1, 'rgba(255,240,200,0)');
      cx.globalCompositeOperation = 'lighter';
      cx.fillStyle = g; cx.fillRect(mx - w / 2, my - h / 2, w, h);
      cx.globalCompositeOperation = 'source-over';
    },
    ring: function (p) { // 충격파
      var f = p.t / p.life, r = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - f, 3));
      cx.strokeStyle = 'rgba(255,236,190,' + 0.5 * (1 - f) + ')'; cx.lineWidth = 3 * (1 - f) + 0.5;
      cx.beginPath(); cx.arc(p.x, p.y, r, 0, 6.2832); cx.stroke();
    },
    flash: function (p) {
      cx.fillStyle = 'rgba(255,246,220,' + p.a * (1 - p.t / p.life) + ')'; cx.fillRect(0, 0, W, H);
    }
  };
  // 칸 하나를 금 간 자리(가운데 근처 한 점)에서 삼각형 조각으로 쪼개 날린다
  function shatter(r, c, ox, oy, power, many) {
    var s = r.width, x0 = r.left, y0 = r.top, k;
    var mx = x0 + s * rnd(0.35, 0.65), my = y0 + s * rnd(0.35, 0.65), ring = [];
    function edge(ax, ay, bx, by) {
      ring.push([ax, ay]);
      var ts = []; for (var j = 0; j < (many ? 2 : 1); j++) ts.push(rnd(0.2, 0.8));
      ts.sort().forEach(function (t) { ring.push([ax + (bx - ax) * t, ay + (by - ay) * t]); });
    }
    edge(x0, y0, x0 + s, y0); edge(x0 + s, y0, x0 + s, y0 + s); edge(x0 + s, y0 + s, x0, y0 + s); edge(x0, y0 + s, x0, y0);
    for (k = 0; k < ring.length; k++) {
      var a = ring[k], b = ring[(k + 1) % ring.length];
      var gx = (mx + a[0] + b[0]) / 3, gy = (my + a[1] + b[1]) / 3;
      var dx = gx - ox, dy = gy - oy, d = Math.hypot(dx, dy) || 1, sp = rnd(120, 300) * power;
      parts.push({ type: 'shard', t: 0, life: rnd(0.8, 1.3), x: gx, y: gy, c: c,
        pts: [[a[0] - gx, a[1] - gy], [b[0] - gx, b[1] - gy], [mx - gx, my - gy]],
        vx: dx / d * sp + (gx - mx) * 6, vy: dy / d * sp * 0.6 + (gy - my) * 6 - rnd(380, 640),
        rot: 0, vr: rnd(-14, 14), flip: 0, vf: rnd(-12, 12), shade: rnd(-0.18, 0.22) });
    }
    for (k = 0; k < (many ? 3 : 2); k++) {
      var an = rnd(0, 6.2832), v = rnd(250, 650) * power;
      parts.push({ type: 'spark', t: 0, life: rnd(0.25, 0.5), x: x0 + s / 2, y: y0 + s / 2, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 150, w: rnd(1.2, 2.4), c: c });
    }
    parts.push({ type: 'dust', t: 0, life: rnd(0.6, 0.9), x: x0 + s / 2, y: y0 + s / 2, vx: rnd(-20, 20), vy: rnd(-40, -10), r: s * 0.3, vr: s * 0.9, c: c });
  }
  function celebrate(res, pts, placed) {
    var n = res.lines, myGen = gen;
    sfx.clear(n, S.combo);
    if (navigator.vibrate) navigator.vibrate(n > 1 ? [25, 40, 35] : 22);
    // 충격 중심: 방금 놓은 블록의 가운데
    var ox = 0, oy = 0;
    placed.forEach(function (i) { var r = cellEls[i].getBoundingClientRect(); ox += r.left + r.width / 2; oy += r.top + r.height / 2; });
    ox /= placed.length; oy /= placed.length;
    var c0 = cellEls[0].getBoundingClientRect(), pitch = cellEls[1].getBoundingClientRect().left - c0.left;
    if (reduced) {
      res.cleared.forEach(function (x) { paintCell(x.i); });
    } else {
      res.cleared.forEach(function (x) { pend[x.i] = x.v; paintCell(x.i); });
      var power = 1 + Math.min(n - 1, 4) * 0.18 + Math.min(S.combo, 8) * 0.04, many = res.cleared.length <= 24;
      // 놓은 자리에서 가까운 칸부터 차례로 깨진다
      res.cleared.forEach(function (x) {
        var r = cellEls[x.i].getBoundingClientRect();
        var delay = 40 + Math.hypot(r.left + r.width / 2 - ox, r.top + r.height / 2 - oy) / pitch * 32;
        setTimeout(function () {
          if (gen !== myGen) return;
          delete pend[x.i]; paintCell(x.i);
          shatter(cellEls[x.i].getBoundingClientRect(), RGB[x.v - 1], ox, oy, power, many);
          startFx();
        }, delay);
      });
      res.rows.forEach(function (row) {
        var a = cellEls[row * N].getBoundingClientRect(), b = cellEls[row * N + N - 1].getBoundingClientRect();
        parts.push({ type: 'beam', horiz: true, t: 0, life: 0.45, x: a.left - 8, y: a.top, w: b.right - a.left + 16, h: a.height });
      });
      res.cols.forEach(function (col) {
        var a = cellEls[col].getBoundingClientRect(), b = cellEls[(N - 1) * N + col].getBoundingClientRect();
        parts.push({ type: 'beam', horiz: false, t: 0, life: 0.45, x: a.left, y: a.top - 8, w: a.width, h: b.bottom - a.top + 16 });
      });
      parts.push({ type: 'ring', t: 0, life: 0.5, x: ox, y: oy, r0: pitch * 0.4, r1: pitch * (2.5 + n) });
      if (n >= 3 || res.allClear) parts.push({ type: 'flash', t: 0, life: res.allClear ? 0.6 : 0.3, a: res.allClear ? 0.35 : 0.18 });
      startFx();
      shake(Math.min(3 + n * 2.5, 14));
    }
    var t = 0;
    if (n >= 2) { pop(n === 2 ? '더블!' : n === 3 ? '트리플!' : '울트라!', '', 0.38, t); t += 120; }
    if (S.combo >= 2) { pop('COMBO ×' + S.combo, '', 0.52, t); t += 120; }
    pop('+' + pts, 'pts', 0.66, t);
    if (res.allClear) { pop('올 클리어!', 'big', 0.3, 350); setTimeout(sfx.all, 350); }
  }
  function shake(px) {
    boardEl.animate([
      { transform: 'translate(0,0)' },
      { transform: 'translate(' + (-px) + 'px,' + (px / 2) + 'px)' },
      { transform: 'translate(' + px * 0.7 + 'px,' + (-px / 2) + 'px)' },
      { transform: 'translate(' + (-px * 0.4) + 'px,0)' },
      { transform: 'translate(0,0)' }
    ], { duration: 260, easing: 'ease-out' });
  }
  function pop(text, cls, frac, delay) {
    var r = boardEl.getBoundingClientRect();
    var el = document.createElement('div');
    el.className = 'bc-pop ' + cls;
    el.textContent = text;
    el.style.top = (r.top + r.height * frac) + 'px';
    fxEl.appendChild(el);
    el.animate([
      { opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.18 },
      { opacity: 1, transform: 'translate(-50%,-70%) scale(1)', offset: 0.75 },
      { opacity: 0, transform: 'translate(-50%,-95%) scale(1)' }
    ], { duration: reduced ? 900 : 1150, delay: delay, easing: 'ease-out', fill: 'both' }).onfinish = function () { el.remove(); };
  }

  // ── 효과음 (Web Audio로 직접 합성) ──
  var ac = null, muted = localStorage.getItem('bc-mute') === '1';
  function unlockAudio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(f, at, dur, type, vol, f2) {
    if (muted || !ac) return;
    var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(at, dur, vol, freq) {
    if (muted || !ac) return;
    var len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (var k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 2.5);
    var src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(ac.destination); src.start(ac.currentTime + at);
  }
  var sfx = {
    pick: function () { tone(520, 0, 0.05, 'triangle', 0.05); },
    place: function () { tone(190, 0, 0.09, 'triangle', 0.14, 90); },
    clear: function (n, combo) {
      tone(140, 0, 0.18, 'sine', 0.3, 45); // 쿵
      noise(0.03, 0.2 + n * 0.05, 0.55, 2600); noise(0.06, 0.32, 0.35, 900); // 와장창
      var base = 392 * Math.pow(2, Math.min(combo - 1, 8) / 12); // 콤보마다 반음씩 높게
      var steps = [0, 4, 7, 12, 16];
      for (var k = 0; k < Math.min(n + 1, 5); k++) tone(base * Math.pow(2, steps[k] / 12), 0.03 + k * 0.055, 0.16, 'square', 0.045);
    },
    all: function () { [523, 659, 784, 1047, 1319].forEach(function (f, k) { tone(f, k * 0.08, 0.45, 'triangle', 0.08); }); },
    record: function () { tone(1760, 0, 0.07, 'square', 0.05); tone(1760, 0.11, 0.07, 'square', 0.05); tone(2093, 0.22, 0.14, 'square', 0.05); },
    over: function () { tone(330, 0, 0.25, 'triangle', 0.1, 220); tone(220, 0.26, 0.5, 'triangle', 0.1, 110); }
  };
  var soundBtn = $('bc-sound');
  function soundLabel() { soundBtn.textContent = muted ? '🔇' : '🔊'; }
  soundBtn.addEventListener('click', function () {
    muted = !muted; localStorage.setItem('bc-mute', muted ? '1' : '0'); soundLabel(); unlockAudio();
  });
  soundLabel();

  // ── 시작·끝 ──
  function newGame() {
    var b = new Array(N * N).fill(0);
    S = { board: b, tray: newTray(b), score: 0, combo: 0, miss: 0, newRec: false };
    pend = {}; gen++;
    busy = false;
    renderBoard(); renderTray(); renderHUD(false);
    saveGame();
  }
  function gameOver() {
    sfx.over();
    var isNew = S.score > stats.best;
    stats.games++;
    if (isNew) stats.best = S.score;
    saveStats();
    localStorage.removeItem('bc-save');
    $('bc-over-score').textContent = S.score;
    $('bc-over-new').hidden = !isNew || S.score === 0;
    $('st-best').textContent = stats.best;
    $('st-combo').textContent = stats.bestCombo;
    $('st-clear').textContent = stats.allClears;
    $('st-games').textContent = stats.games;
    last = { score: S.score, combo: S.maxCombo || 0 };
    submitted = false;
    $('bc-submit').hidden = S.score === 0;
    $('bc-submit').querySelector('button').disabled = false;
    $('bc-name').value = localStorage.getItem('bc-name') || '';
    $('bc-submit-msg').textContent = '';
    $('bc-rank-over').innerHTML = '';
    loadRank();
    $('bc-over').hidden = false;
    $('bc-again').focus();
  }
  $('bc-again').addEventListener('click', function () { $('bc-over').hidden = true; unlockAudio(); newGame(); });

  // ── 순위표 (방명록과 같은 Supabase, 테이블 game_scores: docs/game/leaderboard.sql) ──
  var SB_URL = 'https://jjuefmevllvyyjywxsno.supabase.co', SB_KEY = 'sb_publishable_Jyj8YIWlwGAJWKMqAQAccA_FC1rA-Kz';
  var last = { score: 0, combo: 0 }, submitted = false;
  function sb(path, opt) {
    opt = opt || {};
    return fetch(SB_URL + '/rest/v1/' + path, { method: opt.method || 'GET', body: opt.body,
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json', Prefer: opt.prefer || '' } });
  }
  function drawRank(ol, rows, myId) {
    ol.innerHTML = '';
    if (!rows.length) { ol.innerHTML = '<li class="empty">아직 기록이 없습니다. 첫 기록을 남겨 보세요.</li>'; return; }
    rows.forEach(function (r, k) {
      var li = document.createElement('li'), b = document.createElement('b'), n = document.createElement('span'), m = document.createElement('em');
      if (r.id === myId) li.className = 'me';
      b.textContent = k + 1; n.textContent = r.name; m.textContent = r.score.toLocaleString();
      li.appendChild(b); li.appendChild(n); li.appendChild(m); ol.appendChild(li);
    });
  }
  function loadRank(myId) {
    return sb('game_scores?select=id,name,score&order=score.desc,created_at.asc&limit=10')
      .then(function (r) { if (!r.ok) throw r; return r.json(); })
      .then(function (rows) { drawRank($('bc-rank'), rows, myId); if (!$('bc-over').hidden || myId) drawRank($('bc-rank-over'), rows, myId); })
      .catch(function () { $('bc-rank').innerHTML = '<li class="empty">순위표를 준비하고 있습니다.</li>'; });
  }
  $('bc-submit').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('bc-name').value.trim().slice(0, 12), btn = this.querySelector('button'), msg = $('bc-submit-msg');
    if (!name || submitted) return;
    localStorage.setItem('bc-name', name);
    btn.disabled = true; msg.textContent = '등록하는 중…';
    sb('game_scores', { method: 'POST', prefer: 'return=representation', body: JSON.stringify({ name: name, score: last.score, best_combo: last.combo }) })
      .then(function (r) { if (!r.ok) throw r; return r.json(); })
      .then(function (rows) {
        submitted = true; $('bc-submit').hidden = true;
        loadRank(rows[0].id);
        return sb('game_scores?select=id&score=gt.' + last.score, { method: 'HEAD', prefer: 'count=exact' });
      })
      .then(function (r) {
        var cr = r.headers.get('content-range'), above = cr ? parseInt(cr.split('/')[1], 10) : NaN;
        msg.textContent = isNaN(above) ? '등록했습니다.' : '등록했습니다. 지금 ' + (above + 1) + '위입니다.';
      })
      .catch(function () { if (!submitted) { btn.disabled = false; msg.textContent = '등록하지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; } });
  });
  loadRank();

  // 하던 판이 있으면 이어서
  var saved = readJSON('bc-save');
  if (Array.isArray(saved.board) && saved.board.length === N * N && Array.isArray(saved.tray)) {
    S = saved;
    renderBoard(); renderTray(); renderHUD(false);
    if (!S.tray.some(function (x) { return x && fits(S.board, x.cells); })) { busy = true; gameOver(); }
  } else newGame();
  window.addEventListener('resize', renderTray);
})();
