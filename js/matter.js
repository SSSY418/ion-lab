/* 物质烧杯 · 投试剂，自动反应
 * 反应数据来自 equations-data.js，按“能在这个烧杯里发生”筛选。
 */
(function () {
  'use strict';

  var DATA = window.EquationData ? window.EquationData.DATA : null;
  if (!DATA) return;

  var SUBS = '₀₁₂₃₄₅₆₇₈₉';

  function norm(f) {
    return String(f).toLowerCase()
      .replace(/[₀-₉]/g, function (c) { return String(SUBS.indexOf(c)); })
      .replace(/[⁺⁻¹²³⁴]/g, '')
      .replace(/\s+/g, '');
  }

  function pretty(f) {
    return f.replace(/([A-Za-z)])(\d+)/g, function (m, a, b) {
      return a + b.split('').map(function (d) { return SUBS[+d]; }).join('');
    });
  }

  function splitEq(eq) {
    var parts = eq.split(/[=⇌]/);
    return [parts[0], parts[1] || ''];
  }

  function parseSide(side) {
    return side.split('+').map(function (t) {
      var raw = t.trim();
      var clean = raw
        .replace(/[₀-₉]/g, function (c) { return String(SUBS.indexOf(c)); })
        .replace(/\((浓|稀|g|固|液|气)\)/g, '')
        .replace(/[↑↓]/g, '')
        .replace(/\s/g, '')
        .replace(/^\d+/, '');
      return { f: clean, gas: /↑/.test(raw), solid: /↓/.test(raw) };
    }).filter(function (p) { return p.f; });
  }

  /* ---------- 试剂架 ---------- */
  var SHELF = [
    { cat: '金属', items: [
      { f: 'Fe', n: '铁' }, { f: 'Cu', n: '铜' }, { f: 'Zn', n: '锌' },
      { f: 'Mg', n: '镁' }, { f: 'Al', n: '铝' }, { f: 'Na', n: '钠' }
    ] },
    { cat: '非金属', items: [
      { f: 'S', n: '硫粉' }, { f: 'P', n: '红磷' }, { f: 'Si', n: '硅' }
    ] },
    { cat: '酸', items: [
      { f: 'HCl', n: '盐酸' }, { f: 'H2SO4', n: '硫酸' }, { f: 'CH3COOH', n: '醋酸' }
    ] },
    { cat: '碱', items: [
      { f: 'NaOH', n: '氢氧化钠' }, { f: 'Ca(OH)2', n: '石灰水' }, { f: 'Ba(OH)2', n: '氢氧化钡' }
    ] },
    { cat: '盐', items: [
      { f: 'CuSO4', n: '硫酸铜' }, { f: 'AgNO3', n: '硝酸银' }, { f: 'Na2CO3', n: '碳酸钠' },
      { f: 'NaHCO3', n: '碳酸氢钠' }, { f: 'CaCO3', n: '碳酸钙' }, { f: 'BaCl2', n: '氯化钡' },
      { f: 'FeCl3', n: '氯化铁' }, { f: 'Na2SO4', n: '硫酸钠' }, { f: 'NaCl', n: '氯化钠' }, { f: 'KI', n: '碘化钾' }
    ] },
    { cat: '氧化物', items: [
      { f: 'CuO', n: '氧化铜' }, { f: 'Fe2O3', n: '氧化铁' }, { f: 'CaO', n: '氧化钙' },
      { f: 'MgO', n: '氧化镁' }, { f: 'Na2O', n: '氧化钠' },
      { f: 'SiO2', n: '二氧化硅' }, { f: 'Na2O2', n: '过氧化钠' }
    ] },
    { cat: '气体', items: [
      { f: 'CO2', n: '二氧化碳' }, { f: 'Cl2', n: '氯气' }, { f: 'H2', n: '氢气' }
    ] },
    { cat: '其他', items: [
      { f: 'H2O', n: '水' }, { f: 'H2O2', n: '过氧化氢' }, { f: 'Cu(OH)2', n: '氢氧化铜' }, { f: 'C', n: '木炭' }
    ] }
  ];

  var PAL = {};
  SHELF.forEach(function (g) { g.items.forEach(function (it) { PAL[it.f] = it; }); });

  /* ---------- 状态 ---------- */
  var GASES = ['H2', 'O2', 'CO2', 'Cl2', 'SO2', 'NH3', 'H2S', 'NO', 'NO2', 'CO', 'SiF4'];
  var SOLID_COLOR = {
    Fe: '#8f9499', Cu: '#b05a2a', Zn: '#a9b3ba', Mg: '#cfd4d6', Al: '#c8ccd0', Na: '#ded8c8',
    CuO: '#2f2f2f', Fe2O3: '#8f3a1f', CaO: '#efece0', MgO: '#f2f1e6', Na2O: '#e9e5d5',
    CaCO3: '#f4f2e6', BaCO3: '#f4f2e6', 'Cu(OH)2': '#4a90c2', 'Fe(OH)3': '#a0522d', C: '#333333',
    AgCl: '#f7f6ea', AgBr: '#efe0a8', AgI: '#e8c53a', BaSO4: '#f7f6ea', CaSO4: '#f2f0e0',
    I2: '#5a3a1e', Al2O3: '#f1efe4', Fe3O4: '#3a3a3a', Ag: '#d9d9d9',
    'Mg(OH)2': '#f1f0e4',
    S: '#e3c53a', P: '#8a3b2a', Si: '#7a7f84', SiO2: '#e8e6dc', Na2O2: '#efe0a0'
  };
  var TINT = {
    CuSO4: '#3b82c4', CuCl2: '#3a9a8a', 'Cu(NO3)2': '#3b82c4',
    FeCl3: '#b9791f', 'Fe2(SO4)3': '#b9791f',
    FeCl2: '#7fa87a', FeSO4: '#7fa87a', 'Fe(NO3)2': '#7fa87a',
    Cl2: '#c9d97a', Na2CrO4: '#d8b02a'
  };

  function isGas(f) { return GASES.indexOf(f) >= 0; }
  function isSolid(f) { return !!SOLID_COLOR[f]; }

  /* ---------- 筛选能进这个烧杯的反应 ---------- */
  var REACTIONS = DATA.filter(function (e) {
    if (e.eq.indexOf('⇌') >= 0) return false;
    if (/点燃|通电|催化剂|电解/.test(e.cond)) return false;
    if (/\((浓|稀)\)/.test(e.eq)) return false;
    var rs = parseSide(splitEq(e.eq)[0]).map(function (p) { return p.f; });
    if (!rs.length || rs.length > 3) return false;
    if (rs.length === 1 && !/加热|高温/.test(e.cond)) return false;
    return rs.every(function (f) { return !!PAL[f]; });
  }).map(function (e) {
    var sides = splitEq(e.eq);
    var rs = parseSide(sides[0]);
    var ps = parseSide(sides[1]);
    return {
      eq: e.eq, cond: e.cond || '', phen: e.phen,
      reactants: rs.map(function (p) { return p.f; }),
      products: ps,
      thermal: /加热|高温/.test(e.cond)
    };
  });

  /* ---------- 画布 ---------- */
  var canvas = document.getElementById('flask');
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  var PAD = 14, TOP = 48, BOTTOM = 40;
  var GLASS_BOTTOM = 34;

  var S = {
    contents: {},
    level: 0,
    tint: [233, 244, 240],
    bubbles: [],
    precip: [],
    falling: [],
    flashes: [],
    ripples: [],
    heated: false,
    t: 0,
    logCount: 0
  };

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = Math.max(220, Math.round(r.width));
    H = Math.max(220, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function liquidTop() {
    return H - BOTTOM - (H - TOP - BOTTOM) * Math.min(0.82, S.level);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------- 反应 ---------- */
  function available(rule) {
    return rule.reactants.every(function (f) { return (S.contents[f] || 0) > 0; });
  }

  function conditionsOK(rule) {
    if (!rule.thermal) return true;
    return S.heated;
  }

  function pickReaction() {
    var pool = REACTIONS.filter(function (r) { return available(r) && conditionsOK(r); });
    if (!pool.length) return null;

    // CO₂ 与 NaOH 的少量/过量
    var co2 = S.contents.CO2 || 0;
    var naoh = S.contents.NaOH || 0;
    pool = pool.filter(function (r) {
      if (r.eq.indexOf('CO₂ + 2NaOH') === 0 && co2 > naoh) return false;
      if (r.eq.indexOf('CO₂ + NaOH') === 0 && co2 <= naoh) return false;
      return true;
    });
    if (!pool.length) return null;

    pool.sort(function (a, b) {
      return b.reactants.length - a.reactants.length;
    });
    return pool[0];
  }

  function spawnBubbles(n) {
    for (var i = 0; i < n; i++) {
      S.bubbles.push({
        x: PAD + 20 + Math.random() * (W - 2 * PAD - 40),
        y: H - BOTTOM - 6 - Math.random() * 10,
        r: 3 + Math.random() * 4,
        vy: -(14 + Math.random() * 14),
        phase: Math.random() * 6.28
      });
    }
  }

  function spawnPrecip(f) {
    var color = SOLID_COLOR[f] || '#f0eee0';
    for (var i = 0; i < 3; i++) {
      S.precip.push({
        x: PAD + 20 + Math.random() * (W - 2 * PAD - 40),
        y: liquidTop() + 8 + Math.random() * 20,
        vy: 20 + Math.random() * 20,
        r: 3 + Math.random() * 3,
        color: color,
        settled: false
      });
    }
  }

  function applyReaction(rule) {
    rule.reactants.forEach(function (f) {
      S.contents[f] = (S.contents[f] || 0) - 1;
      if (!S.contents[f]) delete S.contents[f];
    });

    var gases = [], solids = [], aqueous = [];
    rule.products.forEach(function (p) {
      if (p.f === 'H2O') {
        S.level = Math.min(0.8, S.level + 0.012);
        return;
      }
      if (p.gas || isGas(p.f)) gases.push(p.f);
      else if (p.solid || isSolid(p.f)) solids.push({ f: p.f, precip: !!p.solid });
      else aqueous.push(p.f);
    });

    if (gases.length) spawnBubbles(6);
    solids.forEach(function (s) {
      S.contents[s.f] = (S.contents[s.f] || 0) + 1;
      if (s.precip) spawnPrecip(s.f);
    });
    aqueous.forEach(function (f) {
      S.contents[f] = (S.contents[f] || 0) + 1;
    });

    S.flashes.push({ x: W / 2, y: liquidTop() + 40, r: 8, life: 0.5 });
    addLog(rule);
    refreshUI();
  }

  var pending = null;
  function schedule(delay) {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      tick();
    }, delay);
  }

  function tick() {
    var n = 0;
    while (n < 2) {
      var r = pickReaction();
      if (!r) break;
      applyReaction(r);
      n++;
    }
    if (n) schedule(500);
  }

  /* ---------- 加入试剂 ---------- */
  function add(f) {
    if (!PAL[f]) return;
    S.contents[f] = (S.contents[f] || 0) + 1;

    // 只有液体（溶液、酸、水）才抬高液面；固体和气体不会凭空造出液体
    if (!isSolid(f) && !isGas(f)) {
      S.level = Math.min(0.8, Math.max(0.15, S.level + 0.07));
    }

    if (isSolid(f)) {
      S.falling.push({
        f: f,
        x: PAD + 30 + Math.random() * (W - 2 * PAD - 60),
        y: TOP - 24,
        vy: 240
      });
    } else if (isGas(f)) {
      spawnBubbles(4);
    } else {
      S.ripples.push({ x: W / 2, y: liquidTop(), r: 4, life: 0.6, max: 0.6 });
    }

    refreshUI();
    schedule(320);
  }

  /* ---------- 界面 ---------- */
  function refreshUI() {
    var keys = Object.keys(S.contents);
    var statusEl = document.getElementById('status');
    if (!keys.length) {
      statusEl.textContent = S.heated ? '烧杯是空的，正在加热。' : '烧杯是空的，从下面投试剂。';
    } else {
      var list = keys.map(function (f) {
        var n = S.contents[f];
        return pretty(f) + (n > 1 ? '×' + n : '');
      }).join('、');
      statusEl.textContent = '烧杯里：' + list + (S.heated ? ' · 加热中' : '');
    }

    var heatBtn = document.getElementById('btnHeat');
    heatBtn.setAttribute('aria-pressed', String(S.heated));
    heatBtn.textContent = S.heated ? '停止加热' : '加热';
  }

  function addLog(rule) {
    var listEl = document.getElementById('log');
    var empty = listEl.querySelector('.empty');
    if (empty) empty.remove();
    var li = document.createElement('li');
    li.className = 'log-item';
    li.innerHTML = '<span class="dot" style="background:' + (rule.thermal ? '#c2410c' : '#0c6b56') + '"></span>' +
      '<div><code>' + rule.eq + '</code><small>' + rule.phen + (rule.thermal ? '（加热）' : '') + '</small></div>';
    listEl.insertBefore(li, listEl.firstChild);
    while (listEl.children.length > 10) listEl.removeChild(listEl.lastChild);
    S.logCount++;
  }

  function buildShelf() {
    var shelf = document.getElementById('shelf');
    SHELF.forEach(function (g) {
      var wrap = document.createElement('div');
      wrap.className = 'shelf-group';
      var h = document.createElement('h3');
      h.textContent = g.cat;
      wrap.appendChild(h);
      var row = document.createElement('div');
      row.className = 'shelf-row';
      g.items.forEach(function (it) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'reagent';
        b.dataset.f = it.f;
        b.innerHTML = '<span class="f">' + pretty(it.f) + '</span><span class="n">' + it.n + '</span>';
        b.addEventListener('click', function () { add(it.f); });
        row.appendChild(b);
      });
      wrap.appendChild(row);
      shelf.appendChild(wrap);
    });
  }

  /* ---------- 绘制 ---------- */
  function lerp(a, b, t) { return a + (b - a) * t; }

  function tintTarget() {
    var best = null, bestN = 0;
    for (var f in S.contents) {
      if (TINT[f] && S.contents[f] > bestN) { best = TINT[f]; bestN = S.contents[f]; }
    }
    return best;
  }

  function hexToRgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // 玻璃杯
    roundRect(8, 8, W - 16, H - 8 - GLASS_BOTTOM, 16);
    ctx.fillStyle = '#fffdf7';
    ctx.fill();
    ctx.strokeStyle = '#ddd6c3';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    var top = liquidTop();

    // 液体
    if (S.level > 0.01) {
      ctx.save();
      roundRect(PAD, top, W - PAD * 2, H - BOTTOM - top, 10);
      ctx.fillStyle = 'rgb(' + S.tint.map(Math.round).join(',') + ')';
      ctx.fill();
      ctx.restore();
    }

    // 水面波纹
    if (S.level > 0.01) {
      ctx.beginPath();
      ctx.moveTo(PAD, top);
      for (var x = PAD; x <= W - PAD; x += 6) {
        ctx.lineTo(x, top + Math.sin(x * 0.05 + S.t * 1.8) * 1.6);
      }
      ctx.strokeStyle = 'rgba(80,120,110,.25)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // 固体试剂（底部，按形态绘制，不写化学式）
    var pileBase = S.level > 0.02 ? H - BOTTOM - 10 : H - BOTTOM + 4;
    var sx = PAD + 8, sy = pileBase;
    var solidKeys = Object.keys(S.contents).filter(isSolid);
    solidKeys.slice(0, 8).forEach(function (f) {
      var n = S.contents[f];
      var w = 44;
      if (sx + w > W - PAD - 6) { sx = PAD + 8; sy -= 34; }
      if (window.SubstanceRender) {
        window.SubstanceRender.draw(ctx, f, sx + w / 2, sy - 14, 0.58);
      }
      if (n > 1) {
        ctx.fillStyle = 'rgba(28,42,37,.85)';
        roundRect(sx + w - 12, sy - 34, 18, 12, 6);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '700 8px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('×' + n, sx + w - 3, sy - 27.5);
      }
      sx += w + 4;
    });

    // 沉淀颗粒
    for (var p = 0; p < S.precip.length; p++) {
      var pr = S.precip[p];
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r, 0, 6.2832);
      ctx.fillStyle = pr.color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(80,70,50,.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 下落试剂
    for (var d = 0; d < S.falling.length; d++) {
      var fa = S.falling[d];
      if (window.SubstanceRender) window.SubstanceRender.draw(ctx, fa.f, fa.x, fa.y, 0.45);
    }

    // 气泡
    for (var b = 0; b < S.bubbles.length; b++) {
      var bu = S.bubbles[b];
      ctx.beginPath();
      ctx.arc(bu.x, bu.y, bu.r, 0, 6.2832);
      ctx.fillStyle = 'rgba(216,241,234,.95)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(64,132,116,.7)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // 涟漪
    for (var rp = 0; rp < S.ripples.length; rp++) {
      var ri = S.ripples[rp];
      ctx.globalAlpha = Math.max(0, ri.life / ri.max) * 0.5;
      ctx.beginPath();
      ctx.ellipse(ri.x, ri.y, ri.r, ri.r * 0.32, 0, 0, 6.2832);
      ctx.strokeStyle = '#6fb3a2';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 反应闪光
    for (var fl = 0; fl < S.flashes.length; fl++) {
      var f2 = S.flashes[fl];
      ctx.globalAlpha = Math.max(0, f2.life / 0.5) * 0.45;
      ctx.beginPath();
      ctx.arc(f2.x, f2.y, f2.r, 0, 6.2832);
      ctx.strokeStyle = '#0c6b56';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 加热火焰（画在杯底外侧）
    if (S.heated) {
      var bx = W / 2, by = H - 6;
      for (var i = 0; i < 5; i++) {
        var fx = bx + (i - 2) * 14;
        var hgt = 10 + Math.sin(S.t * 6 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(fx - 7, by);
        ctx.quadraticCurveTo(fx - 3, by - hgt, fx, by - hgt - 6);
        ctx.quadraticCurveTo(fx + 3, by - hgt, fx + 7, by);
        ctx.fillStyle = i % 2 ? '#e8a33d' : '#d96f2e';
        ctx.fill();
      }
    }
  }

  function drawChip(x, y, w, h, label, color) {
    roundRect(x, y, w, h, 5);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,50,30,.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
    var lum = 0.299 * parseInt(color.slice(1, 3), 16) + 0.587 * parseInt(color.slice(3, 5), 16) + 0.114 * parseInt(color.slice(5, 7), 16);
    ctx.fillStyle = lum > 150 ? '#3a3a30' : '#fdfbf3';
    ctx.font = '700 10px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
  }

  /* ---------- 主循环 ---------- */
  function step(dt) {
    S.t += dt;

    // 固体下落
    for (var i = S.falling.length - 1; i >= 0; i--) {
      var fa = S.falling[i];
      fa.y += fa.vy * dt;
      if (fa.y > liquidTop() - 6) {
        S.ripples.push({ x: fa.x, y: liquidTop(), r: 3, life: 0.5, max: 0.5 });
        S.falling.splice(i, 1);
      }
    }

    // 气泡
    for (var b = S.bubbles.length - 1; b >= 0; b--) {
      var bu = S.bubbles[b];
      bu.y += bu.vy * dt;
      bu.x += Math.sin(S.t * 4 + bu.phase) * 12 * dt;
      if (bu.y < liquidTop() - 4) {
        S.ripples.push({ x: bu.x, y: liquidTop(), r: 2, life: 0.4, max: 0.4 });
        S.bubbles.splice(b, 1);
      }
    }

    // 沉淀
    for (var p = 0; p < S.precip.length; p++) {
      var pr = S.precip[p];
      if (pr.settled) continue;
      pr.vy += 260 * dt;
      pr.y += pr.vy * dt;
      if (pr.y > H - BOTTOM - pr.r) {
        pr.y = H - BOTTOM - pr.r;
        pr.vy = 0;
        pr.settled = true;
      }
    }
    if (S.precip.length > 80) S.precip.splice(0, S.precip.length - 80);

    // 涟漪 / 闪光
    for (var r = S.ripples.length - 1; r >= 0; r--) {
      S.ripples[r].r += 40 * dt;
      S.ripples[r].life -= dt;
      if (S.ripples[r].life <= 0) S.ripples.splice(r, 1);
    }
    for (var f = S.flashes.length - 1; f >= 0; f--) {
      S.flashes[f].r += 90 * dt;
      S.flashes[f].life -= dt;
      if (S.flashes[f].life <= 0) S.flashes.splice(f, 1);
    }

    // 液体颜色过渡（与水按比例混合，避免过饱和）
    var target = tintTarget();
    var base = [233, 244, 240];
    var tr = base.slice();
    if (target) {
      var tc = hexToRgb(target);
      for (var k = 0; k < 3; k++) tr[k] = tc[k] * 0.55 + base[k] * 0.45;
    }
    for (var c = 0; c < 3; c++) S.tint[c] = lerp(S.tint[c], tr[c], 1 - Math.pow(0.001, dt));
  }

  var last = 0;
  function loop(ts) {
    var dt = last ? Math.min(0.033, (ts - last) / 1000) : 0.016;
    last = ts;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }

  /* ---------- 启动 ---------- */
  buildShelf();
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);

  document.getElementById('btnHeat').addEventListener('click', function () {
    S.heated = !S.heated;
    refreshUI();
    if (S.heated) schedule(200);
  });

  document.getElementById('btnClear').addEventListener('click', function () {
    S.contents = {};
    S.level = 0;
    S.tint = [233, 244, 240];
    S.bubbles = [];
    S.precip = [];
    S.falling = [];
    S.flashes = [];
    S.ripples = [];
    S.heated = false;
    document.getElementById('log').innerHTML = '<li class="empty">还没发生反应</li>';
    refreshUI();
  });

  refreshUI();
  requestAnimationFrame(loop);

  window.FlaskSim = { add: add, state: S, reactions: REACTIONS };
})();
