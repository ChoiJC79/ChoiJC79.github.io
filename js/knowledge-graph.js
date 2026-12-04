// 지식 탭(지식인사이드·나쁜질문) 상단 3D 옵시디언 맥락 성운 그래프와 백링크·심층 카드 렌더러
(function () {
  "use strict";

  var PALETTE = {
    "--amber": "#f2a33a",
    "--accent": "#e67848",
    "--purple": "#c9a0dc",
    "--lake": "#7fb3c8",
    "--green": "#a9c46a",
    "--muted": "#b3a28a"
  };

  var SPEAKER_ALIASES = {
    "찰스세환": "샤를세환",
    "정프로": "정영진",
    "로만 얌폴스키": "로먼 얌폴스키"
  };

  var CONCEPT_CLUSTERS = [
    { name: "연금·노후설계", re: /연금|기초연금|국민연금|퇴직연금|노후|은퇴|수급|IRP|ISA/i },
    { name: "배당·ETF·자산배분", re: /배당|ETF|인덱스|포트폴리오|인컴|밸류업|분산투자|복리/i },
    { name: "금리·환율·국가부채", re: /금리|국채|채권|환율|달러|인플레이션|물가|재정적자|부채|화폐|통화/i },
    { name: "부동산·주거", re: /부동산|아파트|재건축|집값|전세|월세|주상복합|주거/i },
    { name: "반도체·빅테크·증시", re: /반도체|엔비디아|HBM|TSMC|코스피|나스닥|빅테크|젠슨\s*황|삼성전자|하이닉스/i },
    { name: "AI전환·초지능·일의미래", re: /초지능|AI\s*안전|인공지능|에이전트|AX|일자리|자동화|리스킬링|코딩/i },
    { name: "미중경쟁·중국·대만", re: /중국|대만|시진핑|미중|직구|제조업|스페셜티/i },
    { name: "전쟁·지정학·안보", re: /러시아|우크라이나|푸틴|나토|중동|이란|걸프|전쟁|유럽\s*경제|프랑스|독일|영국/i },
    { name: "북한·K방산·군사", re: /북한|김정은|핵|방산|자주포|드론|군사|미군|특전사/i },
    { name: "수면·뇌·혈관·장수", re: /수면|불면|침구|치매|뇌졸중|혈관|콜레스테롤|염증|노화|사후세계/i },
    { name: "영양·호르몬·신체관리", re: /영양제|비타민|오메가|루테인|호르몬|탈모|위고비|지방간|근육/i },
    { name: "우울·번아웃·습관심리", re: /우울|번아웃|스트레스|습관|결정장애|자존감|말습관|인간관계|손절/i },
    { name: "양육·교육·청년세대", re: /양육|아들|부모|자식|스마트폰|유튜브\s*자녀|입시|학벌|청년|2030|자퇴|학교/i },
    { name: "종교·사이비·인문예술", re: /사이비|신흥종교|종교|성당|기독교|미술|오디세이|취향|안목/i }
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function hexToRgba(hex, a) {
    var h = (hex || "#f2a33a").replace("#", "");
    var r = parseInt(h.slice(0, 2), 16) || 242;
    var g = parseInt(h.slice(2, 4), 16) || 163;
    var b = parseInt(h.slice(4, 6), 16) || 58;
    return "rgba(" + r + "," + g + "," + b + "," + a.toFixed(3) + ")";
  }

  function hashStr(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h;
  }

  function extractSpeakers(v) {
    var names = [];
    var raw = String(v.guest || "");
    raw.split(/[·,\/]/).forEach(function (seg) {
      var clean = seg.replace(/\(.*?\)/g, " ").trim();
      if (!clean) return;
      // 영문 성명 포함(래리 윌리엄스, 로먼 얌폴스키 등) 또는 직함 앞 한글 성명 추출
      var mKorTitle = /^([가-힣]{2,6})\s+(?:교수|박사|소장|대표|작가|의장|장군|센터장|부장|에디터|변호사|원장|기자|특파원|유튜버|화백|감독|목사|신부|스님|피유장|화학자|뇌과학자)/.exec(clean);
      if (mKorTitle) {
        names.push(mKorTitle[1]);
        return;
      }
      var mTwoWord = /^([가-힣]{2,4}\s[가-힣]{2,5})/.exec(clean);
      if (mTwoWord && /윌리엄스|얌폴스키|다나/.test(mTwoWord[1])) {
        names.push(mTwoWord[1]);
        return;
      }
      var mFirst = /^([가-힣A-Za-z]{2,8})/.exec(clean);
      if (mFirst && !/^(출연자|진행자|패널|익명|전문가)$/.test(mFirst[1])) {
        names.push(mFirst[1]);
      }
    });
    var norm = [];
    names.forEach(function (n) {
      var k = SPEAKER_ALIASES[n] || n;
      if (k.length >= 2 && norm.indexOf(k) < 0) norm.push(k);
    });
    return norm;
  }

  function extractConcepts(v) {
    var blob = [v.title, v.one_line, (v.keywords || []).join(" ")].join(" ");
    var out = [];
    CONCEPT_CLUSTERS.forEach(function (c) {
      if (c.re.test(blob)) out.push(c.name);
    });
    return out;
  }

  function normKw(k) {
    return String(k || "").replace(/[\s·\-()]/g, "").toLowerCase();
  }

  function buildKnowledgeModel(videos, colorMap) {
    var maxDate = "";
    videos.forEach(function (v) { if (v.date && v.date > maxDate) maxDate = v.date; });

    function isRecentVideo(v) {
      if (v.added_on || v.sections) return true;
      if (!maxDate || !v.date) return false;
      var dy = parseInt(maxDate.slice(0, 4), 10) - parseInt(v.date.slice(0, 4), 10);
      var dm = parseInt(maxDate.slice(4, 6), 10) - parseInt(v.date.slice(4, 6), 10);
      var dd = parseInt(maxDate.slice(6, 8), 10) - parseInt(v.date.slice(6, 8), 10);
      return (dy * 365 + dm * 30 + dd) <= 6;
    }

    var catCounts = {};
    var vMeta = {};
    videos.forEach(function (v) {
      catCounts[v.category] = (catCounts[v.category] || 0) + 1;
      vMeta[v.id] = {
        speakers: extractSpeakers(v),
        concepts: extractConcepts(v),
        kwNorm: (v.keywords || []).map(normKw).filter(Boolean),
        kwRaw: v.keywords || [],
        isNew: isRecentVideo(v)
      };
    });

    var cats = Object.keys(catCounts).sort(function (a, b) { return catCounts[b] - catCounts[a]; });
    var nodes = [];
    var nodeMap = {};

    cats.forEach(function (c) {
      var cssVar = colorMap[c] || "--amber";
      var hex = PALETTE[cssVar] || "#f2a33a";
      var hn = {
        id: "hub:" + c,
        kind: "hub",
        category: c,
        label: c,
        shortLabel: c,
        count: catCounts[c],
        color: hex,
        isNew: false
      };
      nodes.push(hn);
      nodeMap[hn.id] = hn;
    });

    var maxViews = Math.max.apply(null, videos.map(function (v) { return v.views || 1; }).concat([1]));
    videos.forEach(function (v) {
      var cssVar = colorMap[v.category] || "--amber";
      var hex = PALETTE[cssVar] || "#f2a33a";
      var m = vMeta[v.id];
      var shortT = v.title.replace(/ㅣ.*$|\|.*$|\(.*?\)\s*$/g, "").replace(/^["“']|["”']$/g, "").trim();
      if (shortT.length > 16) shortT = shortT.slice(0, 16) + "…";
      var vn = {
        id: v.id,
        kind: "video",
        video: v,
        category: v.category,
        label: v.title,
        shortLabel: shortT,
        speakers: m.speakers,
        concepts: m.concepts,
        color: hex,
        viewRatio: Math.sqrt((v.views || 0) / maxViews),
        isNew: m.isNew
      };
      nodes.push(vn);
      nodeMap[vn.id] = vn;
    });

    // 영상 간 맥락 점수 계산
    var pairCandidates = [];
    for (var i = 0; i < videos.length; i++) {
      for (var j = i + 1; j < videos.length; j++) {
        var a = videos[i], b = videos[j];
        var ma = vMeta[a.id], mb = vMeta[b.id];
        var sharedSp = ma.speakers.filter(function (s) { return mb.speakers.indexOf(s) >= 0; });
        if (sharedSp.length > 0) {
          pairCandidates.push({
            source: a.id, target: b.id, type: "speaker",
            score: 12 + sharedSp.length * 3,
            reason: "동일 연사 · " + sharedSp.join("·")
          });
          continue;
        }
        var sharedKw = [];
        ma.kwNorm.forEach(function (kn, idx) {
          if (kn.length >= 2 && mb.kwNorm.indexOf(kn) >= 0) sharedKw.push(ma.kwRaw[idx]);
        });
        var sharedCon = ma.concepts.filter(function (c) { return mb.concepts.indexOf(c) >= 0; });
        var score = sharedKw.length * 4.2 + sharedCon.length * 2.4 + (a.category === b.category ? 0.4 : 0.8);
        if (score >= 4.2) {
          var why = sharedKw.length > 0
            ? ("공통 키워드 · " + sharedKw.slice(0, 2).join("·"))
            : ("맥락 연결 · " + sharedCon.slice(0, 2).join("·"));
          pairCandidates.push({
            source: a.id, target: b.id, type: "topic",
            score: score,
            reason: why
          });
        }
      }
    }

    pairCandidates.sort(function (x, y) { return y.score - x.score; });

    var edges = [];
    var topicDegree = {};
    var backlinks = {};
    videos.forEach(function (v) { backlinks[v.id] = []; });

    pairCandidates.forEach(function (e) {
      if (e.type === "speaker") {
        edges.push(e);
        backlinks[e.source].push({ id: e.target, type: e.type, reason: e.reason, score: e.score });
        backlinks[e.target].push({ id: e.source, type: e.type, reason: e.reason, score: e.score });
      } else {
        var da = topicDegree[e.source] || 0;
        var db = topicDegree[e.target] || 0;
        if (da < 3 && db < 3) {
          topicDegree[e.source] = da + 1;
          topicDegree[e.target] = db + 1;
          edges.push(e);
          backlinks[e.source].push({ id: e.target, type: e.type, reason: e.reason, score: e.score });
          backlinks[e.target].push({ id: e.source, type: e.type, reason: e.reason, score: e.score });
        }
      }
    });

    // 혹시 연결선이 0개인 노드는 같은 분야 최신·인기 영상과 최소 1개 맥락 연결
    videos.forEach(function (v) {
      if (backlinks[v.id].length === 0) {
        var sib = videos.find(function (o) { return o.id !== v.id && o.category === v.category; });
        if (sib) {
          var fallback = { source: v.id, target: sib.id, type: "topic", score: 2, reason: "같은 분야 · " + v.category };
          edges.push(fallback);
          backlinks[v.id].push({ id: sib.id, type: "topic", reason: fallback.reason, score: 2 });
          backlinks[sib.id].push({ id: v.id, type: "topic", reason: fallback.reason, score: 2 });
        }
      }
      edges.push({ source: v.id, target: "hub:" + v.category, type: "hub", score: 1, reason: v.category });
    });

    // 키워드 태그 노드: 영상 → #태그, 같은 영상에 함께 나온 태그끼리 연결
    videos.forEach(function (v) {
      var tids = [];
      (v.keywords || []).forEach(function (k) {
        var key = normKw(k);
        if (!key) return;
        var tid = "tag:" + key;
        if (!nodeMap[tid]) {
          var tn = { id: tid, kind: "tag", label: "#" + k, shortLabel: "#" + k, category: v.category, color: "#c9a0dc", count: 0, isNew: false, vids: [] };
          nodes.push(tn);
          nodeMap[tid] = tn;
        }
        nodeMap[tid].count++;
        nodeMap[tid].vids.push(v);
        if (vMeta[v.id].isNew) nodeMap[tid].isNew = true;
        edges.push({ source: v.id, target: tid, type: "tag", score: 1, reason: "#" + k });
        tids.push(tid);
      });
      tids.forEach(function (t, i) {
        tids.slice(i + 1, i + 3).forEach(function (u) { edges.push({ source: t, target: u, type: "tag_link", score: 0.6, reason: "함께 나온 태그" }); });
      });
    });

    Object.keys(backlinks).forEach(function (id) {
      backlinks[id].sort(function (a, b) { return b.score - a.score; });
    });

    return { nodes: nodes, nodeMap: nodeMap, edges: edges, backlinks: backlinks, cats: cats };
  }

  // ── 3D 구면 힘 배치(Spherical Force Layout) ──
  function layout3D(model) {
    var pos = {};
    var hubs = model.nodes.filter(function (n) { return n.kind === "hub"; });
    var golden = Math.PI * (3 - Math.sqrt(5));

    hubs.forEach(function (h, i) {
      var y = hubs.length === 1 ? 0 : 1 - (i / (hubs.length - 1)) * 1.45 - 0.14;
      var r = Math.sqrt(Math.max(0.12, 1 - y * y));
      var theta = golden * i * 2.2;
      var R = 245;
      pos[h.id] = {
        x: Math.cos(theta) * r * R * 1.28,
        y: y * R * 0.72,
        z: Math.sin(theta) * r * R,
        vx: 0, vy: 0, vz: 0
      };
    });

    model.nodes.forEach(function (n) {
      if (n.kind === "hub") return;
      var hp = pos["hub:" + n.category] || { x: 0, y: 0, z: 0 };
      var hs = hashStr(n.id);
      var jx = ((hs & 0xff) / 255 - 0.5) * 175;
      var jy = (((hs >>> 8) & 0xff) / 255 - 0.5) * 140;
      var jz = (((hs >>> 16) & 0xff) / 255 - 0.5) * 175;
      pos[n.id] = { x: hp.x + jx, y: hp.y + jy, z: hp.z + jz, vx: 0, vy: 0, vz: 0 };
    });

    var N = model.nodes;
    for (var iter = 0; iter < 360; iter++) {
      var alpha = 1 - iter / 380;
      for (var i = 0; i < N.length; i++) {
        var pi = pos[N[i].id];
        for (var j = i + 1; j < N.length; j++) {
          var pj = pos[N[j].id];
          var dx = pj.x - pi.x, dy = pj.y - pi.y, dz = pj.z - pi.z;
          var d2 = dx * dx + dy * dy + dz * dz + 1;
          var d = Math.sqrt(d2);
          var rep = (N[i].kind === "hub" && N[j].kind === "hub") ? 13500 : 4200;
          var f = (rep / Math.max(d2, 320)) * alpha / d;
          pi.vx -= dx * f; pi.vy -= dy * f; pi.vz -= dz * f;
          pj.vx += dx * f; pj.vy += dy * f; pj.vz += dz * f;
        }
      }
      model.edges.forEach(function (e) {
        var pa = pos[e.source], pb = pos[e.target];
        if (!pa || !pb) return;
        var dx = pb.x - pa.x, dy = pb.y - pa.y, dz = pb.z - pa.z;
        var d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        var rest = e.type === "speaker" ? 76 : (e.type === "topic" ? 132 : 112);
        var k = e.type === "speaker" ? 0.07 : (e.type === "topic" ? 0.034 : 0.03);
        var f = (d - rest) * k * alpha / d;
        pa.vx += dx * f; pa.vy += dy * f; pa.vz += dz * f;
        pb.vx -= dx * f; pb.vy -= dy * f; pb.vz -= dz * f;
      });
      N.forEach(function (n) {
        var p = pos[n.id];
        p.vx += -p.x * 0.0065 * alpha;
        p.vy += -p.y * 0.011 * alpha;
        p.vz += -p.z * 0.0075 * alpha;
        p.vx *= 0.58; p.vy *= 0.58; p.vz *= 0.58;
        p.x += p.vx; p.y += p.vy; p.z += p.vz;
      });
    }
    return pos;
  }

  function initThemeToggle() {
    var saved = localStorage.getItem("choijc-theme") || "dark";
    document.documentElement.setAttribute("data-theme", saved);
    var btn = document.getElementById("kn-theme-btn");
    if (!btn) return;
    function syncLabel() {
      var cur = document.documentElement.getAttribute("data-theme") || "dark";
      btn.textContent = cur === "dark" ? "\u2600 라이트" : "\u263e 다크";
    }
    syncLabel();
    btn.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") || "dark";
      var next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("choijc-theme", next);
      syncLabel();
    });
  }

  function jumpToVideoCard(vid) {
    if (window.KG_OPEN_CARD) return window.KG_OPEN_CARD(vid); // 카드 격자 페이지는 요약 창으로 연다
    var el = document.getElementById("v-" + vid);
    if (!el) return;
    el.style.opacity = "";
    el.style.transform = "";
    var det = el.querySelector("details");
    if (det) det.open = true;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.add("flash-focus");
    setTimeout(function () { el.classList.remove("flash-focus"); }, 1600);
  }

  function init(opts) {
    initThemeToggle();
    var videos = opts.videos || [];
    var colorMap = opts.colorMap || {};
    var model = buildKnowledgeModel(videos, colorMap);
    var pos3D = layout3D(model);

    var stage = document.getElementById("kg-stage");
    var canvas = document.getElementById("kg-canvas");
    var insp = document.getElementById("kg-inspector");
    var statsEl = document.getElementById("kg-stats");
    if (!canvas || !stage) return { model: model };

    var ctxEdgeCount = model.edges.filter(function (e) { return e.type !== "hub"; }).length;
    var newCount = model.nodes.filter(function (n) { return n.kind === "video" && n.isNew; }).length;
    if (statsEl) {
      statsEl.textContent = "노트 " + videos.length + "개 · 맥락 연결 " + ctxEdgeCount + "선" +
        (newCount ? " · 심층·최신 노트 " + newCount + "편" : "");
    }

    // 배경 우주 먼지 별 85개
    var dust = [];
    for (var di = 0; di < 85; di++) {
      var dh = hashStr("dust-" + di);
      dust.push({
        x: ((dh & 0x3ff) / 1023 - 0.5) * 900,
        y: (((dh >>> 10) & 0x3ff) / 1023 - 0.5) * 620,
        z: (((dh >>> 20) & 0x3ff) / 1023 - 0.5) * 700,
        r: 0.6 + ((dh & 7) / 7) * 0.9,
        phase: (dh % 628) / 100
      });
    }

    // 노드별 고유 반짝임 위상·속도·차수 계산
    var deg = {};
    model.edges.forEach(function (e) {
      if (e.type === "hub") return;
      deg[e.source] = (deg[e.source] || 0) + 1;
      deg[e.target] = (deg[e.target] || 0) + 1;
    });
    model.nodes.forEach(function (n) {
      var h = hashStr(n.id);
      n.phase = (h % 628) / 100;
      n.freq = 0.0018 + ((h >>> 8) % 100) * 0.000018;
      n.degree = deg[n.id] || 0;
      n.baseR = n.kind === "hub"
        ? (9.5 + Math.sqrt(n.count) * 1.15)
        : n.kind === "tag" ? (n.count < 2 ? 1.6 : 2.2 + Math.min(3.4, Math.sqrt(n.count) * 1.0))
        : (3.8 + n.viewRatio * 3.0 + Math.min(2.6, n.degree * 0.45));
    });

    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var cam = { yaw: 0.35, pitch: 0.18, zoom: 0.86, panX: 0, panY: 0 };
    // 자동 회전 중에만 더하는 움직임: 기울기 흔들림, 확대·축소 맥동(사용자 조작값 cam은 그대로 둔다)
    var live = { pitch: 0, zoom: 1 };
    var autoSpin = !reduceMotion;
    var filterMode = "all"; // "all" | "new"
    var searchQuery = "";
    var activeCategory = "";
    var hoverId = null;
    var selectedId = null;
    var pointerInside = false;
    var isVisible = true;
    var screenPts = {};

    function resizeCanvas() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = stage.clientWidth || 800;
      var h = stage.clientHeight || 460;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas._w = w;
      canvas._h = h;
      canvas._dpr = dpr;
      // 모바일 폭에서는 기본 줌을 살짝 줄여 전체 성운이 다 들어오게 한다
      if (w < 560 && cam.zoom === 0.86) cam.zoom = 0.7;
    }
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        isVisible = entries[0].isIntersecting;
      }).observe(stage);
    }

    function project3D(p, w, h) {
      var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
      var cp = Math.cos(cam.pitch + live.pitch), sp = Math.sin(cam.pitch + live.pitch);
      var x1 = p.x * cy + p.z * sy;
      var z1 = -p.x * sy + p.z * cy;
      var y2 = p.y * cp - z1 * sp;
      var z2 = p.y * sp + z1 * cp;
      var fov = 780;
      var sc = (fov / Math.max(160, fov - z2)) * cam.zoom * live.zoom;
      return {
        x: w * 0.5 + cam.panX + x1 * sc,
        y: h * 0.5 + cam.panY + y2 * sc,
        z: z2,
        sc: sc,
        depth: Math.max(0, Math.min(1, (z2 + 280) / 560))
      };
    }

    function renderInspector() {
      if (!insp) return;
      if (!selectedId || !model.nodeMap[selectedId]) {
        insp.innerHTML =
          '<div class="kg-insp-empty">' +
            '<span>별(노드)을 클릭하면 기존 자료와 새로 올라온 자료가 어떤 맥락으로 이어지는지 여기에 펼쳐집니다. 드래그하면 3D 성운을 회전할 수 있습니다.</span>' +
          '</div>';
        return;
      }
      var node = model.nodeMap[selectedId];
      if (node.kind === "hub") {
        var catVids = videos.filter(function (v) { return v.category === node.category; }).slice(0, 6);
        insp.innerHTML =
          '<div class="kg-insp-top">' +
            '<div>' +
              '<div class="kg-insp-kicker">분야 허브 성운 · ' + node.count + '편 연결</div>' +
              '<h3 class="kg-insp-title">' + esc(node.category) + '</h3>' +
            '</div>' +
            '<button type="button" class="kg-insp-jump" data-filter-cat="' + esc(node.category) + '">이 분야 노트만 아래에 모아서 보기 ↓</button>' +
          '</div>' +
          '<div class="kg-insp-links-label" style="margin-top:0.75rem">소속 주요 노트</div>' +
          '<div class="kg-insp-links">' +
            catVids.map(function (v) {
              return '<button type="button" class="kg-link-card" data-focus-id="' + esc(v.id) + '">' +
                '<span class="kg-link-why">' + esc(v.date ? v.date.slice(0, 4) + "." + v.date.slice(4, 6) + "." + v.date.slice(6) : "") + (v.sections ? " · 심층" : "") + '</span>' +
                '<span class="kg-link-t">' + esc(v.title) + '</span>' +
              '</button>';
            }).join("") +
          '</div>';
        return;
      }
      if (node.kind === "tag") {
        insp.innerHTML =
          '<div class="kg-insp-top"><div>' +
            '<div class="kg-insp-kicker">태그 · 관련 노트 ' + node.vids.length + '편</div>' +
            '<h3 class="kg-insp-title">' + esc(node.label) + '</h3>' +
          '</div></div>' +
          '<div class="kg-insp-links-label" style="margin-top:0.75rem">이 태그가 붙은 노트</div>' +
          '<div class="kg-insp-links">' +
            node.vids.slice(0, 8).map(function (v) {
              return '<button type="button" class="kg-link-card" data-focus-id="' + esc(v.id) + '">' +
                '<span class="kg-link-why">' + esc(v.category || "") + '</span>' +
                '<span class="kg-link-t">' + esc(v.title) + '</span>' +
              '</button>';
            }).join("") +
          '</div>';
        return;
      }

      var v = node.video;
      var bl = (model.backlinks[v.id] || []).slice(0, 6);
      var dStr = v.date ? (v.date.slice(0, 4) + "." + v.date.slice(4, 6) + "." + v.date.slice(6)) : "";
      insp.innerHTML =
        '<div class="kg-insp-top">' +
          '<div style="min-width:0;flex:1">' +
            '<div class="kg-insp-kicker">' + esc(v.category) + ' · ' + dStr + (node.isNew ? ' · 최근 심층 노트' : '') + '</div>' +
            '<h3 class="kg-insp-title">' + esc(v.title) + '</h3>' +
            '<div class="kg-insp-guest">' + esc(v.guest) + '</div>' +
          '</div>' +
          '<button type="button" class="kg-insp-jump" data-jump-vid="' + esc(v.id) + '">' + (window.KG_OPEN_CARD ? '전체 요약 창 열기 ↗' : '본문 상세 노트로 이동 ↓') + '</button>' +
        '</div>' +
        '<p class="kg-insp-one">' + esc(v.one_line) + '</p>' +
        '<div class="kg-insp-links-label">옵시디언 맥락 연결 노트 (' + bl.length + '편)</div>' +
        '<div class="kg-insp-links">' +
          bl.map(function (item) {
            var tv = model.nodeMap[item.id] && model.nodeMap[item.id].video;
            if (!tv) return "";
            return '<button type="button" class="kg-link-card" data-focus-id="' + esc(tv.id) + '">' +
              '<span class="kg-link-why' + (item.type === "topic" ? " topic" : "") + '">' + esc(item.reason) + '</span>' +
              '<span class="kg-link-t">' + esc(tv.title) + '</span>' +
            '</button>';
          }).join("") +
        '</div>';
    }

    if (insp) {
      insp.addEventListener("click", function (e) {
        var jumpBtn = e.target.closest("[data-jump-vid]");
        if (jumpBtn) {
          jumpToVideoCard(jumpBtn.getAttribute("data-jump-vid"));
          return;
        }
        var catBtn = e.target.closest("[data-filter-cat]");
        if (catBtn && opts.onSelectCategory) {
          opts.onSelectCategory(catBtn.getAttribute("data-filter-cat"));
          var listEl = document.getElementById("list");
          if (listEl) listEl.scrollIntoView({ behavior: "smooth" });
          return;
        }
        var focusBtn = e.target.closest("[data-focus-id]");
        if (focusBtn) {
          selectedId = focusBtn.getAttribute("data-focus-id");
          renderInspector();
        }
      });
    }

    function hitTest(mx, my) {
      var best = null, bestD = 20;
      model.nodes.forEach(function (n) {
        var sp = screenPts[n.id];
        if (!sp) return;
        var dx = mx - sp.x, dy = my - sp.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        var hitR = Math.max(10, n.baseR * sp.sc + 5);
        if (d < hitR && d < bestD) {
          bestD = d;
          best = n.id;
        }
      });
      return best;
    }

    // 포인터 조작(드래그 3D 회전 + 클릭 선택)
    var drag = null;
    canvas.addEventListener("pointerenter", function () { pointerInside = true; });
    canvas.addEventListener("pointerleave", function () {
      pointerInside = false;
      hoverId = null;
    });
    canvas.addEventListener("pointerdown", function (ev) {
      pointerInside = true;
      var rect = canvas.getBoundingClientRect();
      var mx = ev.clientX - rect.left, my = ev.clientY - rect.top;
      drag = { sx: mx, sy: my, yaw0: cam.yaw, pitch0: cam.pitch, moved: false };
      canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener("pointermove", function (ev) {
      var rect = canvas.getBoundingClientRect();
      var mx = ev.clientX - rect.left, my = ev.clientY - rect.top;
      if (!drag) {
        var hid = hitTest(mx, my);
        hoverId = hid;
        canvas.style.cursor = hid ? "pointer" : "grab";
        return;
      }
      var dx = mx - drag.sx, dy = my - drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      if (drag.moved) {
        cam.yaw = drag.yaw0 + dx * 0.0055;
        cam.pitch = Math.max(-1.15, Math.min(1.15, drag.pitch0 + dy * 0.0055));
      }
    });
    function endDrag(ev) {
      if (!drag) return;
      var rect = canvas.getBoundingClientRect();
      var mx = ev.clientX - rect.left, my = ev.clientY - rect.top;
      if (!drag.moved) {
        var clicked = hitTest(mx, my);
        selectedId = (clicked && clicked === selectedId) ? null : clicked;
        renderInspector();
      }
      drag = null;
      if (ev.pointerType !== "mouse") pointerInside = false;
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("wheel", function (ev) {
      if (!ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      cam.zoom = Math.max(0.5, Math.min(2.4, cam.zoom * (ev.deltaY < 0 ? 1.12 : 0.89)));
    }, { passive: false });

    // 상단·우측 컨트롤 버튼
    var btnAll = document.getElementById("kg-mode-all");
    var btnNew = document.getElementById("kg-mode-new");
    var btnSpin = document.getElementById("kg-toggle-spin");
    var zIn = document.getElementById("kg-zin");
    var zOut = document.getElementById("kg-zout");
    var zReset = document.getElementById("kg-zreset");

    function syncFilterBtns() {
      if (btnAll) btnAll.setAttribute("aria-pressed", filterMode === "all" ? "true" : "false");
      if (btnNew) btnNew.setAttribute("aria-pressed", filterMode === "new" ? "true" : "false");
    }
    if (btnAll) btnAll.addEventListener("click", function () { filterMode = "all"; syncFilterBtns(); });
    if (btnNew) btnNew.addEventListener("click", function () { filterMode = "new"; syncFilterBtns(); });
    if (btnSpin) {
      btnSpin.setAttribute("aria-pressed", autoSpin ? "true" : "false");
      btnSpin.addEventListener("click", function () {
        autoSpin = !autoSpin;
        btnSpin.setAttribute("aria-pressed", autoSpin ? "true" : "false");
        btnSpin.textContent = autoSpin ? "3D 회전 중" : "회전 멈춤";
      });
    }
    if (zIn) zIn.addEventListener("click", function () { cam.zoom = Math.min(2.4, cam.zoom * 1.18); });
    if (zOut) zOut.addEventListener("click", function () { cam.zoom = Math.max(0.5, cam.zoom / 1.18); });
    if (zReset) zReset.addEventListener("click", function () {
      cam.yaw = 0.35; cam.pitch = 0.18; cam.zoom = (stage.clientWidth < 560) ? 0.7 : 0.86;
      selectedId = null; renderInspector();
    });

    function draw(now) {
      var ctx = canvas.getContext("2d");
      var dpr = canvas._dpr || 1;
      var w = canvas._w || 800, h = canvas._h || 460;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // 1. 배경 먼지 별빛
      dust.forEach(function (d) {
        var pr = project3D(d, w, h);
        if (pr.x < -10 || pr.x > w + 10 || pr.y < -10 || pr.y > h + 10) return;
        var tw = 0.12 + 0.16 * Math.sin(now * 0.0012 + d.phase);
        ctx.fillStyle = "rgba(239,228,207," + (tw * pr.depth).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, d.r * pr.sc, 0, Math.PI * 2);
        ctx.fill();
      });

      // 2. 노드 투영 및 활성 집합 계산
      model.nodes.forEach(function (n) {
        screenPts[n.id] = project3D(pos3D[n.id], w, h);
      });

      var focus = hoverId || selectedId;
      var activeSet = null;
      if (focus) {
        activeSet = {};
        activeSet[focus] = true;
        model.edges.forEach(function (e) {
          if (e.source === focus) activeSet[e.target] = true;
          if (e.target === focus) activeSet[e.source] = true;
        });
      } else if (filterMode === "new") {
        activeSet = {};
        model.nodes.forEach(function (n) { if (n.isNew) activeSet[n.id] = true; });
        model.edges.forEach(function (e) {
          if (e.type !== "hub" && (activeSet[e.source] || activeSet[e.target])) {
            activeSet[e.source] = true;
            activeSet[e.target] = true;
          }
        });
      } else if (searchQuery || activeCategory) {
        activeSet = {};
        model.nodes.forEach(function (n) {
          if (n.kind === "hub") {
            if (activeCategory && n.category === activeCategory) activeSet[n.id] = true;
            return;
          }
          if (n.kind === "tag") {
            var tq = !searchQuery || n.label.toLowerCase().indexOf(searchQuery) >= 0;
            var tc = !activeCategory || n.vids.some(function (x) { return x.category === activeCategory; });
            if (tq && tc && (searchQuery || activeCategory)) activeSet[n.id] = true;
            return;
          }
          var v = n.video;
          var catOk = !activeCategory || v.category === activeCategory;
          var qOk = !searchQuery || [v.title, v.guest, v.one_line].concat(v.keywords || []).join(" ").toLowerCase().indexOf(searchQuery) >= 0;
          if (catOk && qOk) {
            activeSet[n.id] = true;
            activeSet["hub:" + v.category] = true;
          }
        });
      }

      // 3. 연결선 및 흐르는 반짝임 광자(Photon) 렌더링
      model.edges.forEach(function (e, idx) {
        var p1 = screenPts[e.source], p2 = screenPts[e.target];
        if (!p1 || !p2) return;
        var avgD = (p1.depth + p2.depth) * 0.5;
        var isFocusedEdge = focus ? (e.source === focus || e.target === focus)
          : (activeSet ? (activeSet[e.source] && activeSet[e.target]) : false);

        var alpha, lw, colStr;
        if (e.type === "hub") {
          alpha = activeSet ? (isFocusedEdge ? 0.28 : 0.025) : (0.04 + 0.08 * avgD);
          lw = 0.65;
          colStr = "rgba(216,201,176," + alpha.toFixed(3) + ")";
        } else if (e.type === "tag" || e.type === "tag_link") {
          alpha = activeSet ? (isFocusedEdge ? 0.72 : 0.02) : (0.06 + 0.15 * avgD) * (e.type === "tag_link" ? 0.7 : 1);
          lw = isFocusedEdge ? 1.2 : 0.6;
          colStr = "rgba(201,160,220," + alpha.toFixed(3) + ")";
        } else if (e.type === "speaker") {
          alpha = activeSet ? (isFocusedEdge ? 0.88 : 0.04) : (0.24 + 0.38 * avgD);
          lw = isFocusedEdge ? 1.9 : 1.25;
          colStr = "rgba(242,163,58," + alpha.toFixed(3) + ")";
        } else {
          alpha = activeSet ? (isFocusedEdge ? 0.78 : 0.035) : (0.12 + 0.25 * avgD);
          lw = isFocusedEdge ? 1.5 : 0.9;
          colStr = "rgba(127,179,200," + alpha.toFixed(3) + ")";
        }

        ctx.strokeStyle = colStr;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // 반짝이는 광자 입자: 연사 연결선, 포커스 연결선, 주요 맥락선 위를 부드럽게 이동
        // 출발 → 도착 방향으로 흐르는 반짝이는 점. 꼬리가 뒤에 남아 방향이 보인다
        var showPhoton = !reduceMotion && e.type !== "hub" && (isFocusedEdge || !activeSet);
        if (showPhoton) {
          var speed = e.type === "speaker" ? 0.00062 : 0.00045;
          var tProg = ((now * speed) + (idx * 0.37)) % 1;
          var pCol = e.type === "speaker" ? "255,214,130" : (e.type === "tag" || e.type === "tag_link" ? "232,200,245" : "180,228,248");
          var base = isFocusedEdge ? 1 : 0.45 + 0.5 * avgD;
          var twinkle = 0.75 + 0.25 * Math.sin(now * 0.012 + idx * 1.7);
          var head = (isFocusedEdge ? 2.6 : 1.9) * twinkle;
          for (var k = 4; k >= 0; k--) {
            var tk = tProg - k * 0.028;
            if (tk < 0) continue;
            var fade = 1 - k / 5;
            ctx.fillStyle = "rgba(" + pCol + "," + (base * fade * (k ? 0.55 : 1)).toFixed(3) + ")";
            ctx.beginPath();
            ctx.arc(p1.x + (p2.x - p1.x) * tk, p1.y + (p2.y - p1.y) * tk, head * (k ? 0.45 + 0.4 * fade : 1), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = "rgba(" + pCol + "," + (base * 0.18 * twinkle).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(p1.x + (p2.x - p1.x) * tProg, p1.y + (p2.y - p1.y) * tProg, head * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // 4. 별(노드) 깊이순 정렬 및 반짝이는 광원 렌더링
      var sortedNodes = model.nodes.slice().sort(function (a, b) {
        return screenPts[a.id].z - screenPts[b.id].z;
      });
      var labelCandidates = [];

      sortedNodes.forEach(function (n) {
        var sp = screenPts[n.id];
        var lit = !activeSet || !!activeSet[n.id];
        var isTarget = n.id === focus || n.id === selectedId;
        var twinkle = reduceMotion ? 1 : (0.8 + 0.2 * Math.sin(now * n.freq + n.phase));
        var r = Math.max(2.2, n.baseR * sp.sc * (isTarget ? 1.22 : 1));
        var baseOp = lit ? (0.48 + 0.52 * sp.depth) : 0.10;

        // 신규 심층 요약 노트 파동 링
        if (n.isNew && lit && !reduceMotion) {
          var wave = ((now * 0.00065 + n.phase) % 1);
          var wr = r + 3 + wave * 11;
          ctx.strokeStyle = "rgba(169,196,106," + ((1 - wave) * 0.55 * sp.depth).toFixed(3) + ")";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, wr, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 외곽 은하 후광(Glow Halo)
        if (lit) {
          var glowR = r * (n.kind === "hub" ? 3.1 : (isTarget || n.isNew ? 3.2 : 2.3)) * twinkle;
          var grad = ctx.createRadialGradient(sp.x, sp.y, r * 0.2, sp.x, sp.y, glowR);
          grad.addColorStop(0, hexToRgba(n.color, 0.52 * baseOp * twinkle));
          grad.addColorStop(0.45, hexToRgba(n.color, 0.16 * baseOp));
          grad.addColorStop(1, hexToRgba(n.color, 0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        // 구슬 본체
        ctx.fillStyle = hexToRgba(n.color, Math.min(1, baseOp * 1.05));
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
        ctx.fill();

        // 중심 백색 별빛 코어
        if (lit) {
          ctx.fillStyle = "rgba(255,250,238," + (0.85 * twinkle * baseOp).toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(sp.x - r * 0.22, sp.y - r * 0.22, Math.max(1.1, r * 0.38), 0, Math.PI * 2);
          ctx.fill();
        }

        if (isTarget) {
          ctx.strokeStyle = "#fbf3e2";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, r + 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        var prio = 0;
        if (isTarget) prio = 100;
        else if (n.kind === "hub" && lit) prio = 80 + sp.depth;
        else if (!focus && n.kind === "tag" && lit && n.count >= 2 && sp.depth > 0.35) prio = 30 + n.count + sp.depth;
        else if (focus && activeSet && activeSet[n.id]) prio = 60 + sp.depth;
        else if (!focus && lit && n.kind === "video" && n.isNew && sp.depth > 0.42 && cam.zoom >= 0.8) prio = 40 + sp.depth;
        else if (!focus && lit && n.viewRatio > 0.78 && sp.depth > 0.5 && cam.zoom >= 0.9) prio = 20 + sp.depth;

        if (prio > 0) {
          labelCandidates.push({ n: n, sp: sp, r: r, isTarget: isTarget, prio: prio });
        }
      });

      // 5. 라벨 겹침 회피 렌더링 (중요도 높은 라벨부터 배치)
      labelCandidates.sort(function (a, b) { return b.prio - a.prio; });
      var placedBoxes = [];
      labelCandidates.forEach(function (item) {
        var n = item.n, sp = item.sp, r = item.r, isTarget = item.isTarget;
        var fs = n.kind === "hub" ? 12.5 : (isTarget ? 12 : 11);
        ctx.font = (n.kind === "hub" || isTarget ? "600 " : "400 ") + fs + 'px "Noto Sans KR", sans-serif';
        var txt = (n.isNew && n.kind === "video" ? "★ " : "") + n.shortLabel;
        var tw = ctx.measureText(txt).width + 8;
        var th = fs + 4;
        var bx = sp.x - tw * 0.5;
        var by = sp.y + r + 4;
        if (!isTarget) {
          for (var bi = 0; bi < placedBoxes.length; bi++) {
            var pb = placedBoxes[bi];
            if (bx < pb.x2 && bx + tw > pb.x1 && by < pb.y2 && by + th > pb.y1) return;
          }
        }
        placedBoxes.push({ x1: bx, y1: by, x2: bx + tw, y2: by + th });
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = "rgba(15,12,9,0.9)";
        ctx.strokeText(txt, sp.x, by);
        ctx.fillStyle = n.kind === "hub" ? "#fbf3e2" : (isTarget ? "#ffffff" : "rgba(239,228,207,0.92)");
        ctx.fillText(txt, sp.x, by);
      });

      ctx.restore();
    }

    var lastTs = performance.now();
    function tick(now) {
      var dt = Math.min(50, now - lastTs);
      lastTs = now;
      if (isVisible && !document.hidden) {
        if (autoSpin && !pointerInside && !drag) {
          var t = now / 1000;
          cam.yaw += dt * 0.00036 * (0.75 + 0.45 * Math.sin(t * 0.37));
          live.pitch = 0.22 * Math.sin(t * 0.29) + 0.06 * Math.sin(t * 0.83);
          live.zoom = 1 + 0.14 * Math.sin(t * 0.51);
        } else {
          live.pitch *= 0.9;
          live.zoom = 1 + (live.zoom - 1) * 0.9;
        }
        draw(now);
      }
      requestAnimationFrame(tick);
    }
    renderInspector();
    requestAnimationFrame(tick);

    return {
      model: model,
      setFilter: function (q, cat) {
        searchQuery = (q || "").trim().toLowerCase();
        activeCategory = cat || "";
      },
      focusNode: function (id, scrollGraph) {
        if (!model.nodeMap[id]) return;
        selectedId = id;
        renderInspector();
        if (scrollGraph) stage.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };
  }

  function renderCardHtml(v, helpers) {
    var model = helpers.model;
    var colFn = helpers.col;
    var ymdFn = helpers.ymd;
    var minsFn = helpers.mins;
    var manFn = helpers.man;
    var allOpen = helpers.allOpen;

    var briefHtml = "";
    if (v.brief && (v.brief.problem || v.brief.mechanism || v.brief.action)) {
      briefHtml =
        '<div class="v-brief">' +
          '<div class="v-brief-col"><span class="v-brief-k">01 · 문제의식</span><span class="v-brief-v">' + esc(v.brief.problem || "") + '</span></div>' +
          '<div class="v-brief-col"><span class="v-brief-k">02 · 핵심 논거·원리</span><span class="v-brief-v">' + esc(v.brief.mechanism || "") + '</span></div>' +
          '<div class="v-brief-col"><span class="v-brief-k">03 · 실천 결론</span><span class="v-brief-v">' + esc(v.brief.action || "") + '</span></div>' +
        '</div>';
    }

    var metricsHtml = "";
    if (v.metrics && v.metrics.length) {
      metricsHtml = '<div class="v-metrics">' + v.metrics.map(function (m) {
        return '<div class="v-metric"><span>' + esc(m.k) + '</span><b>' + esc(m.v) + '</b></div>';
      }).join("") + '</div>';
    }

    var bodyHtml;
    var summaryTitle;
    if (v.sections && v.sections.length) {
      var itemTotal = v.sections.reduce(function (acc, s) { return acc + (s.items ? s.items.length : 0); }, 0);
      summaryTitle = "장별 심층 정리 · " + v.sections.length + "개 소제목 (" + itemTotal + "개 핵심 논점)";
      bodyHtml = '<div class="v-sections">' + v.sections.map(function (sec, idx) {
        var no = idx < 9 ? ("0" + (idx + 1)) : String(idx + 1);
        return '<div class="v-sec">' +
          '<h4 class="v-sec-head"><span class="v-sec-no">' + no + '</span><span>' + esc(sec.h) + '</span></h4>' +
          '<ul class="pts">' + (sec.items || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join("") + '</ul>' +
        '</div>';
      }).join("") + '</div>';
    } else {
      var pts = v.points || [];
      summaryTitle = "핵심 내용 " + pts.length + "가지";
      bodyHtml = '<ul class="pts">' + pts.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join("") + '</ul>';
    }

    var blList = (model && model.backlinks[v.id] ? model.backlinks[v.id] : []).slice(0, 4);
    var blHtml = "";
    if (blList.length) {
      blHtml = '<div class="v-backlinks"><span class="v-bl-label">연결된 맥락 노트</span>' +
        blList.map(function (item) {
          var tv = model.nodeMap[item.id] && model.nodeMap[item.id].video;
          if (!tv) return "";
          var shortReason = item.reason.replace(/^동일 연사 · /, "연사:").replace(/^공통 키워드 · /, "키워드:").replace(/^맥락 연결 · /, "맥락:");
          return '<button type="button" class="v-bl-btn" data-jump-card="' + esc(tv.id) + '" title="' + esc(item.reason + " — " + tv.title) + '">' +
            '<span class="v-bl-tag' + (item.type === "topic" ? " topic" : "") + '">' + esc(shortReason) + '</span>' +
            '<span class="v-bl-t">' + esc(tv.title) + '</span>' +
          '</button>';
        }).join("") +
      '</div>';
    }

    var isDeep = !!(v.sections && v.sections.length);
    return '<article class="card" id="v-' + esc(v.id) + '">' +
      '<div class="meta">' +
        '<span class="cat" style="color:' + colFn(v.category) + '">' + esc(v.category) + '</span>' +
        '<span>' + ymdFn(v.date) + '</span>' +
        '<span>' + minsFn(v.duration) + '분</span>' +
        '<span>조회 ' + manFn(v.views) + '회</span>' +
        (isDeep ? '<span class="badge-new">심층 노트</span>' : '') +
      '</div>' +
      '<h3><a href="https://www.youtube.com/watch?v=' + esc(v.id) + '" target="_blank" rel="noopener">' + esc(v.title) + '</a></h3>' +
      '<div class="guest">' + esc(v.guest) + '</div>' +
      '<p class="one">' + esc(v.one_line) + '</p>' +
      briefHtml +
      metricsHtml +
      '<details' + (allOpen ? ' open' : '') + '><summary>' + summaryTitle + '</summary>' +
        bodyHtml +
        (v.quote ? '<blockquote>' + esc(v.quote) + '</blockquote>' : '') +
        '<div class="kw">' + (v.keywords || []).map(function (k) {
          return '<button type="button" class="kw-chip" data-kw="' + esc(k) + '">#' + esc(k) + '</button>';
        }).join("") + '</div>' +
      '</details>' +
      (v.admin ? '<div class="admin"><b>행정 시사점</b>' + esc(v.admin) + '</div>' : '') +
      blHtml +
    '</article>';
  }

  window.KnowledgeObsidian = {
    init: init,
    renderCardHtml: renderCardHtml,
    jumpToVideoCard: jumpToVideoCard
  };
})();
