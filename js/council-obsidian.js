// 제천시의회 분석 페이지(council.html) 상단 3D 옵시디언 의정 맥락 성운 그래프 및 심층 회의록·화자 분리 대화록 렌더러
(function () {
  "use strict";

  var ISSUE_CLUSTERS = [
    { id: "iss_downtown", label: "원도심·상권·르네상스", kw: ["원도심", "르네상스", "중앙시장", "일자리배움센터", "약선거리", "어반케어", "가톨릭회관", "내일센터", "공실", "도시재생", "화담촌"] },
    { id: "iss_parkgolf", label: "파크골프·체육인프라", kw: ["파크골프", "고암동", "포전리", "체육", "골프장", "에콜리안", "축구캠프장", "눈썰매장"] },
    { id: "iss_tourism", label: "의림지·청풍·배론 관광", kw: ["의림지", "청풍", "배론성지", "옥순봉", "출렁다리", "시티패스", "케이블카", "자연치유", "관광"] },
    { id: "iss_budget", label: "예산·세입·공유재산", kw: ["공유재산", "추경", "본예산", "교부세", "지방세", "체납", "세무", "회계", "공공자금", "이자수익", "기금", "민간위탁"] },
    { id: "iss_youth_job", label: "청년·창업·투자유치", kw: ["청년", "자립준비청년", "창업", "투자유치", "산업단지", "제4산단", "공공기관", "고려인", "인구감소"] },
    { id: "iss_agri", label: "농촌·농어촌공사·산림", kw: ["농어촌공사", "농촌협약", "농촌상생", "계절근로자", "산림", "정원", "목재", "축산", "한방", "천연물"] },
    { id: "iss_welfare", label: "복지·노인·장애인·보건", kw: ["노인", "장애인", "아동의료비", "효도수당", "출산", "보건", "복지", "돌봄", "경로당"] },
    { id: "iss_infra", label: "교통·택시·도시안전·수도", kw: ["택시", "천원택시", "통학", "주차", "도시가스", "유수율", "수도", "하수", "폐기물", "소각장", "개발행위", "허가"] }
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function hexToRgba(hex, a) {
    var h = (hex || "#f2a33a").replace("#", "");
    var r = parseInt(h.slice(0, 2), 16) || 242;
    var g = parseInt(h.slice(2, 4), 16) || 163;
    var b = parseInt(h.slice(4, 6), 16) || 58;
    return "rgba(" + r + "," + g + "," + b + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")";
  }

  function hashStr(str) {
    var h = 2166136261 >>> 0;
    var s = String(str || "");
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h;
  }

  function shortMeetingLabel(note) {
    var t = String(note.title || "");
    var mAudit = /행정사무감사\s*(자치행정|산업건설)위원회\s*(\d+일차|통합본)/.exec(t);
    if (mAudit) return "행감 " + mAudit[1].slice(0, 2) + "위 " + mAudit[2];
    var mInterview = /\[시크한 인터뷰\]\s*([가-힣]{2,4})/.exec(t);
    if (mInterview) return "조례인터뷰·" + mInterview[1];
    var m5m = /(제\d+회).*?5분\s*자유발언\s*[-·]?\s*([가-힣]{2,4})/.exec(t);
    if (m5m) return m5m[1] + " 5분·" + m5m[2];
    var mComm = /(제\d+회).*?(자치행정|산업건설|예산결산특별)위원회\s*(제\d+차)/.exec(t);
    if (mComm) return mComm[1] + " " + mComm[2].slice(0, 2) + "위 " + mComm[3];
    var mPlen = /(제\d+회).*?(제\d+차\s*본회의)/.exec(t);
    if (mPlen) return mPlen[1] + " " + mPlen[2].replace(/\s+/g, "");
    return t.length > 16 ? t.slice(0, 16) + "…" : t;
  }

  function detectIssuesFromBlob(blob) {
    var out = [];
    ISSUE_CLUSTERS.forEach(function (cl) {
      for (var i = 0; i < cl.kw.length; i++) {
        if (blob.indexOf(cl.kw[i]) >= 0) {
          out.push(cl.id);
          break;
        }
      }
    });
    return out;
  }

  function buildCouncilGraphModel(data, meetingNotes, qaList, reqList) {
    var nodes = [];
    var nodeMap = {};
    var edges = [];
    var edgeSeen = {};
    var backlinks = {};

    function addNode(n) {
      if (nodeMap[n.id]) return;
      nodes.push(n);
      nodeMap[n.id] = n;
    }

    function addEdge(src, tgt, type, weight, reason) {
      if (!src || !tgt || src === tgt || !nodeMap[src] || !nodeMap[tgt]) return;
      var k = src < tgt ? (src + "|" + tgt + "|" + type) : (tgt + "|" + src + "|" + type);
      if (edgeSeen[k]) return;
      edgeSeen[k] = true;
      edges.push({ source: src, target: tgt, type: type, weight: weight || 1, reason: reason || "" });
    }

    var byMemberName = {};
    (data.members || []).forEach(function (m) {
      byMemberName[m.name] = m.id;
      var isPpp = m.party === "국민의힘";
      addNode({
        id: "mem:" + m.id,
        rawId: m.id,
        kind: "member",
        member: m,
        label: m.name + " 의원 (" + m.role + ")",
        shortLabel: m.name,
        color: isPpp ? "#e2603f" : "#7fb3c8",
        party: m.party,
        isNew: false
      });
    });

    ISSUE_CLUSTERS.forEach(function (cl) {
      addNode({
        id: cl.id,
        kind: "issue",
        issue: cl,
        label: cl.label,
        shortLabel: cl.label,
        color: "#a9c46a",
        count: 0,
        isNew: false
      });
    });

    // 최신 기준일 산출 (최근 12일 이내 회의를 최신 파동 노드로 표시)
    var maxDate = "";
    meetingNotes.forEach(function (n) { if (n.date && n.date > maxDate) maxDate = n.date; });

    function isRecentDate(d) {
      if (!d || !maxDate) return false;
      return d >= "2026-11-23";
    }

    var noteMeta = {};
    meetingNotes.forEach(function (mn) {
      var nid = "mtg:" + mn.id;
      var recent = isRecentDate(mn.date);
      var blob = [
        mn.title, mn.summaryTitle, mn.oneLine,
        (mn.departments || []).join(" "),
        (mn.keywords || []).join(" "),
        (mn.agendas || []).map(function (a) { return a.dept + " " + a.title + " " + (a.items || []).join(" "); }).join(" "),
        (mn.dialogues || []).map(function (d) { return d.topic + " " + d.q + " " + d.a; }).join(" ")
      ].join(" ");
      var issIds = detectIssuesFromBlob(blob);
      noteMeta[mn.id] = { issues: issIds, members: mn.members || [], depts: mn.departments || [], kw: mn.keywords || [] };

      addNode({
        id: nid,
        rawId: mn.id,
        kind: "meeting",
        note: mn,
        label: mn.title,
        shortLabel: shortMeetingLabel(mn),
        color: recent ? "#f2a33a" : "#d4b483",
        lineRatio: Math.min(1, Math.sqrt((mn.lineCount || 200) / 6000)),
        isNew: recent
      });

      // 회의 ↔ 발언·질의 의원 연결
      (mn.members || []).forEach(function (mName) {
        var mid = byMemberName[mName];
        if (mid) {
          addEdge(nid, "mem:" + mid, "speaker", 2.2, mName + " 의원 질의·발언");
          if (recent) nodeMap["mem:" + mid].hasRecent = true;
        }
      });

      // 회의 ↔ 핵심 현안 허브 연결
      issIds.slice(0, 4).forEach(function (iid) {
        nodeMap[iid].count = (nodeMap[iid].count || 0) + 1;
        if (recent) nodeMap[iid].hasRecent = true;
        addEdge(nid, iid, "topic", 1.5, nodeMap[iid].label + " 현안 다룸");
      });
    });

    // 기존 의원별 키워드·발언·질의에서 의원 ↔ 현안 허브 연결 보강
    (data.members || []).forEach(function (m) {
      var mBlob = [m.summary, m.subtext, (m.interests || []).join(" ")].join(" ");
      detectIssuesFromBlob(mBlob).slice(0, 3).forEach(function (iid) {
        nodeMap[iid].count = (nodeMap[iid].count || 0) + 1;
        addEdge("mem:" + m.id, iid, "member_issue", 1.2, m.name + " 의원 핵심 의제");
      });
    });

    // 태그(회의록 키워드)·소관 부서 노드: 성운을 촘촘하게 한다
    function cleanDept(d) { return String(d || "").replace(/\s+/g, "").replace(/\(.*?\)/g, ""); }
    function addLeaf(kind, key, label, color) {
      var id = kind + ":" + key;
      if (!nodeMap[id]) addNode({ id: id, kind: kind, label: label, shortLabel: label, color: color, count: 0, isNew: false,
                                   issue: { label: label, kw: [key] } });
      nodeMap[id].count++;
      return id;
    }
    meetingNotes.forEach(function (mn) {
      var nid = "mtg:" + mn.id;
      var recent = isRecentDate(mn.date);
      var tagIds = (mn.keywords || []).map(function (k) {
        var tid = addLeaf("tag", k, "#" + k, "#c9a0dc");
        if (recent) nodeMap[tid].hasRecent = true;
        addEdge(nid, tid, "tag", 1.0, "#" + k + " 태그");
        return tid;
      });
      // 같은 회의에 함께 나온 태그끼리 연결 (가까운 순서 2개까지)
      tagIds.forEach(function (t, i) {
        tagIds.slice(i + 1, i + 3).forEach(function (u) { addEdge(t, u, "tag_link", 0.6, "같은 회의에 함께 나온 태그"); });
      });
      (mn.departments || []).forEach(function (d) {
        var dk = cleanDept(d);
        if (!dk || dk.indexOf("의회사무국") >= 0 || dk.indexOf("미확인") >= 0) return;
        addEdge(nid, addLeaf("dept", dk, dk, "#6fc2b0"), "dept", 1.2, dk + " 소관 회의");
      });
    });
    // 질의응답: 의원 → 질의 받은 부서
    var qaPairs = {};
    (window.QA_DATA || []).forEach(function (q) {
      var mid = byMemberName[q.member], dk = cleanDept(q.dept);
      if (!mid || !dk || dk.indexOf("의회사무국") >= 0 || dk.indexOf("미확인") >= 0) return;
      var key = mid + "|" + dk;
      qaPairs[key] = (qaPairs[key] || 0) + 1;
    });
    Object.keys(qaPairs).forEach(function (key) {
      var parts = key.split("|");
      var did = addLeaf("dept", parts[1], parts[1], "#6fc2b0");
      addEdge("mem:" + parts[0], did, "qa", Math.min(3, 0.8 + qaPairs[key] * 0.25), nodeMap["mem:" + parts[0]].label + " → " + parts[1] + " 질의 " + qaPairs[key] + "건");
    });

    // 회의 ↔ 회의 옵시디언 백링크 산출 (공유 부서·공유 현안·공유 의원)
    meetingNotes.forEach(function (n) { backlinks[n.id] = []; });
    var pairScores = [];
    for (var i = 0; i < meetingNotes.length; i++) {
      for (var j = i + 1; j < meetingNotes.length; j++) {
        var a = meetingNotes[i], b = meetingNotes[j];
        var ma = noteMeta[a.id], mb = noteMeta[b.id];
        var shDept = ma.depts.filter(function (d) { return mb.depts.indexOf(d) >= 0 && d.indexOf("의회사무국") < 0; });
        var shIss = ma.issues.filter(function (x) { return mb.issues.indexOf(x) >= 0; });
        var shKw = ma.kw.filter(function (k) { return mb.kw.indexOf(k) >= 0; });
        var shMem = ma.members.filter(function (m) { return mb.members.indexOf(m) >= 0; });
        var score = shDept.length * 3.6 + shKw.length * 3.0 + shIss.length * 1.8 + Math.min(2, shMem.length) * 0.8;
        if (score >= 3.6) {
          var reason = shDept.length
            ? ("소관 부서 연결 · " + shDept.slice(0, 2).join("·"))
            : (shKw.length ? ("공통 쟁점 · " + shKw.slice(0, 2).join("·"))
              : ("현안 맥락 · " + shIss.slice(0, 2).map(function (id) { return nodeMap[id].label; }).join("·")));
          pairScores.push({ a: a.id, b: b.id, score: score, reason: reason });
        }
      }
    }
    pairScores.sort(function (x, y) { return y.score - x.score; });
    var mtgDeg = {};
    pairScores.forEach(function (p) {
      var da = mtgDeg[p.a] || 0, db = mtgDeg[p.b] || 0;
      if (da >= 4 || db >= 4) return;
      mtgDeg[p.a] = da + 1;
      mtgDeg[p.b] = db + 1;
      addEdge("mtg:" + p.a, "mtg:" + p.b, "mtg_link", p.score, p.reason);
      backlinks[p.a].push({ id: p.b, reason: p.reason, score: p.score });
      backlinks[p.b].push({ id: p.a, reason: p.reason, score: p.score });
    });

    return {
      nodes: nodes,
      nodeMap: nodeMap,
      edges: edges,
      backlinks: backlinks,
      qaList: qaList || [],
      reqList: reqList || []
    };
  }

  function layout3DCouncil(model) {
    var pos = {};
    var members = model.nodes.filter(function (n) { return n.kind === "member"; });
    var issues = model.nodes.filter(function (n) { return n.kind === "issue"; });
    var meetings = model.nodes.filter(function (n) { return n.kind === "meeting"; });

    // 의원 14명은 내측 적도 링 주변, 현안 허브는 외곽 구면, 회의 노트는 연결된 의원·현안 사이 구면 배치
    members.forEach(function (n, idx) {
      var ang = (idx / Math.max(1, members.length)) * Math.PI * 2;
      var yOff = ((idx % 3) - 1) * 58;
      pos[n.id] = { x: Math.cos(ang) * 145, y: yOff, z: Math.sin(ang) * 145, vx: 0, vy: 0, vz: 0 };
    });

    var golden = Math.PI * (3 - Math.sqrt(5));
    issues.forEach(function (n, idx) {
      var t = issues.length === 1 ? 0.5 : idx / (issues.length - 1);
      var y = 1 - t * 2;
      var rr = Math.sqrt(Math.max(0, 1 - y * y));
      var th = golden * idx;
      pos[n.id] = { x: Math.cos(th) * rr * 215, y: y * 155, z: Math.sin(th) * rr * 215, vx: 0, vy: 0, vz: 0 };
    });

    meetings.forEach(function (n) {
      var h = hashStr(n.id);
      var rad = n.isNew ? 105 : 185;
      var a1 = ((h & 0xfff) / 4096) * Math.PI * 2;
      var a2 = (((h >>> 12) & 0xfff) / 4096 - 0.5) * 2.2;
      pos[n.id] = {
        x: Math.cos(a1) * Math.cos(a2) * rad,
        y: Math.sin(a2) * rad * 0.8,
        z: Math.sin(a1) * Math.cos(a2) * rad,
        vx: 0, vy: 0, vz: 0
      };
    });

    model.nodes.forEach(function (n) {
      if (pos[n.id]) return;
      var h = hashStr(n.id);
      var rad = n.kind === "dept" ? 210 : 265;
      var a1 = ((h & 0xfff) / 4096) * Math.PI * 2;
      var a2 = (((h >>> 12) & 0xfff) / 4096 - 0.5) * 2.6;
      pos[n.id] = { x: Math.cos(a1) * Math.cos(a2) * rad, y: Math.sin(a2) * rad * 0.85, z: Math.sin(a1) * Math.cos(a2) * rad, vx: 0, vy: 0, vz: 0 };
    });

    var N = model.nodes;
    for (var iter = 0; iter < 340; iter++) {
      var alpha = 1 - iter / 360;
      for (var i = 0; i < N.length; i++) {
        var pi = pos[N[i].id];
        for (var j = i + 1; j < N.length; j++) {
          var pj = pos[N[j].id];
          var dx = pj.x - pi.x, dy = pj.y - pi.y, dz = pj.z - pi.z;
          var d2 = dx * dx + dy * dy + dz * dz + 1;
          var d = Math.sqrt(d2);
          var rep = (N[i].kind !== "meeting" && N[j].kind !== "meeting") ? 11500 : 4800;
          var f = (rep / Math.max(d2, 340)) * alpha / d;
          pi.vx -= dx * f; pi.vy -= dy * f; pi.vz -= dz * f;
          pj.vx += dx * f; pj.vy += dy * f; pj.vz += dz * f;
        }
      }
      model.edges.forEach(function (e) {
        var pa = pos[e.source], pb = pos[e.target];
        if (!pa || !pb) return;
        var dx = pb.x - pa.x, dy = pb.y - pa.y, dz = pb.z - pa.z;
        var d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        var rest = e.type === "speaker" ? 96 : (e.type === "mtg_link" ? 115 : 128);
        var k = e.type === "speaker" ? 0.055 : 0.035;
        var f = (d - rest) * k * alpha / d;
        pa.vx += dx * f; pa.vy += dy * f; pa.vz += dz * f;
        pb.vx -= dx * f; pb.vy -= dy * f; pb.vz -= dz * f;
      });
      N.forEach(function (n) {
        var p = pos[n.id];
        p.vx += -p.x * 0.007 * alpha;
        p.vy += -p.y * 0.011 * alpha;
        p.vz += -p.z * 0.0075 * alpha;
        p.vx *= 0.58; p.vy *= 0.58; p.vz *= 0.58;
        p.x += p.vx; p.y += p.vy; p.z += p.vz;
      });
    }
    return pos;
  }

  function initGraph(opts) {
    var data = opts.data || { members: [] };
    var meetingNotes = opts.meetingNotes || [];
    var qaList = opts.qaList || [];
    var reqList = opts.reqList || [];

    var model = buildCouncilGraphModel(data, meetingNotes, qaList, reqList);
    var pos3D = layout3DCouncil(model);

    var stage = document.getElementById("kg-stage");
    var canvas = document.getElementById("kg-canvas");
    var insp = document.getElementById("kg-inspector");
    var statsEl = document.getElementById("kg-stats");
    if (!canvas || !stage) return { model: model };

    var newMtgCount = meetingNotes.filter(function (m) { return m.date >= "2026-11-23"; }).length;
    if (statsEl) {
      statsEl.textContent = "의원 14명 · 심층 회의록 " + meetingNotes.length + "편 · 맥락 연결 " + model.edges.length + "선" +
        (newMtgCount ? " · 최근 정례회·행감 " + newMtgCount + "편" : "");
    }

    var dust = [];
    for (var di = 0; di < 90; di++) {
      var dh = hashStr("council-dust-" + di);
      dust.push({
        x: ((dh & 0x3ff) / 1023 - 0.5) * 920,
        y: (((dh >>> 10) & 0x3ff) / 1023 - 0.5) * 620,
        z: (((dh >>> 20) & 0x3ff) / 1023 - 0.5) * 720,
        r: 0.6 + ((dh & 7) / 7) * 0.9,
        phase: (dh % 628) / 100
      });
    }

    var deg = {};
    model.edges.forEach(function (e) {
      deg[e.source] = (deg[e.source] || 0) + 1;
      deg[e.target] = (deg[e.target] || 0) + 1;
    });
    model.nodes.forEach(function (n) {
      var h = hashStr(n.id);
      n.phase = (h % 628) / 100;
      n.freq = 0.0018 + ((h >>> 8) % 100) * 0.000018;
      n.degree = deg[n.id] || 0;
      if (n.kind === "member") {
        n.baseR = 7.2 + Math.min(3.4, Math.sqrt(n.degree) * 0.9);
      } else if (n.kind === "tag") {
        n.baseR = 2.2 + Math.min(3.2, Math.sqrt(n.count || 1) * 0.9);
      } else if (n.kind === "dept") {
        n.baseR = 3.4 + Math.min(3.6, Math.sqrt(n.degree || 1) * 0.6);
      } else if (n.kind === "issue") {
        n.baseR = 8.4 + Math.min(3.8, Math.sqrt(n.count || 1) * 0.95);
      } else {
        n.baseR = 4.6 + (n.lineRatio || 0.3) * 3.2 + (n.isNew ? 1.1 : 0);
      }
    });

    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var cam = { yaw: 0.38, pitch: 0.16, zoom: 0.86, panX: 0, panY: 0 };
    var autoSpin = !reduceMotion;
    // 자동 회전 중에만 더하는 움직임: 위아래 기울기 흔들림, 확대·축소 맥동(사용자 조작값 cam은 그대로 둔다)
    var live = { pitch: 0, zoom: 1 };
    var filterMode = "all"; // "all" | "new" | "core"
    var hoverId = null;
    var selectedId = null;
    var pointerInside = false;
    var isVisible = true;
    var screenPts = {};

    function resizeCanvas() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = stage.clientWidth || 860;
      var h = stage.clientHeight || 460;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas._w = w;
      canvas._h = h;
      canvas._dpr = dpr;
      if (w < 580 && cam.zoom === 0.86) cam.zoom = 0.7;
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
            '<span>별(의원·현안·회의록)을 클릭하면 연결된 회의 심층 요약, 문맥 교정 워딩, 질의응답·요구자료 맥락이 여기에 펼쳐집니다. 마우스로 드래그하면 3D 성운을 360° 회전할 수 있습니다.</span>' +
          '</div>';
        return;
      }

      var node = model.nodeMap[selectedId];
      if (node.kind === "meeting") {
        var mn = node.note;
        var bl = (model.backlinks[mn.id] || []).slice(0, 4);
        var dlgs = (mn.dialogues || []).slice(0, 3);
        insp.innerHTML =
          '<div class="kg-insp-top">' +
            '<div style="min-width:0;flex:1">' +
              '<div class="kg-insp-kicker">' + esc(mn.session) + ' · ' + esc(mn.date) + (node.isNew ? ' · ★ 최근 심층 분석' : '') + '</div>' +
              '<h3 class="kg-insp-title">' + esc(mn.title) + '</h3>' +
              '<div class="kg-insp-guest">소관 부서: ' + esc((mn.departments || []).join(" · ") || mn.type) + ' | 발언 의원: ' + esc((mn.members || []).join(", ") || "전체") + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button type="button" class="kg-insp-jump" data-jump-mtg="' + esc(mn.id) + '">심층 회의록·대화록 보기 ↓</button>' +
              '<button type="button" class="kg-insp-jump" data-play-vid="' + esc(mn.id) + '" data-play-sec="0" data-play-title="' + esc(mn.title) + '">▶ 영상 재생</button>' +
            '</div>' +
          '</div>' +
          '<p class="kg-insp-one">' + esc(mn.oneLine || "") + '</p>' +
          (dlgs.length ? (
            '<div class="kg-insp-links-label">핵심 질의↔답변 바로 재생 (' + dlgs.length + '건)</div>' +
            '<div class="kg-insp-links">' +
              dlgs.map(function (d) {
                return '<button type="button" class="kg-link-card" data-play-vid="' + esc(mn.id) + '" data-play-sec="' + (d.sec || 0) + '" data-play-title="' + esc(d.member + " 의원 ↔ " + d.dept) + '" data-play-quote="' + esc(d.q) + '">' +
                  '<span class="kg-link-why">▶ [' + esc(d.ts) + '] ' + esc(d.member) + ' 의원 → ' + esc(d.dept) + '</span>' +
                  '<span class="kg-link-t">' + esc(d.topic || d.q) + '</span>' +
                '</button>';
              }).join("") +
            '</div>'
          ) : '') +
          (bl.length ? (
            '<div class="kg-insp-links-label" style="margin-top:0.65rem">옵시디언 맥락 연결 회의 (' + bl.length + '편)</div>' +
            '<div class="kg-insp-links">' +
              bl.map(function (item) {
                var targetNode = model.nodeMap["mtg:" + item.id];
                if (!targetNode) return "";
                return '<button type="button" class="kg-link-card" data-focus-node="mtg:' + esc(item.id) + '">' +
                  '<span class="kg-link-why topic">' + esc(item.reason) + '</span>' +
                  '<span class="kg-link-t">' + esc(targetNode.note.title) + '</span>' +
                '</button>';
              }).join("") +
            '</div>'
          ) : '');
        return;
      }

      if (node.kind === "member") {
        var m = node.member;
        var relMtgs = meetingNotes.filter(function (mn) { return (mn.members || []).indexOf(m.name) >= 0; }).slice(0, 4);
        var relReqs = reqList.filter(function (r) { return r.member === m.name; }).slice(0, 3);
        insp.innerHTML =
          '<div class="kg-insp-top">' +
            '<div style="min-width:0;flex:1">' +
              '<div class="kg-insp-kicker">' + esc(m.party) + ' · ' + esc(m.committee) + ' · ' + esc(m.district) + '</div>' +
              '<h3 class="kg-insp-title">' + esc(m.name) + ' 의원 (' + esc(m.role) + ')</h3>' +
              '<div class="kg-insp-guest">스타일: ' + esc(m.styleTag) + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button type="button" class="kg-insp-jump" data-filter-member="' + esc(m.name) + '">이 의원 회의·질의 모아보기 ↓</button>' +
              '<button type="button" class="kg-insp-jump" data-open-member="' + esc(m.id) + '">성향 레이더·프로파일 →</button>' +
            '</div>' +
          '</div>' +
          '<p class="kg-insp-one">' + esc(m.subtext || m.summary || "") + '</p>' +
          '<div class="kg-insp-links-label">최근 참여 회의 및 요구자료 맥락</div>' +
          '<div class="kg-insp-links">' +
            relMtgs.map(function (mn) {
              return '<button type="button" class="kg-link-card" data-focus-node="mtg:' + esc(mn.id) + '">' +
                '<span class="kg-link-why">' + esc(mn.date) + ' · ' + esc(mn.type) + '</span>' +
                '<span class="kg-link-t">' + esc(mn.summaryTitle || mn.title) + '</span>' +
              '</button>';
            }).join("") +
            relReqs.map(function (rq) {
              return '<button type="button" class="kg-link-card" data-play-vid="' + esc(rq.vid) + '" data-play-sec="' + (rq.sec || 0) + '" data-play-title="' + esc(m.name + " → " + rq.dept) + '" data-play-quote="' + esc(rq.item) + '">' +
                '<span class="kg-link-why topic">요구자료 · ' + esc(rq.dept) + ' [' + esc(rq.ts) + ']</span>' +
                '<span class="kg-link-t">' + esc(rq.item) + '</span>' +
              '</button>';
            }).join("") +
          '</div>';
        return;
      }

      if (node.kind === "issue" || node.kind === "tag" || node.kind === "dept") {
        var cl = node.issue;
        var connEdges = model.edges.filter(function (e) { return e.source === node.id || e.target === node.id; });
        var connMtgs = [];
        var connMems = [];
        connEdges.forEach(function (e) {
          var oid = e.source === node.id ? e.target : e.source;
          var onode = model.nodeMap[oid];
          if (!onode) return;
          if (onode.kind === "meeting") connMtgs.push(onode.note);
          else if (onode.kind === "member") connMems.push(onode.member);
        });
        connMtgs.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
        insp.innerHTML =
          '<div class="kg-insp-top">' +
            '<div style="min-width:0;flex:1">' +
              '<div class="kg-insp-kicker">' + ({ issue: "핵심 현안 클러스터", tag: "태그", dept: "소관 부서" })[node.kind] + ' · 관련 회의 ' + connMtgs.length + '편 · 관련 의원 ' + connMems.length + '명</div>' +
              '<h3 class="kg-insp-title">' + esc(cl.label) + '</h3>' +
              '<div class="kg-insp-guest">핵심 키워드: #' + esc(cl.kw.slice(0, 6).join(" #")) + '</div>' +
            '</div>' +
            '<button type="button" class="kg-insp-jump" data-filter-kw="' + esc(cl.kw[0]) + '">관련 회의록 필터링 ↓</button>' +
          '</div>' +
          '<div class="kg-insp-links-label" style="margin-top:0.65rem">연결된 최신 심층 회의록</div>' +
          '<div class="kg-insp-links">' +
            connMtgs.slice(0, 6).map(function (mn) {
              return '<button type="button" class="kg-link-card" data-focus-node="mtg:' + esc(mn.id) + '">' +
                '<span class="kg-link-why">' + esc(mn.date) + ' · ' + esc(mn.type) + '</span>' +
                '<span class="kg-link-t">' + esc(mn.summaryTitle || mn.title) + '</span>' +
              '</button>';
            }).join("") +
          '</div>';
      }
    }

    if (insp) {
      insp.addEventListener("click", function (ev) {
        var focusBtn = ev.target.closest("[data-focus-node]");
        if (focusBtn) {
          selectedId = focusBtn.getAttribute("data-focus-node");
          renderInspector();
          return;
        }
        var jumpBtn = ev.target.closest("[data-jump-mtg]");
        if (jumpBtn && opts.onJumpMeeting) {
          opts.onJumpMeeting(jumpBtn.getAttribute("data-jump-mtg"));
          return;
        }
        var playBtn = ev.target.closest("[data-play-vid]");
        if (playBtn && window.openYtModal) {
          window.openYtModal(
            playBtn.getAttribute("data-play-vid"),
            parseInt(playBtn.getAttribute("data-play-sec") || "0", 10),
            playBtn.getAttribute("data-play-title") || "",
            playBtn.getAttribute("data-play-quote") || ""
          );
          return;
        }
        var memFilterBtn = ev.target.closest("[data-filter-member]");
        if (memFilterBtn && opts.onFilterMeetings) {
          opts.onFilterMeetings({ member: memFilterBtn.getAttribute("data-filter-member") });
          return;
        }
        var kwFilterBtn = ev.target.closest("[data-filter-kw]");
        if (kwFilterBtn && opts.onFilterMeetings) {
          opts.onFilterMeetings({ query: kwFilterBtn.getAttribute("data-filter-kw") });
          return;
        }
        var openMemBtn = ev.target.closest("[data-open-member]");
        if (openMemBtn && opts.onOpenMember) {
          opts.onOpenMember(openMemBtn.getAttribute("data-open-member"));
        }
      });
    }

    function hitTest(mx, my) {
      var best = null, bestD = 22;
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

    var btnAll = document.getElementById("kg-mode-all");
    var btnNew = document.getElementById("kg-mode-new");
    var btnCore = document.getElementById("kg-mode-core");
    var btnSpin = document.getElementById("kg-toggle-spin");
    var zIn = document.getElementById("kg-zin");
    var zOut = document.getElementById("kg-zout");
    var zReset = document.getElementById("kg-zreset");

    function syncBtns() {
      if (btnAll) btnAll.setAttribute("aria-pressed", filterMode === "all" ? "true" : "false");
      if (btnNew) btnNew.setAttribute("aria-pressed", filterMode === "new" ? "true" : "false");
      if (btnCore) btnCore.setAttribute("aria-pressed", filterMode === "core" ? "true" : "false");
    }
    if (btnAll) btnAll.addEventListener("click", function () { filterMode = "all"; syncBtns(); });
    if (btnNew) btnNew.addEventListener("click", function () { filterMode = "new"; syncBtns(); });
    if (btnCore) btnCore.addEventListener("click", function () { filterMode = "core"; syncBtns(); });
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
      cam.yaw = 0.38; cam.pitch = 0.16; cam.zoom = (stage.clientWidth < 580) ? 0.7 : 0.86;
      selectedId = null; renderInspector();
    });

    function draw(now) {
      var ctx = canvas.getContext("2d");
      var dpr = canvas._dpr || 1;
      var w = canvas._w || 860, h = canvas._h || 460;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // 1. 배경 우주 별빛 먼지
      dust.forEach(function (d) {
        var pr = project3D(d, w, h);
        if (pr.x < -10 || pr.x > w + 10 || pr.y < -10 || pr.y > h + 10) return;
        var tw = 0.12 + 0.16 * Math.sin(now * 0.0012 + d.phase);
        ctx.fillStyle = "rgba(239,228,207," + (tw * pr.depth).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, d.r * pr.sc, 0, Math.PI * 2);
        ctx.fill();
      });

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
          if (activeSet[e.source] || activeSet[e.target]) {
            activeSet[e.source] = true;
            activeSet[e.target] = true;
          }
        });
      } else if (filterMode === "core") {
        activeSet = {};
        model.nodes.forEach(function (n) {
          if (n.kind === "member" || n.kind === "issue") activeSet[n.id] = true;
        });
      }

      // 2. 연결선 및 흐르는 반짝임 광자(Photon)
      model.edges.forEach(function (e, idx) {
        var p1 = screenPts[e.source], p2 = screenPts[e.target];
        if (!p1 || !p2) return;
        var avgD = (p1.depth + p2.depth) * 0.5;
        var isFocusedEdge = focus ? (e.source === focus || e.target === focus)
          : (activeSet ? (activeSet[e.source] && activeSet[e.target]) : false);

        var alpha, lw, colStr;
        if (e.type === "speaker") {
          alpha = activeSet ? (isFocusedEdge ? 0.86 : 0.03) : (0.19 + 0.32 * avgD);
          lw = isFocusedEdge ? 1.85 : 1.05;
          colStr = "rgba(242,163,58," + alpha.toFixed(3) + ")";
        } else if (e.type === "tag" || e.type === "tag_link") {
          alpha = activeSet ? (isFocusedEdge ? 0.7 : 0.02) : (0.06 + 0.14 * avgD) * (e.type === "tag_link" ? 0.7 : 1);
          lw = isFocusedEdge ? 1.2 : 0.6;
          colStr = "rgba(201,160,220," + alpha.toFixed(3) + ")";
        } else if (e.type === "dept" || e.type === "qa") {
          alpha = activeSet ? (isFocusedEdge ? 0.75 : 0.02) : (0.07 + 0.16 * avgD);
          lw = isFocusedEdge ? 1.4 : (e.type === "qa" ? 0.5 + e.weight * 0.25 : 0.7);
          colStr = "rgba(111,194,176," + alpha.toFixed(3) + ")";
        } else if (e.type === "mtg_link") {
          alpha = activeSet ? (isFocusedEdge ? 0.82 : 0.03) : (0.16 + 0.28 * avgD);
          lw = isFocusedEdge ? 1.65 : 0.95;
          colStr = "rgba(127,179,200," + alpha.toFixed(3) + ")";
        } else {
          alpha = activeSet ? (isFocusedEdge ? 0.65 : 0.025) : (0.08 + 0.16 * avgD);
          lw = isFocusedEdge ? 1.35 : 0.75;
          colStr = "rgba(169,196,106," + alpha.toFixed(3) + ")";
        }

        ctx.strokeStyle = colStr;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // 출발(source) → 도착(target) 방향으로 흐르는 반짝이는 점. 꼬리가 뒤에 남아 방향이 보인다
        var showPhoton = !reduceMotion && (isFocusedEdge || !activeSet);
        if (showPhoton) {
          var speed = e.type === "speaker" ? 0.00062 : 0.00045;
          var tProg = ((now * speed) + (idx * 0.37)) % 1;
          var pCol = e.type === "speaker" ? "255,214,130" : (e.type === "mtg_link" ? "180,228,248"
            : (e.type === "tag" || e.type === "tag_link" ? "232,200,245" : (e.type === "dept" || e.type === "qa" ? "170,236,220" : "205,232,155")));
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
          // 머리 둘레 빛 번짐
          ctx.fillStyle = "rgba(" + pCol + "," + (base * 0.18 * twinkle).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(p1.x + (p2.x - p1.x) * tProg, p1.y + (p2.y - p1.y) * tProg, head * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // 3. 별(노드) 깊이순 정렬 및 광원 렌더링
      var sortedNodes = model.nodes.slice().sort(function (a, b) {
        return screenPts[a.id].z - screenPts[b.id].z;
      });
      var labelCandidates = [];

      sortedNodes.forEach(function (n) {
        var sp = screenPts[n.id];
        var lit = !activeSet || !!activeSet[n.id];
        var isTarget = n.id === focus || n.id === selectedId;
        var twinkle = reduceMotion ? 1 : (0.82 + 0.18 * Math.sin(now * n.freq + n.phase));
        var r = Math.max(2.4, n.baseR * sp.sc * (isTarget ? 1.24 : 1));
        var baseOp = lit ? (0.5 + 0.5 * sp.depth) : 0.09;

        // 최신 정례회·행감 회의 파동 고리
        if (n.isNew && lit && !reduceMotion) {
          var wave = ((now * 0.00065 + n.phase) % 1);
          var wr = r + 3 + wave * 12;
          ctx.strokeStyle = "rgba(169,196,106," + ((1 - wave) * 0.58 * sp.depth).toFixed(3) + ")";
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, wr, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (lit) {
          var glowR = r * (n.kind !== "meeting" ? 3.0 : (isTarget || n.isNew ? 3.2 : 2.3)) * twinkle;
          var grad = ctx.createRadialGradient(sp.x, sp.y, r * 0.2, sp.x, sp.y, glowR);
          grad.addColorStop(0, hexToRgba(n.color, 0.54 * baseOp * twinkle));
          grad.addColorStop(0.45, hexToRgba(n.color, 0.17 * baseOp));
          grad.addColorStop(1, hexToRgba(n.color, 0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = hexToRgba(n.color, Math.min(1, baseOp * 1.06));
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (lit) {
          ctx.fillStyle = "rgba(255,250,238," + (0.86 * twinkle * baseOp).toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(sp.x - r * 0.22, sp.y - r * 0.22, Math.max(1.1, r * 0.38), 0, Math.PI * 2);
          ctx.fill();
        }

        if (isTarget) {
          ctx.strokeStyle = "#fbf3e2";
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, r + 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        var prio = 0;
        if (isTarget) prio = 100;
        else if (n.kind === "member" && lit) prio = 85 + sp.depth;
        else if (n.kind === "issue" && lit) prio = 78 + sp.depth;
        else if (!focus && n.kind === "dept" && lit && sp.depth > 0.3) prio = 52 + sp.depth;
        else if (!focus && n.kind === "tag" && lit && (n.count >= 2 || cam.zoom * live.zoom >= 1.25) && sp.depth > 0.35) prio = 40 + n.count + sp.depth;
        else if (focus && activeSet && activeSet[n.id]) prio = 65 + sp.depth;
        else if (!focus && lit && n.isNew && sp.depth > 0.38 && cam.zoom >= 0.78) prio = 48 + sp.depth;

        if (prio > 0) {
          labelCandidates.push({ n: n, sp: sp, r: r, isTarget: isTarget, prio: prio });
        }
      });

      labelCandidates.sort(function (a, b) { return b.prio - a.prio; });
      var placedBoxes = [];
      labelCandidates.forEach(function (item) {
        var n = item.n, sp = item.sp, r = item.r, isTarget = item.isTarget;
        var fs = n.kind === "issue" ? 12 : (n.kind === "member" ? 12.2 : (isTarget ? 11.8 : 10.8));
        ctx.font = (n.kind !== "meeting" || isTarget ? "600 " : "400 ") + fs + 'px "Pretendard Variable", "Noto Sans KR", sans-serif';
        var txt = (n.isNew && n.kind === "meeting" ? "★ " : "") + n.shortLabel;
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
        ctx.strokeStyle = "rgba(15,12,9,0.92)";
        ctx.strokeText(txt, sp.x, by);
        ctx.fillStyle = n.kind === "member" ? "#fbf3e2" : (n.kind === "issue" ? "#dbe8b8" : (isTarget ? "#ffffff" : "rgba(239,228,207,0.92)"));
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
          // 회전 속도가 빨라졌다 느려졌다 하고, 기울기와 거리가 천천히 바뀐다
          cam.yaw += dt * 0.00036 * (0.75 + 0.45 * Math.sin(t * 0.37));
          live.pitch = 0.22 * Math.sin(t * 0.29) + 0.06 * Math.sin(t * 0.83);
          live.zoom = 1 + 0.14 * Math.sin(t * 0.51);
        } else {
          // 멈추면 원래 각도·크기로 부드럽게 돌아온다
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
      focusNode: function (id, scrollToStage) {
        if (!model.nodeMap[id]) return;
        selectedId = id;
        renderInspector();
        if (scrollToStage) stage.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };
  }

  function renderMeetingNoteCard(mn, idx, model, allOpen) {
    var isRecent = mn.date >= "2026-11-23";
    var openAgendas = allOpen || idx < 3;
    var brief = mn.brief || {};
    var briefHtml = "";
    if (brief.agenda || brief.clash || brief.outcome) {
      briefHtml =
        '<div class="v-brief">' +
          '<div class="v-brief-col"><span class="v-brief-k">01 · 심사 대상·배경</span><span class="v-brief-v">' + esc(brief.agenda || "") + '</span></div>' +
          '<div class="v-brief-col"><span class="v-brief-k">02 · 핵심 공방·지적</span><span class="v-brief-v">' + esc(brief.clash || "") + '</span></div>' +
          '<div class="v-brief-col"><span class="v-brief-k">03 · 집행부 답변·후속 과제</span><span class="v-brief-v">' + esc(brief.outcome || "") + '</span></div>' +
        '</div>';
    }

    var metricsHtml = "";
    if (mn.metrics && mn.metrics.length) {
      metricsHtml = '<div class="v-metrics">' + mn.metrics.map(function (m) {
        return '<div class="v-metric"><span>' + esc(m.k) + '</span><b>' + esc(m.v) + '</b></div>';
      }).join("") + '</div>';
    }

    var corrList = (mn.corrections || []).filter(function (c) { return c.wrong && c.right && c.wrong !== c.right; }).slice(0, 5);
    var corrBadge = corrList.length
      ? ('<div class="mn-corr-bar"><span>문맥 오탈자 교정</span>' + corrList.map(function (c) {
          return '<i>' + esc(c.wrong) + ' → <b>' + esc(c.right) + '</b></i>';
        }).join("") + '</div>')
      : '';

    var dlgList = mn.dialogues || [];
    var dlgHtml = "";
    if (dlgList.length) {
      dlgHtml = '<div class="mn-dlg-box">' +
        '<div class="mn-dlg-head"><span>문맥 교정 핵심 워딩 &amp; 질의↔답변 대화록 (' + dlgList.length + '건)</span><small>타임스탬프 클릭 시 해당 발언 지점부터 영상이 재생됩니다</small></div>' +
        corrBadge +
        '<div class="mn-dlg-list">' +
          dlgList.map(function (d) {
            return '<div class="mn-dlg-item">' +
              '<div class="mn-dlg-top">' +
                '<div class="mn-dlg-who">' +
                  '<span class="mn-speaker-pill">' + esc(d.member) + ' 의원</span>' +
                  (d.dept ? '<span class="mn-dept-arrow">→ ' + esc(d.dept) + '</span>' : '') +
                  (d.topic ? '<strong class="mn-dlg-topic">' + esc(d.topic) + '</strong>' : '') +
                '</div>' +
                '<button type="button" class="yt-btn" onclick="openYtModal(\'' + esc(mn.id) + '\',' + (d.sec || 0) + ',\'' + esc(d.member + " 의원 · " + (d.topic || mn.title)) + '\',\'\')">▶ ' + esc(d.ts) + '</button>' +
              '</div>' +
              '<div class="mn-turn mn-turn-q"><span class="mn-turn-tag">질의 워딩</span><p>' + esc(d.q) + '</p></div>' +
              (d.a ? '<div class="mn-turn mn-turn-a"><span class="mn-turn-tag">집행부 답변</span><p>' + esc(d.a) + '</p></div>' : '') +
              (d.insight ? '<div class="mn-turn-insight"><b>맥락·자료 분석</b>' + esc(d.insight) + '</div>' : '') +
            '</div>';
          }).join("") +
        '</div>' +
      '</div>';
    }

    var agendas = mn.agendas || [];
    var totalItems = agendas.reduce(function (acc, a) { return acc + (a.items ? a.items.length : 0); }, 0);
    var agendasHtml = "";
    if (agendas.length) {
      agendasHtml =
        '<details class="mn-details"' + (openAgendas ? ' open' : '') + '>' +
          '<summary>부서·안건별 심층 요약 · ' + agendas.length + '개 소관 (' + totalItems + '개 핵심 분석 항목)</summary>' +
          '<div class="v-sections">' +
            agendas.map(function (ag, aIdx) {
              var no = aIdx < 9 ? ("0" + (aIdx + 1)) : String(aIdx + 1);
              return '<div class="v-sec">' +
                '<h4 class="v-sec-head"><span class="v-sec-no">' + no + '</span><span>[' + esc(ag.dept) + '] ' + esc(ag.title) + '</span></h4>' +
                '<ul class="pts">' + (ag.items || []).map(function (it) { return '<li>' + esc(it) + '</li>'; }).join("") + '</ul>' +
              '</div>';
            }).join("") +
          '</div>' +
        '</details>';
    }

    var bl = (model && model.backlinks[mn.id] ? model.backlinks[mn.id] : []).slice(0, 4);
    var blHtml = "";
    if (bl.length) {
      blHtml = '<div class="v-backlinks"><span class="v-bl-label">연결된 의정 맥락 회의</span>' +
        bl.map(function (item) {
          var tnode = model.nodeMap["mtg:" + item.id];
          if (!tnode) return "";
          return '<button type="button" class="v-bl-btn" data-jump-mtg-card="' + esc(item.id) + '">' +
            '<span class="v-bl-tag topic">' + esc(item.reason) + '</span>' +
            '<span class="v-bl-t">' + esc(tnode.note.title) + '</span>' +
          '</button>';
        }).join("") +
      '</div>';
    }

    var depts = (mn.departments || []).slice(0, 8);
    var members = mn.members || [];

    return '<article class="mn-card" id="mtg-' + esc(mn.id) + '">' +
      '<div class="mn-head">' +
        '<div style="min-width:0;flex:1">' +
          '<div class="mn-meta">' +
            (isRecent ? '<span class="badge-new">★ 최신 정례회·행감</span>' : '') +
            '<span class="mn-sess">' + esc(mn.session) + '</span>' +
            '<span>' + esc(mn.type) + '</span>' +
            '<span class="mn-date">' + esc(mn.date) + '</span>' +
            '<span>자막 ' + (mn.lineCount || 0).toLocaleString() + '줄 문맥분석</span>' +
          '</div>' +
          '<h3 class="mn-title">' + esc(mn.title) + '</h3>' +
          (mn.summaryTitle ? '<div class="mn-subtitle">' + esc(mn.summaryTitle) + '</div>' : '') +
          '<div class="mn-chips">' +
            depts.map(function (d) { return '<button type="button" class="mn-chip dept" data-mtg-kw="' + esc(d) + '">' + esc(d) + '</button>'; }).join("") +
            members.map(function (m) { return '<button type="button" class="mn-chip mem" data-mtg-mem="' + esc(m) + '">' + esc(m) + ' 의원</button>'; }).join("") +
          '</div>' +
        '</div>' +
        '<div class="mn-actions">' +
          '<button type="button" class="yt-btn" onclick="openYtModal(\'' + esc(mn.id) + '\',0,\'' + esc(mn.title) + '\',\'\')">▶ 전체 영상</button>' +
          '<button type="button" class="yt-btn" data-focus-graph="mtg:' + esc(mn.id) + '">✦ 성운 위치</button>' +
        '</div>' +
      '</div>' +
      '<p class="mn-oneline">' + esc(mn.oneLine || "") + '</p>' +
      briefHtml +
      metricsHtml +
      dlgHtml +
      agendasHtml +
      blHtml +
    '</article>';
  }

  window.CouncilObsidian = {
    initGraph: initGraph,
    renderMeetingNoteCard: renderMeetingNoteCard
  };
})();
