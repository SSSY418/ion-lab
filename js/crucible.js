/* 坩埚 · 干态反应（无溶液）
 * 装置：铁架台 + 铁圈/泥三角 + 坩埚 + 酒精灯（高温换喷灯）。
 * 反应来自 equations-data.js，只取 点燃 / 加热 / 高温 的固-固、固-气反应。
 */
(function () {
  'use strict';

  var DATA = window.EquationData ? window.EquationData.DATA : null;
  if (!DATA) return;

  var SUBS = '₀₁₂₃₄₅₆₇₈₉';
  function pretty(f) {
    return f.replace(/([A-Za-z)])(\d+)/g, function (m, a, b) {
      return a + b.split('').map(function (d) { return SUBS[+d]; }).join('');
    });
  }
  function toAscii(f) {
    return String(f).replace(/[₀-₉]/g, function (c) { return String(SUBS.indexOf(c)); });
  }
  function parseSide(side) {
    return side.split('+').map(function (t) {
      var raw = t.trim();
      var clean = toAscii(raw)
        .replace(/\((浓|稀|g|固|液|气)\)/g, '')
        .replace(/[↑↓]/g, '')
        .replace(/\s/g, '')
        .replace(/^\d+/, '');
      return { f: clean, gas: /↑/.test(raw), solid: /↓/.test(raw) };
    }).filter(function (p) { return p.f; });
  }
  function splitEq(eq) {
    var p = eq.split(/[=⇌]/);
    return [p[0], p[1] || ''];
  }

  /* ---------- 试剂 ---------- */
  var SOLIDS = [
    { f: 'Na', n: '钠', cat: '金属' }, { f: 'Mg', n: '镁', cat: '金属' },
    { f: 'Al', n: '铝', cat: '金属' }, { f: 'Fe', n: '铁', cat: '金属' },
    { f: 'Cu', n: '铜', cat: '金属' },
    { f: 'C', n: '木炭', cat: '非金属' }, { f: 'S', n: '硫', cat: '非金属' },
    { f: 'P', n: '红磷', cat: '非金属' },
    { f: 'CaCO3', n: '碳酸钙', cat: '化合物' }, { f: 'Cu(OH)2', n: '氢氧化铜', cat: '化合物' },
    { f: 'NaHCO3', n: '碳酸氢钠', cat: '化合物' }, { f: 'NH4HCO3', n: '碳酸氢铵', cat: '化合物' },
    { f: 'Fe2O3', n: '氧化铁', cat: '化合物' }, { f: 'CuO', n: '氧化铜', cat: '化合物' },
    { f: 'Na2O2', n: '过氧化钠', cat: '化合物' }
  ];
  var SOLID_SET = {};
  SOLIDS.forEach(function (s) { SOLID_SET[s.f] = s; });

  var GASES = [
    { id: 'air', f: 'O2', n: '空气（O₂）' },
    { id: 'cl2', f: 'Cl2', n: '氯气' },
    { id: 'co2', f: 'CO2', n: '二氧化碳' },
    { id: 'h2', f: 'H2', n: '氢气' },
    { id: 'co', f: 'CO', n: '一氧化碳' }
  ];

  var COLOR = {
    Na: '#d8d2c2', Mg: '#d5d8da', Al: '#c9ced2', Fe: '#8f9499', Cu: '#b05a2a',
    C: '#333333', S: '#e3c53a', P: '#8a3b2a',
    CaCO3: '#f2f0e4', 'Cu(OH)2': '#4a90c2', NaHCO3: '#f2f0e4', NH4HCO3: '#f2f0e4',
    Fe2O3: '#8f3a1f', CuO: '#2f2f2f', Na2O2: '#efe0a0',
    MgO: '#f4f3ea', Fe3O4: '#3a3a3a', Al2O3: '#f1efe4', CaO: '#efece0',
    Na2CO3: '#f2f0e4', FeS: '#3d3d38', FeCl3: '#8a4a1e', CuCl2: '#b07a3a',
    NaCl: '#f6f4ea', P2O5: '#f4f2e8'
  };

  var GAS_SET = { O2: 1, H2: 1, Cl2: 1, CO2: 1, CO: 1, SO2: 1, NH3: 1, H2O: 1 };

  var FLAME = {
    Na: '#f2c14e', Mg: '#fdf8e3', Fe: '#e8a33d', Cu: '#d96f2e',
    C: '#e8a33d', S: '#8f7ad6', P: '#f3ecd0', H2: '#9ec9e8', Al: '#f4f2e8', CO: '#7fb2e8'
  };

  /* ---------- 反应筛选 ---------- */
  var DRY = DATA.filter(function (e) {
    if (e.eq.indexOf('⇌') >= 0) return false;
    if (!/点燃|加热|高温/.test(e.cond)) return false;
    if (e.eq.indexOf('2C + O₂') === 0) return false;
    var rs = parseSide(splitEq(e.eq)[0]).map(function (p) { return p.f; });
    if (!rs.length || rs.length > 3) return false;
    return rs.every(function (f) { return !!SOLID_SET[f] || !!GAS_SET[f]; });
  }).map(function (e) {
    var rs = parseSide(splitEq(e.eq)[0]).map(function (p) { return p.f; });
    var ps = parseSide(splitEq(e.eq)[1]);
    return {
      eq: e.eq, cond: e.cond, phen: e.phen,
      reactants: rs, products: ps,
      ignite: /点燃/.test(e.cond),
      level: /高温/.test(e.cond) ? 3 : /加热/.test(e.cond) ? 2 : 4
    };
  });

  /* ---------- 画布与装置尺寸 ---------- */
  var canvas = document.getElementById('crucible');
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  var cx = 0, baseY = 0, rodX = 0, ringY = 0, rimY = 0, botY = 0, topHalf = 0, botHalf = 0;
  var lampTop = 0, lampBot = 0;

  var S = {
    contents: {},
    gas: 'O2',
    level: 1,
    particles: [],
    flash: 0,
    flame: null,
    t: 0
  };

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = Math.max(260, Math.round(r.width));
    H = Math.max(260, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cx = Math.round(W * 0.56);
    baseY = H - 20;
    rodX = 40;
    ringY = Math.round(H * 0.55);
    rimY = ringY - 52;
    botY = ringY - 6;
    topHalf = Math.min(76, W * 0.20);
    botHalf = topHalf * 0.68;
    lampTop = ringY + 60;
    lampBot = baseY - 2;
  }

  /* ---------- 反应 ---------- */
  function gasMatches(rule) {
    var need = rule.reactants.filter(function (f) { return !!GAS_SET[f]; })[0];
    if (!need) return true;
    return need === S.gas;
  }
  function available(rule) {
    if (!gasMatches(rule)) return false;
    return rule.reactants.every(function (f) {
      return GAS_SET[f] || (S.contents[f] || 0) > 0;
    });
  }
  function pickThermal() {
    var pool = DRY.filter(function (r) { return !r.ignite && r.level <= S.level && available(r); });
    if (!pool.length) return null;
    pool.sort(function (a, b) { return (b.level - a.level) || (b.reactants.length - a.reactants.length); });
    return pool[0];
  }
  function pickIgnite() {
    var pool = DRY.filter(function (r) { return r.ignite && available(r); });
    if (!pool.length) return null;
    pool.sort(function (a, b) { return b.reactants.length - a.reactants.length; });
    return pool[0];
  }
  function flameColorFor(rule) {
    var solid = rule.reactants.filter(function (f) { return !!SOLID_SET[f]; });
    for (var i = 0; i < solid.length; i++) {
      if (FLAME[solid[i]]) return FLAME[solid[i]];
    }
    return '#e8a33d';
  }

  function apply(rule, isIgnite) {
    rule.reactants.forEach(function (f) {
      if (GAS_SET[f]) return;
      S.contents[f] = (S.contents[f] || 0) - 1;
      if (!S.contents[f]) delete S.contents[f];
    });

    var gases = [], solids = [], steam = 0;
    rule.products.forEach(function (p) {
      if (p.f === 'H2O') { steam++; return; }
      if (p.gas) gases.push(p.f);
      else solids.push(p.f);
    });
    solids.forEach(function (f) { S.contents[f] = (S.contents[f] || 0) + 1; });

    if (isIgnite) {
      S.flame = { life: 1.3, max: 1.3, color: flameColorFor(rule), strength: rule.reactants.length };
      S.flash = /Mg/.test(rule.reactants.join('')) ? 0.5 : 0.2;
      spawnSparks(rule);
    }
    gases.forEach(function () { spawnSmoke(8, '#cfd4cc'); });
    if (steam) spawnSmoke(6, '#e8f1f0');

    addLog(rule);
    refreshUI();
  }

  function spawnSparks(rule) {
    var n = /Fe|Al/.test(rule.reactants.join('')) ? 26 : 14;
    for (var i = 0; i < n; i++) {
      S.particles.push({
        type: 'spark',
        x: cx + (Math.random() - 0.5) * topHalf * 1.4,
        y: botY - 14,
        vx: (Math.random() - 0.5) * 230,
        vy: -80 - Math.random() * 170,
        r: 1.4 + Math.random() * 1.8,
        life: 0.6 + Math.random() * 0.6,
        max: 1.2,
        color: Math.random() > 0.4 ? '#f6c14e' : '#fdf4d7'
      });
    }
  }

  function spawnSmoke(n, color) {
    for (var i = 0; i < n; i++) {
      S.particles.push({
        type: 'smoke',
        x: cx + (Math.random() - 0.5) * topHalf * 1.2,
        y: rimY - 6 - Math.random() * 16,
        vx: (Math.random() - 0.5) * 26,
        vy: -36 - Math.random() * 30,
        r: 6 + Math.random() * 7,
        life: 1.6 + Math.random() * 1.2,
        max: 2.8,
        color: color
      });
    }
  }

  /* ---------- 触发 ---------- */
  var timer = null;
  function scheduleThermal(delay) {
    if (timer) return;
    timer = setTimeout(function () {
      timer = null;
      thermalTick();
    }, delay);
  }
  function thermalTick() {
    if (S.level < 2) return;
    var n = 0;
    while (n < 2) {
      var r = pickThermal();
      if (!r) break;
      apply(r, false);
      n++;
    }
    if (n) scheduleThermal(600);
  }
  function ignite() {
    var r = pickIgnite();
    if (!r) { toast('这个组合点不着（检查气体和试剂）'); return; }
    apply(r, true);
  }
  function add(f) {
    if (!SOLID_SET[f]) return;
    S.contents[f] = (S.contents[f] || 0) + 1;
    refreshUI();
    if (S.level >= 2) scheduleThermal(400);
  }
  function setLevel(n) {
    S.level = n;
    refreshUI();
    if (n >= 2) scheduleThermal(300);
  }
  function setGas(id) {
    var g = GASES.filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    S.gas = g.f;
    refreshUI();
    if (S.level >= 2) scheduleThermal(300);
  }

  /* ---------- 界面 ---------- */
  function gasName() {
    var g = GASES.filter(function (x) { return x.f === S.gas; })[0];
    return g ? g.n : '空气';
  }
  function heatName() {
    return S.level === 3 ? '酒精喷灯' : S.level === 2 ? '酒精灯' : '未加热';
  }
  function refreshUI() {
    var keys = Object.keys(S.contents);
    var status = document.getElementById('status');
    if (!keys.length) {
      status.textContent = '坩埚是空的 · 通入' + gasName() + ' · ' + heatName();
    } else {
      status.textContent = '坩埚里：' + keys.map(function (f) {
        var n = S.contents[f];
        return pretty(f) + (n > 1 ? '×' + n : '');
      }).join('、') + ' · 通入' + gasName() + ' · ' + heatName();
    }
    document.querySelectorAll('.heat-toggle').forEach(function (b) {
      b.setAttribute('aria-pressed', String(+b.dataset.level === S.level));
    });
  }
  function addLog(rule) {
    var listEl = document.getElementById('log');
    var empty = listEl.querySelector('.empty');
    if (empty) empty.remove();
    var li = document.createElement('li');
    li.className = 'log-item';
    li.innerHTML = '<span class="dot" style="background:' + (rule.ignite ? '#c2410c' : '#0c6b56') + '"></span>' +
      '<div><code>' + rule.eq + '</code><small>' + rule.phen + '</small></div>';
    listEl.insertBefore(li, listEl.firstChild);
    while (listEl.children.length > 10) listEl.removeChild(listEl.lastChild);
  }
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }
  function buildPalette() {
    var box = document.getElementById('shelf');
    ['金属', '非金属', '化合物'].forEach(function (cat) {
      var group = SOLIDS.filter(function (s) { return s.cat === cat; });
      var wrap = document.createElement('div');
      wrap.className = 'shelf-group';
      var h = document.createElement('h3');
      h.textContent = cat;
      wrap.appendChild(h);
      var row = document.createElement('div');
      row.className = 'shelf-row';
      group.forEach(function (it) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'reagent';
        b.innerHTML = '<span class="f">' + pretty(it.f) + '</span><span class="n">' + it.n + '</span>';
        b.addEventListener('click', function () { add(it.f); });
        row.appendChild(b);
      });
      wrap.appendChild(row);
      box.appendChild(wrap);
    });

    var sel = document.getElementById('gas');
    GASES.forEach(function (g) {
      var o = document.createElement('option');
      o.value = g.id;
      o.textContent = g.n;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { setGas(sel.value); });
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

  function drawStand() {
    // 底座
    roundRect(rodX - 26, baseY, W - rodX - 6, 9, 4);
    ctx.fillStyle = '#7c7668';
    ctx.fill();
    // 立杆
    ctx.fillStyle = '#8a8477';
    ctx.fillRect(rodX - 3, 100, 6, baseY - 100);
    // 铁圈横臂
    ctx.fillRect(rodX, ringY - 3, cx - topHalf - rodX, 6);
    // 铁圈
    ctx.beginPath();
    ctx.ellipse(cx, ringY, topHalf + 10, 9, 0, 0, 6.2832);
    ctx.strokeStyle = '#8a8477';
    ctx.lineWidth = 3;
    ctx.stroke();
    // 泥三角
    ctx.strokeStyle = '#b9ad92';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - topHalf + 2, ringY + 4);
    ctx.lineTo(cx - botHalf + 6, botY + 4);
    ctx.moveTo(cx + topHalf - 2, ringY + 4);
    ctx.lineTo(cx + botHalf - 6, botY + 4);
    ctx.stroke();
  }

  function drawLamp() {
    // 灯身（下宽上收）
    ctx.beginPath();
    ctx.moveTo(cx - 22, lampTop + 12);
    ctx.quadraticCurveTo(cx - 30, lampTop + 34, cx - 27, lampBot - 6);
    ctx.quadraticCurveTo(cx - 26, lampBot, cx - 20, lampBot);
    ctx.lineTo(cx + 20, lampBot);
    ctx.quadraticCurveTo(cx + 26, lampBot, cx + 27, lampBot - 6);
    ctx.quadraticCurveTo(cx + 30, lampTop + 34, cx + 22, lampTop + 12);
    ctx.closePath();
    ctx.fillStyle = '#eaf2ef';
    ctx.fill();
    ctx.strokeStyle = '#9fb8b0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 酒精（裁剪在灯身内）
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(168,208,198,.45)';
    ctx.fillRect(cx - 32, lampBot - 34, 64, 36);
    ctx.restore();

    // 灯颈
    roundRect(cx - 9, lampTop + 2, 18, 13, 4);
    ctx.fillStyle = '#dfe9e4';
    ctx.fill();
    ctx.strokeStyle = '#9fb8b0';
    ctx.stroke();

    // 灯芯
    ctx.strokeStyle = '#6d6252';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, lampTop + 4);
    ctx.lineTo(cx, lampTop - 3);
    ctx.stroke();
  }

  function drawLampFlame() {
    if (S.level < 2) return;
    var big = S.level === 3;
    var base = lampTop - 2;
    var hgt = Math.max(20, base - (botY - 2));
    var wob = Math.sin(S.t * 9) * 3;
    var outer = big ? 'rgba(120,170,235,.85)' : 'rgba(240,170,60,.9)';
    var inner = big ? 'rgba(235,245,255,.9)' : 'rgba(255,235,170,.95)';

    // 外焰
    ctx.beginPath();
    ctx.moveTo(cx - (big ? 17 : 12), base);
    ctx.quadraticCurveTo(cx - 6 + wob, base - hgt * 0.5, cx + wob, base - hgt);
    ctx.quadraticCurveTo(cx + 6 + wob, base - hgt * 0.5, cx + (big ? 17 : 12), base);
    ctx.fillStyle = outer;
    ctx.fill();
    // 内焰
    ctx.beginPath();
    ctx.moveTo(cx - (big ? 7 : 5), base - 2);
    ctx.quadraticCurveTo(cx - 2 + wob, base - hgt * 0.4, cx + wob, base - hgt * 0.62);
    ctx.quadraticCurveTo(cx + 2 + wob, base - hgt * 0.4, cx + (big ? 7 : 5), base - 2);
    ctx.fillStyle = inner;
    ctx.fill();
    // 光晕
    var g = ctx.createRadialGradient(cx, base - hgt * 0.4, 4, cx, base - hgt * 0.4, hgt);
    g.addColorStop(0, big ? 'rgba(150,190,255,.16)' : 'rgba(255,190,90,.14)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - hgt, base - hgt * 1.2, hgt * 2, hgt * 1.4);
  }

  function drawCrucible() {
    ctx.save();
    ctx.shadowColor = 'rgba(60,50,35,.18)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.beginPath();
    ctx.moveTo(cx - topHalf, rimY);
    ctx.lineTo(cx - botHalf, botY);
    ctx.quadraticCurveTo(cx, botY + 8, cx + botHalf, botY);
    ctx.lineTo(cx + topHalf, rimY);
    ctx.closePath();
    ctx.fillStyle = '#d8d2c2';
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#8f8878';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 内壁
    ctx.beginPath();
    ctx.moveTo(cx - topHalf + 7, rimY + 2);
    ctx.lineTo(cx - botHalf + 6, botY - 2);
    ctx.quadraticCurveTo(cx, botY + 4, cx + botHalf - 6, botY - 2);
    ctx.lineTo(cx + topHalf - 7, rimY + 2);
    ctx.closePath();
    ctx.fillStyle = '#c7c0ad';
    ctx.fill();

    // 试剂颗粒
    var keys = Object.keys(S.contents);
    var gx = cx - botHalf + 12;
    keys.slice(0, 3).forEach(function (f) {
      var n = Math.min(4, S.contents[f]);
      var color = COLOR[f] || '#b9b3a0';
      for (var k = 0; k < n; k++) {
        ctx.beginPath();
        ctx.arc(gx + (k % 2) * 11, botY - 10 - Math.floor(k / 2) * 10, 5, 0, 6.2832);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(60,50,35,.28)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      gx += 22;
    });

    // 坩埚口
    ctx.beginPath();
    ctx.ellipse(cx, rimY, topHalf, 8, 0, 0, 6.2832);
    ctx.strokeStyle = '#8f8878';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, rimY, topHalf - 7, 6, 0, 0, 6.2832);
    ctx.fillStyle = '#c7c0ad';
    ctx.fill();
  }

  function drawIgniteFlame() {
    if (!S.flame) return;
    var fl = S.flame;
    var k = fl.life / fl.max;
    for (var i = -4; i <= 4; i++) {
      var hgt = (34 + Math.sin(S.t * 14 + i) * 10) * k;
      var fx = cx + i * 11;
      ctx.beginPath();
      ctx.moveTo(fx - 7, rimY + 4);
      ctx.quadraticCurveTo(fx - 3, rimY + 4 - hgt * 0.6, fx, rimY + 4 - hgt);
      ctx.quadraticCurveTo(fx + 3, rimY + 4 - hgt * 0.6, fx + 7, rimY + 4);
      ctx.fillStyle = fl.color;
      ctx.globalAlpha = 0.85 * k;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // 台面
    ctx.fillStyle = '#e6e0d1';
    ctx.fillRect(0, baseY + 9, W, H - baseY - 9);

    drawStand();
    drawLamp();
    drawLampFlame();
    drawCrucible();
    drawIgniteFlame();

    // 粒子
    for (var p = 0; p < S.particles.length; p++) {
      var pt = S.particles[p];
      var a = Math.max(0, pt.life / pt.max);
      ctx.globalAlpha = pt.type === 'smoke' ? a * 0.42 : a;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, 6.2832);
      ctx.fillStyle = pt.color;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 闪光
    if (S.flash > 0) {
      ctx.fillStyle = 'rgba(255,250,230,' + S.flash.toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function step(dt) {
    S.t += dt;
    for (var i = S.particles.length - 1; i >= 0; i--) {
      var p = S.particles[i];
      p.life -= dt;
      if (p.life <= 0) { S.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === 'spark') {
        p.vy += 280 * dt;
        p.vx *= 0.985;
      } else {
        p.vy -= 6 * dt;
        p.r += 3 * dt;
      }
    }
    if (S.flame) {
      S.flame.life -= dt;
      if (S.flame.life <= 0) S.flame = null;
    }
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.8);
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
  buildPalette();
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);

  document.querySelectorAll('.heat-toggle').forEach(function (b) {
    b.addEventListener('click', function () { setLevel(+b.dataset.level); });
  });
  document.getElementById('btnIgnite').addEventListener('click', ignite);
  document.getElementById('btnClear').addEventListener('click', function () {
    S.contents = {};
    S.level = 1;
    S.gas = 'O2';
    document.getElementById('gas').value = 'air';
    S.particles = [];
    S.flame = null;
    S.flash = 0;
    document.getElementById('log').innerHTML = '<li class="empty">还没发生反应</li>';
    refreshUI();
  });

  refreshUI();
  requestAnimationFrame(loop);

  window.Crucible = { add: add, level: setLevel, gas: setGas, ignite: ignite, state: S, reactions: DRY };
})();
