/* 综合实验台 1.0
 * 一个烧杯：投固体/液体/气体；加水溶解并电离；离子反应；加热；拖动。
 * 依赖 engine.js（离子反应规则）。
 */
(function () {
  'use strict';

  var ENG = window.IonLab;
  if (!ENG) return;

  var SUBS = '₀₁₂₃₄₅₆₇₈₉';
  function pretty(f) {
    return String(f).replace(/([A-Za-z)])(\d+)/g, function (m, a, b) {
      return a + b.split('').map(function (d) { return SUBS[+d]; }).join('');
    });
  }

  /* ---------- 物质表 ---------- */
  var SUB = {
    Na:   { n: '钠', k: 's', cat: '金属', color: '#d8d2c2', size: 18 },
    Mg:   { n: '镁', k: 's', cat: '金属', color: '#d5d8da', size: 18 },
    Fe:   { n: '铁', k: 's', cat: '金属', color: '#8f9499', size: 18 },
    Cu:   { n: '铜', k: 's', cat: '金属', color: '#b05a2a', size: 18 },
    C:    { n: '木炭', k: 's', cat: '非金属', color: '#333333', size: 9 },
    S:    { n: '硫粉', k: 's', cat: '非金属', color: '#e3c53a', size: 9 },
    CaO:  { n: '生石灰', k: 's', cat: '氧化物', color: '#efece0', size: 11 },
    CuO:  { n: '氧化铜', k: 's', cat: '氧化物', color: '#2f2f2f', size: 11 },
    Fe2O3:{ n: '氧化铁', k: 's', cat: '氧化物', color: '#8f3a1f', size: 11 },
    CaCO3:{ n: '碳酸钙', k: 's', cat: '盐与碱', color: '#f2f0e4', size: 10 },
    'Cu(OH)2': { n: '氢氧化铜', k: 's', cat: '盐与碱', color: '#4a90c2', size: 10 },
    NaHCO3:{ n: '碳酸氢钠', k: 's', cat: '盐与碱', color: '#f2f0e4', size: 10 },
    NaCl: { n: '氯化钠', k: 's', cat: '盐与碱', color: '#f7f6ec', size: 10, soluble: true, diss: { Na: 1, Cl: 1 } },
    CuSO4:{ n: '硫酸铜', k: 's', cat: '盐与碱', color: '#3b82c4', size: 10, soluble: true, diss: { Cu: 1, SO4: 1 } },
    AgNO3:{ n: '硝酸银', k: 's', cat: '盐与碱', color: '#f7f5ea', size: 10, soluble: true, diss: { Ag: 1, NO3: 1 } },
    Na2CO3:{ n: '碳酸钠', k: 's', cat: '盐与碱', color: '#f4f2e6', size: 10, soluble: true, diss: { Na: 2, CO3: 1 } },
    NaOH: { n: '氢氧化钠', k: 's', cat: '盐与碱', color: '#f7f5ea', size: 10, soluble: true, diss: { Na: 1, OH: 1 } },
    Sugar:{ n: '蔗糖', k: 's', cat: '盐与碱', color: '#fbf9ef', size: 10, soluble: true, diss: null },
    H2O:  { n: '水', k: 'l', cat: '液体', color: '#dcefe9', water: true },
    HCl:  { n: '盐酸', k: 'l', cat: '液体', color: '#eef6f2', water: true, diss: { H: 2, Cl: 2 } },
    H2SO4:{ n: '稀硫酸', k: 'l', cat: '液体', color: '#eef6f2', water: true, diss: { H: 4, SO4: 2 } },
    CO2:  { n: '二氧化碳', k: 'g', cat: '气体', color: '#dfe9e4' },
    O2:   { n: '氧气', k: 'g', cat: '气体', color: '#e3eef8' },
    H2:   { n: '氢气', k: 'g', cat: '气体', color: '#e8f0f4' }
  };
  /* 只作为产物出现 */
  SUB.Ag = { n: '银', k: 's', color: '#d9d9d9', size: 12 };
  SUB.FeS = { n: '硫化亚铁', k: 's', color: '#3d3d38', size: 11 };
  SUB.AgCl = { n: '氯化银', k: 's', color: '#f7f6ea', size: 8 };
  SUB['Fe(OH)3'] = { n: '氢氧化铁', k: 's', color: '#a0522d', size: 8 };
  SUB['Ag2O'] = { n: '氧化银', k: 's', color: '#5a4632', size: 8 };

  var PALETTE_CATS = ['金属', '非金属', '氧化物', '盐与碱', '液体', '气体'];
  var PALETTE = Object.keys(SUB).filter(function (f) { return !!SUB[f].cat; });

  var ION_LABEL = {};
  ENG.CATIONS.concat(ENG.ANIONS).forEach(function (i) { ION_LABEL[i.id] = i.label; });

  var CATION_IDS = ENG.CATIONS.map(function (i) { return i.id; });
  var ANION_IDS = ENG.ANIONS.map(function (i) { return i.id; });

  /* ---------- 状态 ---------- */
  var S = {
    chunks: [],
    ions: [],        // 粒子
    counts: {},      // 离子计数
    gases: {},       // 气体计数
    gasTimers: {},
    precip: [],
    bubbles: [],
    drops: [],
    flashes: [],
    water: 0,
    heat: 1,
    t: 0,
    tint: [231, 243, 239],
    logCount: 0
  };

  /* ---------- 画布 ---------- */
  var canvas = document.getElementById('lab');
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  var PAD = 16, TOP = 56, BOTTOM = 64;
  var BL = 0, BR = 0, BT = 0, BB = 0, cx = 0;
  var lampTop = 0, lampBot = 0, baseY = 0, rodX = 0;

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = Math.max(260, Math.round(r.width));
    H = Math.max(260, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cx = Math.round(W * 0.56);
    var bw = Math.min(176, W * 0.46);
    BL = Math.round(cx - bw / 2);
    BR = Math.round(cx + bw / 2);
    BB = Math.round(H * 0.72);
    BT = Math.round(BB - Math.min(170, H * 0.42));
    lampTop = Math.round(BB + 44);
    lampBot = Math.round(H - 16);
    baseY = Math.round(H - 10);
    rodX = 34;
  }

  function liquidTop() {
    return BB - (BB - BT) * Math.min(0.8, S.water);
  }

  /* ---------- 投料 ---------- */
  function addSub(f) {
    var s = SUB[f];
    if (!s) return;

    if (s.k === 'l') {
      S.water = Math.min(0.8, Math.max(0.28, S.water + 0.25));
      if (s.diss) addIons(s.diss);
      ripples();
      dissolveSolids();
      schedule(350);
      refreshUI();
      return;
    }

    if (s.k === 'g') {
      S.gases[f] = (S.gases[f] || 0) + 1;
      spawnBubbles(f);
      schedule(500);
      refreshUI();
      return;
    }

    // 固体
    spawnChunk(f, null, null, 0, 0);
    if (S.water > 0.02 && s.soluble) dissolveSolids();
    schedule(400);
    refreshUI();
  }

  function spawnChunk(f, x, y, vx, vy) {
    var s = SUB[f] || { size: 10, color: '#ccc' };
    var size = s.size || 10;
    S.chunks.push({
      f: f,
      x: x == null ? BL + 20 + Math.random() * Math.max(10, BR - BL - 40) : x,
      y: y == null ? BB - 12 : y,
      vx: vx || 0,
      vy: vy || 0,
      size: size,
      r: size / 2 + 4,
      drag: false,
      dead: false,
      phase: Math.random() * 6.28
    });
  }

  /* ---------- 离子 ---------- */
  function addIons(map) {
    Object.keys(map).forEach(function (id) {
      var n = map[id];
      S.counts[id] = (S.counts[id] || 0) + n;
      for (var i = 0; i < n; i++) spawnIon(id);
    });
    refreshUI();
  }

  function spawnIon(id) {
    if (S.ions.length > 44) return;
    var a = Math.random() * Math.PI * 2;
    S.ions.push({
      id: id,
      x: BL + 20 + Math.random() * Math.max(10, BR - BL - 40),
      y: liquidTop() + 18 + Math.random() * Math.max(10, BB - liquidTop() - 36),
      vx: Math.cos(a) * 26,
      vy: Math.sin(a) * 26,
      r: 11,
      drag: false,
      dead: false
    });
  }

  function removeIon(id) {
    if (!S.counts[id]) return false;
    S.counts[id] -= 1;
    if (S.counts[id] <= 0) delete S.counts[id];
    for (var i = 0; i < S.ions.length; i++) {
      if (S.ions[i].id === id) { S.ions.splice(i, 1); break; }
    }
    return true;
  }

  function ionStyle(id) {
    var isCation = CATION_IDS.indexOf(id) >= 0;
    return isCation
      ? { fill: '#fbe7ca', stroke: '#cf9445', ink: '#6f3f06' }
      : { fill: '#d3ebe4', stroke: '#6aa99a', ink: '#0a4d40' };
  }

  /* ---------- 溶解 ---------- */
  function dissolveSolids() {
    if (S.water < 0.05) return;
    for (var i = S.chunks.length - 1; i >= 0; i--) {
      var c = S.chunks[i];
      var s = SUB[c.f];
      if (!s || !s.soluble) continue;

      S.chunks.splice(i, 1);
      S.flashes.push({ x: c.x, y: c.y, r: 6, life: 0.45 });

      if (s.diss) {
        addIons(s.diss);
        addLogLine(pretty(c.f) + ' 溶于水，电离成离子', '溶解');
      } else {
        addLogLine((s.n || pretty(c.f)) + ' 溶于水，但不电离（非电解质）', '溶解');
      }
    }
    refreshUI();
  }

  /* ---------- 反应 ---------- */
  function available(f) {
    return S.chunks.some(function (c) { return c.f === f; });
  }
  function takeSolid(f) {
    for (var i = 0; i < S.chunks.length; i++) {
      if (S.chunks[i].f === f) { S.chunks.splice(i, 1); return true; }
    }
    return false;
  }
  function ionCount(id) { return S.counts[id] || 0; }

  function checkIonIon() {
    for (var ci = 0; ci < CATION_IDS.length; ci++) {
      var c = CATION_IDS[ci];
      if (!ionCount(c)) continue;
      for (var ai = 0; ai < ANION_IDS.length; ai++) {
        var a = ANION_IDS[ai];
        if (!ionCount(a)) continue;
        var r = ENG.react(c, a);
        if (!r || r.verdict !== 'no') continue;

        removeIon(c);
        removeIon(a);
        reactEffect(r, null);
        addLogLine(r.eq, '离子反应', r.phen);
        return true;
      }
    }
    return false;
  }

  function checkMetalAcid() {
    if (!ionCount('H')) return false;
    var metals = ['Mg', 'Fe'];
    for (var i = 0; i < metals.length; i++) {
      var m = metals[i];
      if (!available(m) || ionCount('H') < 2) continue;
      takeSolid(m);
      removeIon('H'); removeIon('H');
      var ion = m === 'Mg' ? 'Mg' : 'Fe2';
      addIons({ [ion]: 1 });
      spawnBubbles('H2');
      addLogLine(pretty(m) + ' + 2H⁺ = ' + pretty(m === 'Mg' ? 'Mg²⁺' : 'Fe²⁺') + ' + H₂↑', '金属与酸', '产生气泡，金属逐渐溶解。');
      return true;
    }
    return false;
  }

  function checkMetalSalt() {
    var pairs = [
      { m: 'Fe', ion: 'Cu', out: 'Fe2', solid: 'Cu', eq: 'Fe + Cu²⁺ = Fe²⁺ + Cu' },
      { m: 'Fe', ion: 'Ag', out: 'Fe2', solid: 'Ag', eq: 'Fe + 2Ag⁺ = Fe²⁺ + 2Ag' },
      { m: 'Cu', ion: 'Ag', out: 'Cu', solid: 'Ag', eq: 'Cu + 2Ag⁺ = Cu²⁺ + 2Ag' }
    ];
    for (var i = 0; i < pairs.length; i++) {
      var p = pairs[i];
      if (!available(p.m) || !ionCount(p.ion)) continue;
      takeSolid(p.m);
      removeIon(p.ion);
      addIons({ [p.out]: 1 });
      spawnChunk(p.solid, null, null, 0, 0);
      addLogLine(p.eq, '置换反应', '金属表面析出' + SUB[p.solid].n + '。');
      return true;
    }
    return false;
  }

  function checkSolidAcid() {
    var rules = [
      { s: 'CaCO3', eq: 'CaCO₃ + 2H⁺ = Ca²⁺ + H₂O + CO₂↑', need: { H: 2 }, give: { Ca: 1 }, gas: 'CO2' },
      { s: 'NaHCO3', eq: 'NaHCO₃ + H⁺ = Na⁺ + H₂O + CO₂↑', need: { H: 1 }, give: { Na: 1 }, gas: 'CO2' },
      { s: 'Cu(OH)2', eq: 'Cu(OH)₂ + 2H⁺ = Cu²⁺ + 2H₂O', need: { H: 2 }, give: { Cu: 1 } },
      { s: 'CuO', eq: 'CuO + 2H⁺ = Cu²⁺ + H₂O', need: { H: 2 }, give: { Cu: 1 } },
      { s: 'CaO', eq: 'CaO + 2H⁺ = Ca²⁺ + H₂O', need: { H: 2 }, give: { Ca: 1 } },
      { s: 'Fe2O3', eq: 'Fe₂O₃ + 6H⁺ = 2Fe³⁺ + 3H₂O', need: { H: 6 }, give: { Fe3: 2 } }
    ];
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (!available(r.s)) continue;
      if (ionCount('H') < r.need.H) continue;
      takeSolid(r.s);
      for (var k = 0; k < r.need.H; k++) removeIon('H');
      addIons(r.give);
      if (r.gas) spawnBubbles(r.gas);
      addLogLine(r.eq, '酸与固体', '固体逐渐溶解' + (r.gas ? '，产生气泡' : '') + '。');
      return true;
    }
    return false;
  }

  function checkWaterReactions() {
    if (S.water < 0.05) return false;
    if (available('Na')) {
      takeSolid('Na');
      addIons({ Na: 1, OH: 1 });
      spawnBubbles('H2');
      S.flashes.push({ x: cx, y: liquidTop() + 20, r: 10, life: 0.5 });
      addLogLine('2Na + 2H₂O = 2Na⁺ + 2OH⁻ + H₂↑', '钠与水', '剧烈反应，熔成小球，发出嘶嘶声。');
      return true;
    }
    if (available('CaO')) {
      takeSolid('CaO');
      addIons({ Ca: 1, OH: 2 });
      addLogLine('CaO + H₂O = Ca²⁺ + 2OH⁻', '生石灰与水', '放出大量热。');
      return true;
    }
    return false;
  }

  function checkGasIon() {
    if (S.gases.CO2 && ionCount('OH') >= 2) {
      S.gases.CO2 -= 1;
      if (!S.gases.CO2) delete S.gases.CO2;
      removeIon('OH'); removeIon('OH');
      addIons({ CO3: 1 });
      addLogLine('CO₂ + 2OH⁻ = CO₃²⁻ + H₂O', '气体与碱', '气体被吸收。');
      return true;
    }
    return false;
  }

  function checkThermal() {
    if (S.heat < 2) return false;
    var dry = S.water < 0.05;

    if (S.heat >= 3 && available('CaCO3')) {
      takeSolid('CaCO3');
      spawnChunk('CaO', null, null, 0, -20);
      spawnBubbles('CO2');
      addLogLine('CaCO₃ = CaO + CO₂↑', '高温分解', '需要高温。');
      return true;
    }
    if (available('Cu(OH)2')) {
      takeSolid('Cu(OH)2');
      spawnChunk('CuO', null, null, 0, -20);
      addLogLine('Cu(OH)₂ = CuO + H₂O', '加热分解', '蓝色固体变黑。');
      return true;
    }
    if (available('NaHCO3')) {
      takeSolid('NaHCO3');
      spawnChunk('Na2CO3', null, null, 0, -20);
      spawnBubbles('CO2');
      addLogLine('2NaHCO₃ = Na₂CO₃ + H₂O + CO₂↑', '加热分解', '产生气体。');
      return true;
    }
    if (dry && available('Fe') && available('S')) {
      takeSolid('Fe'); takeSolid('S');
      spawnChunk('FeS', null, null, 0, -20);
      addLogLine('Fe + S = FeS', '固-固反应', '混合物加热后发红，生成黑色固体。');
      return true;
    }
    if (dry && S.heat >= 3 && available('C') && available('CuO')) {
      takeSolid('C'); takeSolid('CuO');
      spawnChunk('Cu', null, null, 0, -20);
      spawnBubbles('CO2');
      addLogLine('C + 2CuO = 2Cu + CO₂↑', '高温还原', '黑色变红色，产生气体。');
      return true;
    }
    return false;
  }

  function tick() {
    var n = 0;
    while (n < 3) {
      var fired = checkWaterReactions() || checkIonIon() || checkGasIon() ||
        checkMetalSalt() || checkMetalAcid() || checkSolidAcid() || checkThermal();
      if (!fired) break;
      n++;
    }
    if (n) schedule(550);
    refreshUI();
  }

  /* ---------- 效果 ---------- */
  function reactEffect(rule, at) {
    var x = at ? at.x : cx;
    var y = at ? at.y : liquidTop() + 40;
    S.flashes.push({ x: x, y: y, r: 8, life: 0.5 });

    if (rule.eq.indexOf('↓') >= 0) {
      var formula = rule.eq.split('=')[1].split('+')[0].replace(/[↓\s]/g, '').replace(/^\d+/, '');
      spawnChunk(formula, x, y, 0, 20);
      for (var i = 0; i < 6; i++) {
        S.precip.push({ x: x + (Math.random() - 0.5) * 30, y: y, r: 2 + Math.random() * 2, color: '#f4f2e6', settled: false });
      }
    }
    if (rule.eq.indexOf('↑') >= 0) spawnBubbles('CO2');
    if (rule.eq.indexOf('H₂O') >= 0 && rule.eq.indexOf('↓') < 0 && rule.eq.indexOf('↑') < 0) {
      S.drops.push({ x: x, y: y, life: 0.9 });
    }
  }

  function spawnBubbles(gas) {
    for (var i = 0; i < 5; i++) {
      S.bubbles.push({
        x: BL + 16 + Math.random() * Math.max(10, BR - BL - 32),
        y: BB - 8,
        r: 3 + Math.random() * 4,
        vy: -(20 + Math.random() * 20),
        phase: Math.random() * 6.28
      });
    }
    if (gas) {
      S.gases[gas] = (S.gases[gas] || 0) + 1;
      clearTimeout(S.gasTimers[gas]);
      S.gasTimers[gas] = setTimeout(function () {
        if (S.gases[gas]) {
          S.gases[gas] -= 1;
          if (!S.gases[gas]) delete S.gases[gas];
          refreshUI();
        }
      }, 6000);
    }
  }

  function ripples() {
    S.flashes.push({ x: cx, y: liquidTop(), r: 4, life: 0.5 });
  }

  /* ---------- 界面 ---------- */
  function addLogLine(eq, tag, phen) {
    var list = document.getElementById('log');
    var empty = list.querySelector('.empty');
    if (empty) empty.remove();
    var li = document.createElement('li');
    li.className = 'log-item';
    li.innerHTML = '<span class="dot"></span><div><code>' + eq + '</code>' +
      '<small>' + tag + (phen ? ' · ' + phen : '') + '</small></div>';
    list.insertBefore(li, list.firstChild);
    while (list.children.length > 10) list.removeChild(list.lastChild);
  }

  function refreshUI() {
    var solids = {};
    S.chunks.forEach(function (c) { solids[c.f] = (solids[c.f] || 0) + 1; });
    var parts = Object.keys(solids).map(function (f) {
      return (SUB[f] ? SUB[f].n : f) + (solids[f] > 1 ? '×' + solids[f] : '');
    });
    if (S.water > 0.02) parts.push('水');
    Object.keys(S.counts).forEach(function (id) {
      parts.push((ION_LABEL[id] || id) + '×' + S.counts[id]);
    });
    Object.keys(S.gases).forEach(function (g) {
      parts.push((SUB[g] ? SUB[g].n : g) + '×' + S.gases[g]);
    });

    var heatName = S.heat === 3 ? '喷灯' : S.heat === 2 ? '酒精灯' : '未加热';
    document.getElementById('status').textContent =
      (parts.length ? '烧杯里：' + parts.join('、') : '烧杯是空的') + ' · ' + heatName;

    document.querySelectorAll('.heat-toggle').forEach(function (b) {
      b.setAttribute('aria-pressed', String(+b.dataset.level === S.heat));
    });
  }

  function buildPalette() {
    var box = document.getElementById('shelf');
    PALETTE_CATS.forEach(function (cat) {
      var items = PALETTE.filter(function (f) { return SUB[f].cat === cat; });
      if (!items.length) return;
      var group = document.createElement('div');
      group.className = 'shelf-group';
      var h = document.createElement('h3');
      h.textContent = cat;
      group.appendChild(h);
      var row = document.createElement('div');
      row.className = 'shelf-row';
      items.forEach(function (f) {
        var s = SUB[f];
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'reagent';
        b.innerHTML = '<span class="f">' + pretty(f) + '</span><span class="n">' + s.n + '</span>';
        b.addEventListener('click', function () { addSub(f); });
        row.appendChild(b);
      });
      group.appendChild(row);
      box.appendChild(group);
    });
  }

  /* ---------- 物理 ---------- */
  function step(dt) {
    S.t += dt;

    // 固体：重力 + 杯底
    for (var i = 0; i < S.chunks.length; i++) {
      var c = S.chunks[i];
      if (c.drag) continue;
      c.vy += 260 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.x < BL + c.r) { c.x = BL + c.r; c.vx = Math.abs(c.vx) * 0.5; }
      if (c.x > BR - c.r) { c.x = BR - c.r; c.vx = -Math.abs(c.vx) * 0.5; }
      if (c.y > BB - c.r) {
        c.y = BB - c.r;
        c.vy *= -0.2;
        c.vx *= 0.9;
        if (Math.abs(c.vy) < 16) c.vy = 0;
      }
      if (c.y < BT + c.r) c.y = BT + c.r;
    }

    // 离子：漂移 + 杯壁
    for (var j = 0; j < S.ions.length; j++) {
      var ion = S.ions[j];
      if (ion.drag) continue;
      ion.x += ion.vx * dt;
      ion.y += ion.vy * dt;
      var vt = liquidTop() + 8;
      if (ion.x < BL + ion.r) { ion.x = BL + ion.r; ion.vx = Math.abs(ion.vx); }
      if (ion.x > BR - ion.r) { ion.x = BR - ion.r; ion.vx = -Math.abs(ion.vx); }
      if (ion.y < vt) { ion.y = vt; ion.vy = Math.abs(ion.vy); }
      if (ion.y > BB - ion.r) { ion.y = BB - ion.r; ion.vy = -Math.abs(ion.vy); }
    }

    // 气泡
    for (var b = S.bubbles.length - 1; b >= 0; b--) {
      var bu = S.bubbles[b];
      bu.y += bu.vy * dt;
      bu.x += Math.sin(S.t * 4 + bu.phase) * 10 * dt;
      if (bu.y < liquidTop() - 2) S.bubbles.splice(b, 1);
    }

    // 沉淀
    for (var p = 0; p < S.precip.length; p++) {
      var pr = S.precip[p];
      if (pr.settled) continue;
      pr.y += 30 * dt;
      if (pr.y > BB - 2) { pr.y = BB - 2; pr.settled = true; }
    }

    // 闪光 / 水滴
    for (var f = S.flashes.length - 1; f >= 0; f--) {
      S.flashes[f].r += 90 * dt;
      S.flashes[f].life -= dt;
      if (S.flashes[f].life <= 0) S.flashes.splice(f, 1);
    }
    for (var d = S.drops.length - 1; d >= 0; d--) {
      S.drops[d].life -= dt;
      if (S.drops[d].life <= 0) S.drops.splice(d, 1);
    }

    // 溶液颜色
    var base = [231, 243, 239];
    var color = S.counts.Cu ? [59, 130, 196] : S.counts.Fe3 ? [185, 121, 31] : S.counts.Fe2 ? [127, 168, 122] : base;
    for (var ci = 0; ci < 3; ci++) {
      var tr = color[ci] * 0.5 + base[ci] * 0.5;
      S.tint[ci] += (tr - S.tint[ci]) * Math.min(1, dt * 3);
    }
  }

  /* ---------- 绘制 ---------- */
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function beakerPath() {
    ctx.beginPath();
    ctx.moveTo(BL, BT + 10);
    ctx.quadraticCurveTo(BL - 7, BT + 3, BL - 1, BT - 2);
    ctx.lineTo(BR, BT);
    ctx.lineTo(BR, BB - 10);
    ctx.quadraticCurveTo(BR, BB, BR - 10, BB);
    ctx.lineTo(BL + 10, BB);
    ctx.quadraticCurveTo(BL, BB, BL, BB - 10);
    ctx.closePath();
  }

  function drawStand() {
    roundRect(rodX - 24, baseY, W - rodX - 2, 8, 4);
    ctx.fillStyle = '#7c7668';
    ctx.fill();
    ctx.fillStyle = '#8a8477';
    ctx.fillRect(rodX - 3, BT - 34, 6, baseY - BT + 34);
    ctx.fillRect(rodX, BB + 2, BL - 14 - rodX, 6);
    ctx.beginPath();
    ctx.ellipse(cx, BB + 9, (BR - BL) / 2 + 10, 7, 0, 0, 6.2832);
    ctx.strokeStyle = '#8a8477';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function drawGauze() {
    roundRect(BL - 12, BB + 2, BR - BL + 24, 5, 2);
    ctx.fillStyle = '#d8d2c2';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,110,90,.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawLamp() {
    ctx.beginPath();
    ctx.moveTo(cx - 22, lampTop + 10);
    ctx.quadraticCurveTo(cx - 30, lampTop + 30, cx - 27, lampBot - 6);
    ctx.quadraticCurveTo(cx - 26, lampBot, cx - 20, lampBot);
    ctx.lineTo(cx + 20, lampBot);
    ctx.quadraticCurveTo(cx + 26, lampBot, cx + 27, lampBot - 6);
    ctx.quadraticCurveTo(cx + 30, lampTop + 30, cx + 22, lampTop + 10);
    ctx.closePath();
    ctx.fillStyle = '#eaf2ef';
    ctx.fill();
    ctx.strokeStyle = '#9fb8b0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(168,208,198,.4)';
    ctx.fillRect(cx - 32, lampBot - 26, 64, 28);
    ctx.restore();

    roundRect(cx - 8, lampTop + 1, 16, 11, 4);
    ctx.fillStyle = '#dfe9e4';
    ctx.fill();
    ctx.strokeStyle = '#9fb8b0';
    ctx.stroke();

    ctx.strokeStyle = '#6d6252';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, lampTop + 3);
    ctx.lineTo(cx, lampTop - 2);
    ctx.stroke();

    if (S.heat >= 2) {
      var big = S.heat === 3;
      var base = lampTop - 2;
      var hgt = Math.max(16, (BB + 4) - base);
      var wob = Math.sin(S.t * 9) * 2;
      ctx.beginPath();
      ctx.moveTo(cx - (big ? 14 : 10), base);
      ctx.quadraticCurveTo(cx - 5 + wob, base - hgt * 0.5, cx + wob, base - hgt);
      ctx.quadraticCurveTo(cx + 5 + wob, base - hgt * 0.5, cx + (big ? 14 : 10), base);
      ctx.fillStyle = big ? 'rgba(120,170,235,.85)' : 'rgba(240,170,60,.9)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx - 4, base - 2);
      ctx.quadraticCurveTo(cx - 1 + wob, base - hgt * 0.35, cx + wob, base - hgt * 0.55);
      ctx.quadraticCurveTo(cx + 1 + wob, base - hgt * 0.35, cx + 4, base - 2);
      ctx.fillStyle = big ? 'rgba(235,245,255,.9)' : 'rgba(255,235,170,.95)';
      ctx.fill();
    }
  }

  function drawBeakerOutline() {
    beakerPath();
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    ctx.fill();
    ctx.strokeStyle = '#a9b6b0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(BL - 1, BT - 2);
    ctx.lineTo(BR, BT);
    ctx.strokeStyle = '#9fb0aa';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(120,135,128,.5)';
    ctx.lineWidth = 1;
    for (var i = 1; i <= 3; i++) {
      var y = BT + (BB - BT) * (i / 4);
      ctx.beginPath();
      ctx.moveTo(BR - 16, y);
      ctx.lineTo(BR - 4, y);
      ctx.stroke();
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#e6e0d1';
    ctx.fillRect(0, baseY + 6, W, H - baseY - 6);

    drawStand();
    drawLamp();
    drawGauze();

    var top = liquidTop();

    if (S.water > 0.02) {
      ctx.save();
      beakerPath();
      ctx.clip();
      ctx.fillStyle = 'rgb(' + S.tint.map(Math.round).join(',') + ')';
      ctx.fillRect(BL, top, BR - BL, BB - top);
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(BL, top);
      for (var x = BL; x <= BR; x += 6) {
        ctx.lineTo(x, top + Math.sin(x * 0.05 + S.t * 1.6) * 2);
      }
      ctx.strokeStyle = 'rgba(88,164,143,.4)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // 沉淀
    for (var p = 0; p < S.precip.length; p++) {
      var pr = S.precip[p];
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r, 0, 6.2832);
      ctx.fillStyle = pr.color;
      ctx.fill();
    }

    // 固体块（按颜色/大小区分）
    for (var i = 0; i < S.chunks.length; i++) {
      var c = S.chunks[i];
      var s = SUB[c.f] || { color: '#ccc', size: 10 };
      var half = c.size / 2;
      roundRect(c.x - half, c.y - half, c.size, c.size, 4);
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(50,42,28,.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (c.drag) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, half + 5, 0, 6.2832);
        ctx.strokeStyle = 'rgba(12,107,86,.6)';
        ctx.stroke();
      }

      if (c.size >= 14) {
        ctx.fillStyle = '#3a3a30';
        ctx.font = '700 8px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pretty(c.f), c.x, c.y + 0.5);
      }
    }

    // 离子
    for (var j = 0; j < S.ions.length; j++) {
      var ion = S.ions[j];
      var st = ionStyle(ion.id);
      ctx.beginPath();
      ctx.arc(ion.x, ion.y, ion.r, 0, 6.2832);
      ctx.fillStyle = st.fill;
      ctx.fill();
      ctx.strokeStyle = st.stroke;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = st.ink;
      ctx.font = '700 9px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ION_LABEL[ion.id] || ion.id, ion.x, ion.y + 0.5);
    }

    drawBeakerOutline();

    // 气泡
    for (var b = 0; b < S.bubbles.length; b++) {
      var bu = S.bubbles[b];
      ctx.beginPath();
      ctx.arc(bu.x, bu.y, bu.r, 0, 6.2832);
      ctx.fillStyle = 'rgba(216,241,234,.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(64,132,116,.7)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // 闪光
    for (var f = 0; f < S.flashes.length; f++) {
      var fl = S.flashes[f];
      ctx.globalAlpha = Math.max(0, fl.life / 0.5) * 0.5;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, fl.r, 0, 6.2832);
      ctx.strokeStyle = fl.color || '#0c6b56';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- 拖动 ---------- */
  var DRAG = { pointerId: null, obj: null, kind: '', ox: 0, oy: 0, samples: [] };

  function toCanvas(e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function pickObj(x, y) {
    var best = null, bd = 1e9, kind = '';
    S.chunks.forEach(function (c) {
      var d = Math.sqrt((c.x - x) * (c.x - x) + (c.y - y) * (c.y - y));
      if (d < c.size / 2 + 8 && d < bd) { bd = d; best = c; kind = 'chunk'; }
    });
    S.ions.forEach(function (ion) {
      var d = Math.sqrt((ion.x - x) * (ion.x - x) + (ion.y - y) * (ion.y - y));
      if (d < ion.r + 6 && d < bd) { bd = d; best = ion; kind = 'ion'; }
    });
    return best ? { obj: best, kind: kind } : null;
  }

  function endDrag(fling) {
    if (!DRAG.obj) return;
    var o = DRAG.obj;
    o.drag = false;
    if (fling) {
      var s = DRAG.samples;
      if (s.length >= 2) {
        var last = s[s.length - 1], ref = s[0];
        for (var i = s.length - 1; i >= 0; i--) if (last.t - s[i].t >= 70) { ref = s[i]; break; }
        var secs = (last.t - ref.t) / 1000;
        if (secs > 0.02) {
          var vx = (last.x - ref.x) / secs, vy = (last.y - ref.y) / secs;
          var sp = Math.sqrt(vx * vx + vy * vy);
          if (sp > 40) {
            if (sp > 800) { vx *= 800 / sp; vy *= 800 / sp; }
            o.vx = vx; o.vy = vy;
          }
        }
      }
    }
    DRAG.obj = null; DRAG.pointerId = null; DRAG.samples = [];
    canvas.style.cursor = 'grab';
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var p = toCanvas(e);
    var hit = pickObj(p.x, p.y);
    if (!hit) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    DRAG.pointerId = e.pointerId;
    DRAG.obj = hit.obj;
    DRAG.kind = hit.kind;
    DRAG.ox = hit.obj.x - p.x;
    DRAG.oy = hit.obj.y - p.y;
    DRAG.samples = [{ x: hit.obj.x, y: hit.obj.y, t: performance.now() }];
    hit.obj.drag = true;
    hit.obj.vx = 0; hit.obj.vy = 0;
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', function (e) {
    if (DRAG.obj && e.pointerId === DRAG.pointerId) {
      e.preventDefault();
      var p = toCanvas(e);
      var o = DRAG.obj;
      var minY = DRAG.kind === 'ion' ? liquidTop() + 8 : BT + 10;
      o.x = Math.max(BL + 10, Math.min(BR - 10, p.x + DRAG.ox));
      o.y = Math.max(minY, Math.min(BB - 10, p.y + DRAG.oy));
      DRAG.samples.push({ x: o.x, y: o.y, t: performance.now() });
      if (DRAG.samples.length > 12) DRAG.samples.shift();
      return;
    }
    if (e.pointerType === 'mouse') {
      var pt = toCanvas(e);
      canvas.style.cursor = pickObj(pt.x, pt.y) ? 'grab' : 'default';
    }
  });

  canvas.addEventListener('pointerup', function (e) {
    if (e.pointerId === DRAG.pointerId) endDrag(true);
  });
  canvas.addEventListener('pointercancel', function (e) {
    if (e.pointerId === DRAG.pointerId) endDrag(false);
  });
  canvas.addEventListener('lostpointercapture', function () {
    if (DRAG.obj) endDrag(false);
  });

  /* ---------- 定时器 ---------- */
  var pending = null;
  function schedule(delay) {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      tick();
    }, delay);
  }

  /* ---------- 复现模式 ---------- */
  var LIB = window.EquationData || null;
  var GAS_LIST = ['O2', 'H2', 'Cl2', 'CO2', 'CO', 'SO2', 'NH3', 'NO', 'NO2', 'H2S', 'SiF4'];
  var LIQ_LIST = ['H2O', 'CH3COOH', 'C2H5OH', 'CH3COOC2H5', 'H2SO4', 'HCl', 'HNO3'];
  var EXTRA_COLORS = ['#c9a27a', '#8fb3c9', '#b7a6c9', '#9cc9a9', '#c9b98f', '#c98f8f'];

  function hashStr(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h;
  }

  function ensureSub(f) {
    if (SUB[f]) return SUB[f];
    var gas = GAS_LIST.indexOf(f) >= 0;
    var liq = LIQ_LIST.indexOf(f) >= 0;
    var name = (LIB && LIB.NAMES && LIB.NAMES[f]) || f;
    var color = EXTRA_COLORS[Math.abs(hashStr(f)) % EXTRA_COLORS.length];
    SUB[f] = { n: name, k: gas ? 'g' : liq ? 'l' : 's', color: color, size: gas || liq ? 11 : 16 };
    return SUB[f];
  }

  function cleanTerm(t) {
    return t.trim()
      .replace(/[₀-₉]/g, function (c) { return String(SUBS.indexOf(c)); })
      .replace(/\((浓|稀|g|固|液|气)\)/g, '')
      .replace(/[↑↓]/g, '')
      .replace(/\s/g, '')
      .replace(/^\d+/, '');
  }

  function stageReactant(f) {
    var s = ensureSub(f);
    if (s.k === 'g') {
      S.gases[f] = (S.gases[f] || 0) + 1;
      spawnBubbles(f);
    } else if (s.k === 'l') {
      S.water = Math.min(0.8, Math.max(0.3, S.water + 0.25));
      if (s.diss) addIons(s.diss);
    } else {
      spawnChunk(f, null, null, 0, 0);
    }
  }

  function stageProduct(p) {
    if (p.gas) { spawnBubbles(p.f); return; }
    if (p.f === 'H2O') { S.water = Math.min(0.8, S.water + 0.04); return; }
    var s = ensureSub(p.f);
    if (s.k === 'l') { S.water = Math.min(0.8, S.water + 0.04); return; }
    if (s.diss && S.water > 0.05) { addIons(s.diss); return; }
    spawnChunk(p.f, null, null, 0, -20);
  }

  function conditionFx(cond) {
    var color = '#0c6b56';
    if (/点燃/.test(cond)) color = '#e8a33d';
    else if (/通电/.test(cond)) color = '#7aa8e8';
    else if (/加热|高温/.test(cond)) color = '#d96f2e';
    for (var i = 0; i < 4; i++) {
      S.flashes.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: BT + 30 + Math.random() * 40,
        r: 8 + i * 6,
        life: 0.5 + i * 0.1,
        color: color
      });
    }
  }

  function showBanner(e) {
    var el = document.getElementById('banner');
    el.hidden = false;
    el.innerHTML = '复现：<b>' + LIB.namesOf(e.eq) + '</b> · ' + (e.cond || '常温') +
      ' · <a href="equations.html">返回方程式库</a>';
  }

  function replay(id) {
    if (!LIB) return;
    var e = LIB.DATA[id];
    if (!e) return;

    resetAll();

    var parts = e.eq.split(/[=⇌]/);
    var rs = parts[0].split('+').map(cleanTerm).filter(Boolean);
    var ps = parts[1].split('+').map(function (t) {
      return { f: cleanTerm(t), gas: /↑/.test(t) };
    }).filter(function (p) { return p.f; });
    rs.forEach(function (f) { ensureSub(f); });

    var cond = e.cond || '';
    if (/点燃/.test(cond)) S.heat = 3;
    else if (/高温/.test(cond)) S.heat = 3;
    else if (/加热/.test(cond)) S.heat = 2;
    if (/点燃|通电|加热|高温/.test(cond)) conditionFx(cond);

    rs.forEach(stageReactant);
    showBanner(e);
    refreshUI();

    setTimeout(function () {
      ps.forEach(stageProduct);
      addLogLine(e.eq, '复现 · ' + (cond || '常温'), e.phen);
      refreshUI();
    }, 700);
  }

  function resetAll() {
    S.chunks = [];
    S.ions = [];
    S.counts = {};
    S.gases = {};
    S.precip = [];
    S.bubbles = [];
    S.flashes = [];
    S.drops = [];
    S.water = 0;
    S.heat = 1;
    document.getElementById('log').innerHTML = '<li class="empty">还没发生反应</li>';
    document.getElementById('banner').hidden = true;
    refreshUI();
  }

  /* ---------- 启动 ---------- */
  buildPalette();
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);

  document.querySelectorAll('.heat-toggle').forEach(function (b) {
    b.addEventListener('click', function () {
      S.heat = +b.dataset.level;
      refreshUI();
      if (S.heat >= 2) schedule(300);
    });
  });

  document.getElementById('btnClear').addEventListener('click', resetAll);

  refreshUI();
  var last = 0;
  function loop(ts) {
    var dt = last ? Math.min(0.033, (ts - last) / 1000) : 0.016;
    last = ts;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  window.LabSim = { add: addSub, state: S, solve: dissolveSolids, tick: tick };
})();
