/* 综合实验台 2.0 · 全物质 + 按方程式库判断反应
 * 依赖 equations-data.js：任何库里的反应，只要反应物和条件齐了就会发生。
 */
(function () {
  'use strict';

  var LIB = window.EquationData;
  if (!LIB) return;

  var SUBS = '₀₁₂₃₄₅₆₇₈₉';
  var toAscii = function (s) {
    return String(s).replace(/[₀-₉]/g, function (c) { return String(SUBS.indexOf(c)); });
  };
  var pretty = function (f) {
    return String(f).replace(/([A-Za-z)])(\d+)/g, function (m, a, b) {
      return a + b.split('').map(function (d) { return SUBS[+d]; }).join('');
    });
  };

  var GASES = ['H2', 'O2', 'N2', 'Cl2', 'Br2', 'I2', 'CO2', 'SO2', 'SO3', 'NH3', 'NO', 'NO2', 'CO', 'H2S', 'SiF4', 'CH4', 'C2H4'];
  var LIQUIDS = ['H2O', 'H2SO4', 'HNO3', 'CH3COOH', 'C2H5OH', 'CH3COOC2H5', 'HCl', 'H2O2'];

  var COLORS = {
    Fe: '#8f9499', Cu: '#b05a2a', Zn: '#a9b3ba', Mg: '#cfd4d6', Al: '#c9ced2', Na: '#ded8c8',
    K: '#d8d2c2', Ca: '#d5d8da', C: '#333333', S: '#e3c53a', P: '#8a3b2a', Si: '#7a7f84',
    CuO: '#2f2f2f', Fe2O3: '#8f3a1f', CaO: '#efece0', MgO: '#f2f1e6', Na2O: '#e9e5d5',
    Na2O2: '#efe0a0', CuSO4: '#3b82c4', FeCl3: '#8a4a1e', FeSO4: '#7fa87a', CuCl2: '#b07a3a',
    NaOH: '#f7f5ea', CaCO3: '#f2f0e4', BaSO4: '#f7f6ea', AgCl: '#f7f6ea', I2: '#5a3a1e',
    KMnO4: '#6a3f86', Cu: '#b05a2a', FeS: '#3d3d38'
  };
  var EXTRA = ['#c9a27a', '#8fb3c9', '#b7a6c9', '#9cc9a9', '#c9b98f', '#c98f8f', '#a9b7c9', '#c9b3a0'];

  /* ---------- 物质表 ---------- */
  var SUB = {};
  function ensureSub(f) {
    if (SUB[f]) return SUB[f];
    var conc = f.indexOf('|conc') > 0;
    var base = f.replace('|conc', '');
    var name = (conc ? '浓' : '') + ((LIB.NAMES && LIB.NAMES[base]) || base);
    var gas = GASES.indexOf(base) >= 0;
    var liq = LIQUIDS.indexOf(base) >= 0 || conc;
    var color = COLORS[base] || EXTRA[Math.abs(hash(f)) % EXTRA.length];
    SUB[f] = {
      f: f, n: name, state: gas ? 'g' : liq ? 'l' : 's',
      color: color, size: gas ? 11 : liq ? 12 : 15
    };
    return SUB[f];
  }
  function hash(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h;
  }

  function cleanTerm(t) {
    var conc = /\(浓\)/.test(t);
    var f = toAscii(t.trim()
      .replace(/\((浓|稀|g|固|液|气)\)/g, '')
      .replace(/[↑↓]/g, '')
      .replace(/\s/g, '')
      .replace(/^\d+/, ''));
    if (conc) f += '|conc';
    return f;
  }

  /* ---------- 反应表 ---------- */
  var RULES = LIB.DATA.map(function (e) {
    var parts = e.eq.split(/[=⇌]/);
    var rs = parts[0].split('+').map(cleanTerm);
    var ps = parts[1].split('+').map(function (t) {
      return { f: cleanTerm(t), gas: /↑/.test(t), solid: /↓/.test(t) };
    });
    var cond = e.cond || '';
    var need = 1;
    if (/点燃/.test(cond)) need = 4;
    else if (/通电/.test(cond)) need = 5;
    else if (/高温/.test(cond)) need = 3;
    else if (/加热/.test(cond)) need = 2;

    return {
      eq: e.eq, cond: cond, phen: e.phen, need: need,
      catalyst: /催化剂|MnO₂/.test(cond),
      cat: /MnO₂|MnO2/.test(cond) ? 'MnO2' : null,
      reactants: rs, products: ps
    };
  });

  var DRY = ['Fe', 'Cu', 'Zn', 'Mg', 'Al', 'Na', 'K', 'Ca', 'C', 'S', 'P', 'Si',
    'CuO', 'Fe2O3', 'CaO', 'MgO', 'Na2O', 'Na2O2', 'CaCO3', 'Cu(OH)2', 'Fe(OH)2', 'Fe(OH)3',
    'Ag', 'I2', 'Br2'];

  function needsWater(rule) {
    for (var i = 0; i < rule.reactants.length; i++) {
      var f = rule.reactants[i];
      if (f === 'H2O') continue;
      if (GASES.indexOf(f) >= 0) continue;
      if (DRY.indexOf(f) < 0) return true;
    }
    return false;
  }

  /* ---------- 状态 ---------- */
  var S = {
    present: {},      // f -> 份数
    water: 0,
    heat: 1,
    power: false,
    ignite: false,
    chunks: [],
    bubbles: [],
    precip: [],
    flashes: [],
    t: 0,
    tint: [231, 243, 239],
    last: { eq: '', t: 0 }
  };

  var canvas = document.getElementById('lab2');
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  var BL = 0, BR = 0, BT = 0, BB = 0, cx = 0;
  var lampTop = 0, lampBot = 0, baseY = 0, rodX = 0;
  var lampW = 52, lampH = 84, wickY = 0;

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = Math.max(260, Math.round(r.width));
    H = Math.max(260, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cx = Math.round(W * 0.56);
    baseY = Math.round(H - 10);
    var benchGap = Math.round(Math.max(52, Math.min(118, H * 0.28)));
    BB = Math.round(baseY - benchGap);
    var beakerH = Math.min(320, H * 0.55, BB - 24);
    BT = Math.round(BB - beakerH);
    var bw = Math.min(280, W * 0.55, Math.max(120, beakerH * 1.05));
    BL = Math.round(cx - bw / 2);
    BR = Math.round(cx + bw / 2);
    rodX = Math.max(36, BL - 76);
    lampBot = baseY - 2;
    lampH = Math.round(Math.min(beakerH * 0.42, lampBot - (BB + 30)));
    lampH = Math.max(38, lampH);
    lampW = Math.round(Math.min(66, Math.max(44, lampH * 0.62)));
    lampTop = lampBot - lampH;
    wickY = lampTop - 8;
  }

  function liquidTop() {
    return BB - (BB - BT) * Math.min(0.8, S.water);
  }

  /* ---------- 投料 ---------- */
  function add(f) {
    if (f === 'H2O') {
      S.water = Math.min(0.8, Math.max(0.3, S.water + 0.3));
      flashes();
      schedule(250);
      refreshUI();
      return;
    }
    var s = ensureSub(f);
    S.present[f] = (S.present[f] || 0) + 1;

    if (s.state === 'g') {
      bubbles();
    } else if (s.state === 'l') {
      S.water = Math.min(0.8, Math.max(0.3, S.water + 0.25));
      flashes();
    } else {
      chunks(f);
    }
    schedule(300);
    refreshUI();
  }

  function chunks(f) {
    var s = ensureSub(f);
    S.chunks.push({
      f: f, x: BL + 24 + Math.random() * Math.max(10, BR - BL - 48),
      y: BB - 14, r: 10, drag: false, phase: Math.random() * 6.28
    });
    if (S.chunks.length > 18) S.chunks.shift();
  }

  function bubbles() {
    for (var i = 0; i < 6; i++) {
      S.bubbles.push({
        x: BL + 20 + Math.random() * Math.max(10, BR - BL - 40),
        y: BB - 8, r: 3 + Math.random() * 4,
        vy: -(18 + Math.random() * 20), phase: Math.random() * 6.28
      });
    }
  }

  function flashes(color) {
    S.flashes.push({ x: cx, y: liquidTop() + 20, r: 6, life: 0.5, color: color });
  }

  /* ---------- 反应判断 ---------- */
  function has(f) { return (S.present[f] || 0) > 0; }

  function conditionOK(rule, action) {
    if (action === 'ignite') return rule.need === 4;
    if (rule.need === 4) return false;
    if (rule.need === 5) return S.power;
    if (rule.need === 3) return S.heat >= 3;
    if (rule.need === 2) return S.heat >= 2;
    return true;
  }

  function pickRule(action) {
    var now = performance.now();
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i];
      if (S.last.eq === r.eq && now - S.last.t < 1800) continue;
      if (!conditionOK(r, action)) continue;
      if (r.cat && !has(r.cat)) continue;
      if (needsWater(r) && S.water < 0.05) continue;

      var ok = true;
      for (var j = 0; j < r.reactants.length; j++) {
        var f = r.reactants[j];
        if (f === 'H2O') { if (S.water < 0.05) { ok = false; break; } continue; }
        if (!has(f)) { ok = false; break; }
      }
      if (ok) return r;
    }
    return null;
  }

  function apply(rule) {
    S.last = { eq: rule.eq, t: performance.now() };
    rule.reactants.forEach(function (f) {
      if (f === 'H2O') { S.water = Math.max(0, S.water - 0.08); return; }
      S.present[f] = (S.present[f] || 0) - 1;
      if (!S.present[f]) delete S.present[f];
    });

    var gases = 0;
    rule.products.forEach(function (p) {
      var base = p.f;
      if (p.gas) { gases++; return; }
      if (base === 'H2O') { S.water = Math.min(0.8, S.water + 0.03); return; }
      S.present[base] = (S.present[base] || 0) + 1;
      if (p.solid) {
        S.precip.push({ x: BL + 30 + Math.random() * Math.max(10, BR - BL - 60), y: BB - 20, r: 3, settled: false });
      } else {
        chunks(base);
      }
    });

    if (gases) bubbles();
    flashes(rule.need === 4 ? '#e8a33d' : rule.need === 5 ? '#7aa8e8' : '#0c6b56');
    addLog(rule);
    refreshUI();
  }

  function tick(action) {
    var n = 0;
    while (n < 2) {
      var r = pickRule(action);
      if (!r) break;
      apply(r);
      n++;
    }
    if (n) schedule(700);
    refreshUI();
  }

  /* ---------- 界面 ---------- */
  function addLog(rule) {
    var list = document.getElementById('log');
    var empty = list.querySelector('.empty');
    if (empty) empty.remove();
    var li = document.createElement('li');
    li.className = 'log-item';
    li.innerHTML = '<span class="dot"></span><div><code>' + rule.eq + '</code>' +
      '<small>' + (rule.cond || '常温') + ' · ' + rule.phen + '</small></div>';
    list.insertBefore(li, list.firstChild);
    while (list.children.length > 10) list.removeChild(list.lastChild);

    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          type: 'lab:log', eq: rule.eq, cond: rule.cond, phen: rule.phen
        }, '*');
      }
    } catch (err) {}
  }

  function refreshUI() {
    var parts = [];
    var keys = Object.keys(S.present);
    keys.forEach(function (f) {
      var n = S.present[f];
      parts.push(ensureSub(f).n + (n > 1 ? '×' + n : ''));
    });
    if (S.water > 0.02) parts.push('水');
    var heat = S.power ? '通电' : S.heat === 3 ? '喷灯' : S.heat === 2 ? '酒精灯' : '未加热';
    document.getElementById('status').textContent =
      (parts.length ? '烧杯里：' + parts.join('、') : '烧杯是空的') + ' · ' + heat;
    document.querySelectorAll('.heat-toggle').forEach(function (b) {
      b.setAttribute('aria-pressed', String(+b.dataset.level === S.heat));
    });
  }

  var ALL = Object.keys(LIB.NAMES).concat(['H2SO4|conc', 'HNO3|conc']).sort();

  var CAT = {
    '常用': ['Fe', 'Cu', 'HCl', 'H2SO4', 'NaOH', 'CuSO4', 'AgNO3', 'Na2CO3', 'CaCO3',
      'CO2', 'O2', 'H2O', 'H2O2', 'Na', 'Mg', 'Zn', 'CaO', 'CuO', 'Fe2O3',
      'NaCl', 'BaCl2', 'CH3COOH', 'C2H5OH', 'KMnO4'],
    '金属': ['Ag', 'Al', 'Ca', 'Cu', 'Fe', 'K', 'Mg', 'Na', 'Zn'],
    '非金属': ['C', 'S', 'P', 'Si', 'H2', 'O2', 'N2', 'Cl2', 'Br2', 'I2'],
    '氧化物': ['Al2O3', 'CaO', 'CO', 'CO2', 'CuO', 'Fe2O3', 'Fe3O4', 'MgO', 'MnO2',
      'Na2O', 'Na2O2', 'NO', 'NO2', 'P2O5', 'SiO2', 'SO2', 'SO3'],
    '酸': ['H2SO4', 'H2SO4|conc', 'HCl', 'HNO3', 'HNO3|conc', 'H2CO3', 'H2SO3',
      'H2S', 'HClO', 'HF', 'H2SiO3', 'CH3COOH'],
    '碱': ['NaOH', 'KOH', 'Ca(OH)2', 'Ba(OH)2', 'Mg(OH)2', 'Cu(OH)2', 'Fe(OH)2', 'Fe(OH)3'],
    '有机物': ['CH4', 'C2H4', 'C2H5OH', 'CH3CHO', 'CH3COOC2H5', 'CH3COONa', 'CH2BrCH2Br']
  };
  var listed = {};
  Object.keys(CAT).forEach(function (k) {
    if (k === '常用') return;
    CAT[k].forEach(function (f) { listed[f] = 1; });
  });
  CAT['盐'] = ALL.filter(function (f) { return !listed[f]; });

  var uiCat = '常用';
  var uiQuery = '';

  function renderShelf() {
    var box = document.getElementById('shelf');
    var list = uiQuery
      ? ALL.filter(function (f) {
          var name = (ensureSub(f).n || '') + f;
          return name.toLowerCase().indexOf(uiQuery.toLowerCase()) >= 0;
        })
      : (CAT[uiCat] || []).slice();

    list.sort(function (a, b) {
      var an = ensureSub(a).n;
      var bn = ensureSub(b).n;
      if (uiQuery) {
        var ra = an === uiQuery ? 0 : an.indexOf(uiQuery) === 0 ? 1 : 2;
        var rb = bn === uiQuery ? 0 : bn.indexOf(uiQuery) === 0 ? 1 : 2;
        if (ra !== rb) return ra - rb;
      }
      return an.localeCompare(bn, 'zh-Hans-CN');
    });

    box.innerHTML = '';
    if (!list.length) {
      box.innerHTML = '<p class="empty">没找到这种物质</p>';
      return;
    }
    list.forEach(function (f) {
      var s = ensureSub(f);
      var label = f.indexOf('|conc') > 0 ? '浓' + pretty(f.replace('|conc', '')) : pretty(f);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'reagent';
      b.innerHTML = '<span class="f">' + label + '</span><span class="n">' + s.n + '</span>';
      b.addEventListener('click', function () { add(f); });
      box.appendChild(b);
    });
  }

  function buildPalette() {
    var tabs = document.getElementById('cats');
    ['常用', '金属', '非金属', '氧化物', '酸', '碱', '盐', '有机物'].forEach(function (cat) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat-chip';
      b.dataset.cat = cat;
      b.textContent = cat;
      b.addEventListener('click', function () {
        uiCat = cat;
        uiQuery = '';
        document.getElementById('search').value = '';
        refreshTabs();
        renderShelf();
      });
      tabs.appendChild(b);
    });

    document.getElementById('search').addEventListener('input', function (e) {
      uiQuery = e.target.value.trim();
      renderShelf();
    });

    refreshTabs();
    renderShelf();
  }

  function refreshTabs() {
    document.querySelectorAll('.cat-chip').forEach(function (b) {
      b.setAttribute('aria-pressed', String(!uiQuery && b.dataset.cat === uiCat));
    });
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
    var baseW = 120;

    // 底座：只占立杆周围一小段，不再横贯整块画布
    roundRect(rodX - baseW / 2, baseY, baseW, 9, 4.5);
    ctx.fillStyle = '#6f6a5e';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.fillRect(rodX - baseW / 2 + 8, baseY + 1, baseW - 16, 2);

    // 立杆
    ctx.fillStyle = '#8a8477';
    ctx.fillRect(rodX - 3.5, BT - 34, 7, baseY - (BT - 34));

    // 十字夹 + 横臂
    ctx.fillStyle = '#7c7668';
    roundRect(rodX - 9, BB - 5, 18, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#8a8477';
    ctx.fillRect(rodX + 6, BB + 2, Math.max(10, BL - 12 - (rodX + 6)), 6);

    // 石棉网
    ctx.beginPath();
    ctx.ellipse(cx, BB + 9, (BR - BL) / 2 + 10, 7, 0, 0, 6.2832);
    ctx.strokeStyle = '#8a8477';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, BB + 9, (BR - BL) / 2 + 5, 4.5, 0, 0, 6.2832);
    ctx.strokeStyle = 'rgba(138,132,119,.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawLamp() {
    var halfTop = lampW * 0.40;
    var halfBot = lampW * 0.50;

    ctx.beginPath();
    ctx.moveTo(cx - halfTop, lampTop + 10);
    ctx.quadraticCurveTo(cx - halfBot, lampTop + lampH * 0.55, cx - halfBot, lampBot - 7);
    ctx.quadraticCurveTo(cx - halfBot, lampBot, cx - halfBot + 7, lampBot);
    ctx.lineTo(cx + halfBot - 7, lampBot);
    ctx.quadraticCurveTo(cx + halfBot, lampBot, cx + halfBot, lampBot - 7);
    ctx.quadraticCurveTo(cx + halfBot, lampTop + lampH * 0.55, cx + halfTop, lampTop + 10);
    ctx.closePath();
    ctx.fillStyle = '#eaf2ef';
    ctx.fill();
    ctx.strokeStyle = '#9fb8b0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(168,208,198,.4)';
    ctx.fillRect(cx - halfBot, lampBot - lampH * 0.34, lampW, lampH * 0.34);
    ctx.restore();

    var neckW = lampW * 0.26;
    roundRect(cx - neckW / 2, lampTop + 1, neckW, 11, 4);
    ctx.fillStyle = '#dfe9e4';
    ctx.fill();
    ctx.strokeStyle = '#9fb8b0';
    ctx.stroke();

    ctx.fillStyle = '#5b554a';
    ctx.fillRect(cx - 2.5, wickY, 5, 8);

    if (S.heat >= 2) {
      var big = S.heat === 3;
      var base = wickY + 2;
      var hgt = Math.max(18, base - (BB + 2));
      var wob = Math.sin(S.t * 9) * 2;
      var halfW = Math.max(8, lampW * 0.20);

      ctx.beginPath();
      ctx.moveTo(cx - halfW, base);
      ctx.quadraticCurveTo(cx - halfW * 0.4 + wob, base - hgt * 0.55, cx + wob, base - hgt);
      ctx.quadraticCurveTo(cx + halfW * 0.4 + wob, base - hgt * 0.55, cx + halfW, base);
      ctx.fillStyle = big ? 'rgba(120,170,235,.85)' : 'rgba(240,170,60,.9)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx - halfW * 0.45, base);
      ctx.quadraticCurveTo(cx - halfW * 0.2 + wob * 0.6, base - hgt * 0.38, cx + wob * 0.6, base - hgt * 0.62);
      ctx.quadraticCurveTo(cx + halfW * 0.2 + wob * 0.6, base - hgt * 0.38, cx + halfW * 0.45, base);
      ctx.fillStyle = big ? 'rgba(220,238,255,.9)' : 'rgba(255,238,190,.95)';
      ctx.fill();
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#e6e0d1';
    ctx.fillRect(0, baseY + 6, W, H - baseY - 6);

    drawStand();
    drawLamp();

    roundRect(BL - 12, BB + 2, BR - BL + 24, 5, 2);
    ctx.fillStyle = '#d8d2c2';
    ctx.fill();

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
      for (var x = BL; x <= BR; x += 6) ctx.lineTo(x, top + Math.sin(x * 0.05 + S.t * 1.6) * 2);
      ctx.strokeStyle = 'rgba(88,164,143,.4)';
      ctx.stroke();
    }

    // 沉淀
    for (var p = 0; p < S.precip.length; p++) {
      var pr = S.precip[p];
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r, 0, 6.2832);
      ctx.fillStyle = '#f4f2e6';
      ctx.fill();
    }

    // 固体/物质块（按形态绘制，不写化学式）
    var keys = Object.keys(S.present);
    var gx = BL + 10, gy = BB - 18, row = 0;
    keys.forEach(function (f) {
      var s = ensureSub(f);
      if (s.state === 'g') return;
      var w = 42;
      if (gx + w > BR - 8) { gx = BL + 10; row++; }
      var y = gy - row * 34;
      if (window.SubstanceRender) window.SubstanceRender.draw(ctx, f, gx + w / 2, y, 0.5);
      var n = S.present[f];
      if (n > 1) {
        ctx.fillStyle = 'rgba(28,42,37,.85)';
        roundRect(gx + w - 14, y - 22, 18, 12, 6);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '700 8px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('×' + n, gx + w - 5, y - 16);
      }
      gx += w + 4;
    });

    // 气泡
    for (var b = 0; b < S.bubbles.length; b++) {
      var bu = S.bubbles[b];
      ctx.beginPath();
      ctx.arc(bu.x, bu.y, bu.r, 0, 6.2832);
      ctx.fillStyle = 'rgba(216,241,234,.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(64,132,116,.7)';
      ctx.stroke();
    }

    // 闪光
    for (var i = 0; i < S.flashes.length; i++) {
      var fl = S.flashes[i];
      ctx.globalAlpha = Math.max(0, fl.life / 0.5) * 0.5;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, fl.r, 0, 6.2832);
      ctx.strokeStyle = fl.color || '#0c6b56';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 杯体
    beakerPath();
    ctx.fillStyle = 'rgba(255,255,255,.08)';
    ctx.fill();
    ctx.strokeStyle = '#a9b6b0';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function step(dt) {
    S.t += dt;
    for (var b = S.bubbles.length - 1; b >= 0; b--) {
      var bu = S.bubbles[b];
      bu.y += bu.vy * dt;
      bu.x += Math.sin(S.t * 4 + bu.phase) * 8 * dt;
      if (bu.y < liquidTop() - 2) S.bubbles.splice(b, 1);
    }
    for (var p = 0; p < S.precip.length; p++) {
      var pr = S.precip[p];
      if (pr.settled) continue;
      pr.y += 26 * dt;
      if (pr.y > BB - 2) { pr.y = BB - 2; pr.settled = true; }
    }
    for (var f = S.flashes.length - 1; f >= 0; f--) {
      S.flashes[f].r += 90 * dt;
      S.flashes[f].life -= dt;
      if (S.flashes[f].life <= 0) S.flashes.splice(f, 1);
    }

    var base = [231, 243, 239];
    var target = base;
    if (has('CuSO4')) target = [59, 130, 196];
    else if (has('FeCl3')) target = [185, 121, 31];
    else if (has('FeSO4')) target = [127, 168, 122];
    for (var c = 0; c < 3; c++) S.tint[c] += (target[c] - S.tint[c]) * Math.min(1, dt * 3);
  }

  var last = 0;
  var acc = 0;
  var STEP = 1 / 120;
  function loop(ts) {
    if (!last) last = ts;
    var frame = Math.min(0.1, (ts - last) / 1000);
    last = ts;
    acc += frame;
    var steps = 0;
    while (acc >= STEP && steps < 4) {
      step(STEP);
      acc -= STEP;
      steps++;
    }
    if (steps === 4) acc = 0;
    draw();
    requestAnimationFrame(loop);
  }

  /* ---------- 定时器 ---------- */
  var pending = null;
  function schedule(delay) {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      tick(null);
    }, delay);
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
      schedule(250);
    });
  });

  document.getElementById('btnIgnite').addEventListener('click', function () {
    tick('ignite');
  });
  document.getElementById('btnPower').addEventListener('click', function (e) {
    S.power = !S.power;
    e.currentTarget.setAttribute('aria-pressed', String(S.power));
    refreshUI();
    schedule(250);
  });
  document.getElementById('btnClear').addEventListener('click', function () {
    S.present = {};
    S.water = 0;
    S.heat = 1;
    S.power = false;
    S.bubbles = [];
    S.precip = [];
    S.flashes = [];
    document.getElementById('log').innerHTML = '<li class="empty">还没发生反应</li>';
    try {
      if (window.parent && window.parent !== window) window.parent.postMessage({ type: 'lab:reset' }, '*');
    } catch (err) {}
    refreshUI();
  });

  refreshUI();
  requestAnimationFrame(loop);

  window.Lab2 = { add: add, state: S, rules: RULES, tick: tick };

  // 单页入口通过 postMessage 投料（跨 iframe，file:// 也能用）
  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.type === 'lab:add' && typeof d.f === 'string') {
      add(d.f);
      try { if (e.source) e.source.postMessage({ type: 'lab:ack', f: d.f }, '*'); } catch (err) {}
    }
  });
})();
