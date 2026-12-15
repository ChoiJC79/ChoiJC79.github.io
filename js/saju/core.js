// 사주 계산 핵심(진태양시 보정·명식·개수·세운·자미두수·궁합): node CLI와 브라우저가 함께 쓴다
'use strict';
(function (root) {
  /**
   * @param deps { Solar, Lunar, LunarUtil, SD(SajuDoctor), ZW(자미두수 모듈) }
   */
  function create(deps) {
    const { Solar, Lunar, LunarUtil, SD, ZW } = deps;
    const KO = SD.constants;
    const POS = { year: '연', month: '월', day: '일', hour: '시' };
    const PILLARS = ['year', 'month', 'day', 'hour'];
    const BRANCH_MAIN = { 子: '癸', 丑: '己', 寅: '甲', 卯: '乙', 辰: '戊', 巳: '丙', 午: '丁', 未: '己', 申: '庚', 酉: '辛', 戌: '戊', 亥: '壬' };

    // 진태양시: 한국 표준시는 동경 135° 기준. 보정(분) = (출생지 경도 − 135) × 4
    const KST_MERIDIAN = 135;
    const CITY_LON = {
      '서울': 126.98, '인천': 126.70, '수원': 127.03, '춘천': 127.73, '원주': 127.92, '강릉': 128.90,
      '대전': 127.39, '세종': 127.29, '청주': 127.49, '충주': 127.93, '제천': 128.19, '천안': 127.11,
      '전주': 127.15, '군산': 126.74, '광주': 126.85, '목포': 126.39, '순천': 127.49, '여수': 127.66,
      '대구': 128.60, '안동': 128.73, '구미': 128.34, '포항': 129.36, '경주': 129.22,
      '부산': 129.08, '울산': 129.31, '창원': 128.68, '진주': 128.11, '김해': 128.89, '제주': 126.53,
      '평양': 125.75, '개성': 126.55
    };
    const DEFAULT_LON = CITY_LON['서울'];
    const lonOffsetMin = (lon) => Math.round((lon - KST_MERIDIAN) * 4);

    // 개수 기반 요약 (소수점 가중치 대신 실제 글자 개수)
    const GROUP = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };
    function buildCounts(r) {
      const pillars = PILLARS.map(k => r.manse[k]);
      const ohaeng = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
      pillars.forEach(p => { ohaeng[p.stemOhaeng]++; ohaeng[p.branchOhaeng]++; });
      const shipsinDetail = { 비견: 0, 겁재: 0, 식신: 0, 상관: 0, 편재: 0, 정재: 0, 편관: 0, 정관: 0, 편인: 0, 정인: 0 };
      const shipsinGroup = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
      pillars.forEach(p => [p.stemShipsinKo, p.branchShipsinKo].forEach(s => {
        if (s && s in shipsinDetail) { shipsinDetail[s]++; shipsinGroup[GROUP[s]]++; }
      }));
      const grade = (n) => ['없음', '약함', '보통', '강함'][n] || '과다';
      const ohaengGrade = {}; Object.keys(ohaeng).forEach(k => ohaengGrade[k] = grade(ohaeng[k]));
      const shipsinGroupGrade = {}; Object.keys(shipsinGroup).forEach(k => shipsinGroupGrade[k] = grade(shipsinGroup[k]));
      const reason = (r.yongshin && r.yongshin.reason) || '';
      return {
        ohaeng, ohaengGrade, lacking: Object.keys(ohaeng).filter(k => ohaeng[k] === 0),
        shipsinDetail, shipsinGroup, shipsinGroupGrade,
        missingShipsin: Object.keys(shipsinGroup).filter(k => shipsinGroup[k] === 0),
        sinKangYak: /신강/.test(reason) ? '신강' : /신약/.test(reason) ? '신약' : '중화'
      };
    }

    // 세운: 특정 연도 간지(입춘 기준)를 원국과 대조
    function seun(r, year) {
      const ganzhi = Solar.fromYmd(year, 6, 1).getLunar().getYearInGanZhiByLiChun();
      const stem = ganzhi[0], branch = ganzhi[1];
      const dayStem = r.palja.dayPillar.stem;
      const withNatal = [];
      PILLARS.forEach(k => {
        const p = r.manse[k];
        SD.pairRelations(stem, p.stem).filter(x => x.startsWith('천간')).forEach(t => withNatal.push(`${POS[k]}간 ${stem}${p.stem} ${t}`));
        SD.pairRelations(branch, p.branch).filter(x => !x.startsWith('천간')).forEach(t => withNatal.push(`${POS[k]}지 ${branch}${p.branch} ${t}`));
      });
      return {
        year, ganZhi: ganzhi,
        stemShipsinKo: KO.SHIPSIN_KO[SD.getShipsin(dayStem, stem)],
        branchShipsinKo: KO.SHIPSIN_KO[SD.getShipsin(dayStem, BRANCH_MAIN[branch])],
        withNatal
      };
    }

    /**
     * 한 사람 계산.
     * a: { year, month, day, hour, minute, hourGiven, gender, genderGiven, isLunar, isLeap, lon, lonLabel, lonOff }
     *    hour가 없으면 정오, gender가 없으면 '남'으로 가정. a에 보정 내역이 덧붙는다.
     * 잘못된 입력이면 Error를 던진다.
     */
    function compute(a, years) {
      if (!a.year || !a.month || !a.day) throw new Error('생년월일(YYYY-MM-DD)이 필요합니다.');
      if (!a.gender) a.gender = '남';
      if (a.hour == null) { a.hour = 12; a.minute = 0; }
      a.minute = a.minute || 0;
      const lunarMonthArg = a.isLeap ? -a.month : a.month; // lunar-javascript는 윤달을 음수 달로 받음

      a.offsetMin = 0;
      let calc = { year: a.year, month: a.isLunar ? lunarMonthArg : a.month, day: a.day, hour: a.hour, minute: a.minute, isLunar: a.isLunar };
      if (!a.lonOff) {
        if (a.lon == null) { a.lon = DEFAULT_LON; a.lonLabel = `서울(기본) ${DEFAULT_LON}°E`; }
        a.offsetMin = lonOffsetMin(a.lon);
        let sy = a.year, sm = a.month, sd = a.day, sh = a.hour, smin = a.minute;
        if (a.isLunar) {
          const s = Lunar.fromYmdHms(a.year, lunarMonthArg, a.day, a.hour, a.minute, 0).getSolar();
          sy = s.getYear(); sm = s.getMonth(); sd = s.getDay(); sh = s.getHour(); smin = s.getMinute();
        }
        a.solarBefore = { year: sy, month: sm, day: sd, hour: sh, minute: smin };
        const d = new Date(sy, sm - 1, sd, sh, smin + a.offsetMin, 0);
        a.solarAfter = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), minute: d.getMinutes() };
        a.dateShifted = (a.solarAfter.day !== sd || a.solarAfter.month !== sm || a.solarAfter.year !== sy);
        calc = Object.assign({}, a.solarAfter, { isLunar: false });
      }

      const result = SD.analyze(Object.assign({}, calc, { gender: a.gender }));
      SD.enrichManse(result);

      // 자미두수: 시각을 모르면 명궁을 정할 수 없으므로 만들지 않음
      let ziwei = null;
      if (a.hourGiven) {
        const lunar = calc.isLunar
          ? Lunar.fromYmdHms(calc.year, calc.month, calc.day, calc.hour, calc.minute, 0)
          : Solar.fromYmdHms(calc.year, calc.month, calc.day, calc.hour, calc.minute, 0).getLunar();
        ziwei = ZW.createChart({
          yearGan: lunar.getYearGan(),
          lunarMonth: Math.abs(lunar.getMonth()), lunarDay: lunar.getDay(),
          hourZhi: result.palja.hourPillar.branch, gender: a.gender, birthYear: result.meta.solar.y,
          nayin: (gz) => LunarUtil.NAYIN[gz]
        });
        ziwei.leapMonth = lunar.getMonth() < 0;
        ziwei.liunian = years.map(y => ZW.liunian(ziwei, result.meta.solar.y, y));
      }

      return { input: a, result, counts: buildCounts(result), ziwei, seun: years.map(y => seun(result, y)) };
    }

    // 궁합: 계산으로 나오는 사실만 모은다 (점수는 매기지 않음)
    const SPOUSE_GROUP = { 남: '재성', 여: '관성' };
    function compat(A, B) {
      const a = A.result, b = B.result;
      const dA = a.palja.dayPillar, dB = b.palja.dayPillar;
      const yA = a.palja.yearPillar, yB = b.palja.yearPillar;
      const asKo = (me, other) => KO.SHIPSIN_KO[SD.getShipsin(me, other)];
      const fill = (from, to) => to.counts.lacking.filter(k => from.counts.ohaeng[k] >= 2);
      const yongIn = (me, other) => ({ yongshin: me.result.yongshin.ohaeng, countInOther: other.counts.ohaeng[me.result.yongshin.ohaeng] });
      const spouse = (me, other) => {
        const s = asKo(me.result.palja.dayPillar.stem, other.result.palja.dayPillar.stem);
        return { otherDayStemAs: s, isSpouseStar: GROUP[s] === SPOUSE_GROUP[me.input.gender] };
      };
      const items = (who, r) => PILLARS.map(k => ({ label: who + POS[k], stem: r.manse[k].stem, branch: r.manse[k].branch }));
      return {
        dayStem: { chars: dA.stem + dB.stem, relations: SD.pairRelations(dA.stem, dB.stem), AseesB: asKo(dA.stem, dB.stem), BseesA: asKo(dB.stem, dA.stem) },
        dayBranch: { chars: dA.branch + dB.branch, relations: SD.pairRelations(dA.branch, dB.branch).filter(x => !x.startsWith('천간')) },
        yearBranch: { chars: yA.branch + yB.branch, relations: SD.pairRelations(yA.branch, yB.branch).filter(x => !x.startsWith('천간')) },
        crossRelations: SD.findRelations(items('A', a).concat(items('B', b))).pairs
          .filter(p => { const [x, y] = p.between.split('-'); return x[0] !== y[0]; }), // A와 B 사이 관계만
        ohaengFill: { AfillsB: fill(A, B), BfillsA: fill(B, A) },
        yongshin: { A: yongIn(A, B), B: yongIn(B, A) },
        spouseStar: { A: spouse(A, B), B: spouse(B, A) }
      };
    }

    return { CITY_LON, compute, compat, PILLARS, POS };
  }

  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SajuCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
