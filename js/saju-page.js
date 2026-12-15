// 사주풀이 페이지: 브라우저에서 명식을 계산해 표로 보여 주고, 그 데이터를 AI 풀이 함수로 보내 결과를 받아 적는다
(function () {
  'use strict';
  const FN_URL = 'https://tarhaqkyhkrwmlbwncvn.supabase.co/functions/v1/saju-reading';
  const Core = window.SajuCore.create({ Solar: window.Solar, Lunar: window.Lunar, LunarUtil: window.LunarUtil, SD: window.SajuDoctor, ZW: window.Ziwei });
  const NOW = new Date().getFullYear();
  const YEARS = [NOW, NOW + 1];
  const KO = Object.assign({}, window.SajuDoctor.constants.STEM_KO, window.SajuDoctor.constants.BRANCH_KO);
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');

  function readPerson(n) {
    const v = (id) => $(`#p${n}-${id}`);
    if (!v('date').value) throw new Error(n === 1 ? '생년월일을 입력해 주세요.' : '상대방 생년월일을 입력해 주세요.');
    const [year, month, day] = v('date').value.split('-').map(Number);
    const lunar = v('cal').value === 'lunar';
    const a = { year, month, day, isLunar: lunar, isLeap: lunar && v('leap').checked, gender: v('gender').value, genderGiven: true, hourGiven: false };
    if (v('time').value && !v('tunk').checked) { [a.hour, a.minute] = v('time').value.split(':').map(Number); a.hourGiven = true; }
    if (v('city').value) { a.lon = Core.CITY_LON[v('city').value]; a.lonLabel = `${v('city').value} ${a.lon}°E`; }
    return Core.compute(a, YEARS);
  }

  // AI에 보낼 데이터: 해석에 필요한 것만 (소수점 가중치 result.ohaeng/shipsin은 빼서 인용 사고를 막는다)
  function payload(P) {
    const r = P.result, a = P.input;
    return {
      gender: a.gender, hourGiven: a.hourGiven, calendar: a.isLunar ? '음력' : '양력',
      palja: r.palja, ilgan: r.ilgan, kyukguk: r.kyukguk, yongshin: r.yongshin,
      manse: r.manse, relations: r.relations, counts: P.counts,
      daewoon: r.daewoon, currentYear: NOW, seun: P.seun,
      ziwei: P.ziwei && { mingGong: P.ziwei.mingGong, wuXingJu: P.ziwei.wuXingJu, palaces: P.ziwei.palaces, liunian: P.ziwei.liunian }
    };
  }

  function chartHtml(P, title) {
    const m = P.result.manse, a = P.input, cols = ['hour', 'day', 'month', 'year'];
    const name = { hour: '시주', day: '일주', month: '월주', year: '연주' };
    const row = (label, f) => `<tr><th>${label}</th>${cols.map(k => `<td>${f(m[k], k)}</td>`).join('')}</tr>`;
    const note = !a.hourGiven ? '태어난 시각을 몰라 정오로 가정했습니다. 시주는 참고만 하세요.'
      : a.offsetMin ? `출생지 경도 보정 ${a.offsetMin}분(${esc(a.lonLabel)}) → ${pad(a.solarAfter.hour)}:${pad(a.solarAfter.minute)} 기준으로 계산했습니다.` : '';
    const c = P.counts;
    return `<h2 class="sj-h2">${esc(title)}</h2>
      <p class="sj-meta">${a.isLunar ? '음력' : '양력'}${a.isLeap ? '(윤달)' : ''} ${a.year}. ${a.month}. ${a.day}. ${a.hourGiven ? `${pad(a.hour)}:${pad(a.minute)}` : '(시각 모름)'} · ${a.gender === '여' ? '여성' : '남성'}${note ? `<br>${note}` : ''}</p>
      <div class="sj-table-wrap"><table class="sj-table">
        <tr><th></th>${cols.map(k => `<th>${name[k]}</th>`).join('')}</tr>
        ${row('천간', (x, k) => `<b class="sj-big">${x.stem}<small>${KO[x.stem]}</small></b><div class="sj-sub">${k === 'day' ? '나' : esc(x.stemShipsinKo)}</div>`)}
        ${row('지지', x => `<b class="sj-big">${x.branch}<small>${KO[x.branch]}</small></b><div class="sj-sub">${esc(x.branchShipsinKo)}</div>`)}
        ${row('12운성', x => esc(x.unseong))}
        ${row('신살', x => x.shinsals.map(esc).join('<br>'))}
      </table></div>
      <p class="sj-meta">오행 ${Object.entries(c.ohaeng).map(([k, n]) => `${k} ${n}`).join(' · ')} · ${c.sinKangYak} · 용신 ${P.result.yongshin.ohaeng}</p>`;
  }

  // 마크다운 일부(##, ###, -, **)만 HTML로. 먼저 escape해서 AI 출력이 태그로 실행되지 않게 한다
  function md(text) {
    return esc(text).split('\n').map(line => {
      const b = line.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      if (/^###\s/.test(line)) return `<h4>${b.slice(4)}</h4>`;
      if (/^##\s/.test(line)) return `<h3>${b.slice(3)}</h3>`;
      if (/^[-*]\s/.test(line)) return `<li>${b.slice(2)}</li>`;
      return line.trim() ? `<p>${b}</p>` : '';
    }).join('').replace(/(<li>.*?<\/li>)+/g, s => `<ul>${s}</ul>`);
  }

  async function run(e) {
    e.preventDefault();
    const btn = $('#sj-submit'), status = $('#sj-status'), chart = $('#sj-chart'), ai = $('#sj-ai');
    status.textContent = ''; ai.innerHTML = ''; chart.innerHTML = '';
    let people, compat = null;
    const mode = $('#sj-mode').value;
    try {
      const A = readPerson(1);
      people = [A];
      if (mode === 'compat') { people.push(readPerson(2)); compat = Core.compat(A, people[1]); }
    } catch (err) { status.textContent = '계산하지 못했습니다: ' + err.message; return; }

    chart.innerHTML = people.map((P, i) => chartHtml(P, mode === 'compat' ? (i ? '두 번째 분 명식' : '첫 번째 분 명식') : '사주 명식')).join('');
    btn.disabled = true;
    status.textContent = 'AI가 풀이를 쓰고 있습니다. 1~2분 걸릴 수 있습니다.';
    let text = '';
    try {
      const res = await fetch(FN_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode, people: people.map(payload), compat }) });
      if (!res.ok) throw new Error(await res.text() || `서버 오류 (${res.status})`);
      const reader = res.body.getReader(), dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        ai.innerHTML = md(text);
      }
      status.textContent = '';
    } catch (err) {
      status.textContent = 'AI 풀이를 받지 못했습니다: ' + err.message;
    } finally {
      btn.disabled = false;
    }
  }

  function syncForm() {
    $('#sj-p2').hidden = $('#sj-mode').value !== 'compat';
    [1, 2].forEach(n => {
      $(`#p${n}-leap-wrap`).hidden = $(`#p${n}-cal`).value !== 'lunar';
      $(`#p${n}-time`).disabled = $(`#p${n}-tunk`).checked;
    });
  }

  document.querySelectorAll('.sj-city').forEach(sel => {
    sel.innerHTML = '<option value="">모름 (서울 기준)</option>' + Object.keys(Core.CITY_LON).map(c => `<option>${c}</option>`).join('');
  });
  document.querySelectorAll('#sj-form select, #sj-form input[type=checkbox]').forEach(el => el.addEventListener('change', syncForm));
  $('#sj-form').addEventListener('submit', run);
  syncForm();
})();
