/* 离子烧杯 · 粒子模拟（Canvas 2D，无依赖） */
(function () {
  'use strict';

  var R = window.BeakerRules;
  if (!R) return;

  var canvas = document.getElementById('beaker');
  var ctx = canvas.getContext('2d');
  var statusEl = document.getElementById('status');
  var logEl = document.getElementById('log');
  var pauseBtn = document.getElementById('btnPause');

  var PAD = 14;        // 烧杯壁到水的距离
  var TOP = 50;        // 水面
  var BOTTOM = 14;     // 杯底留白
  var RAD = 19;        // 离子半径
  var SPEED = 44;      // 基础速度 px/s
  var MAX_IONS = 64;

  var W = 0, H = 0, dpr = 1;

  var state = {
    ions: [],
    solids: [],
    bubbles: [],
    drops: [],
    flashes: [],
    ripples: [],
    tint: 0,
    paused: false,
    t: 0
  };
  var uiDirty = false;

  var CATION = { fill: '#fbe7ca', stroke: '#d09a4e', ink: '#6f3f06' };
  var ANION = { fill: '#d5ece5', stroke: '#6fa99a', ink: '#0a4d40' };

  /* ---------- 尺寸 ---------- */
  function resize() {
    var rect = canvas.getBoundingClientRect();
    W = Math.max(220, Math.round(rect.width));
    H = Math.max(220, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function bounds() {
    return {
      l: PAD + RAD,
      r: W - PAD - RAD,
      t: TOP + RAD,
      b: H - BOTTOM - RAD
    };
  }

  /* ---------- 加离子 ---------- */
  function add(id) {
    var def = R.IONS[id];
    if (!def) return false;
    if (state.ions.length >= MAX_IONS) return false;

    var b = bounds();
    var x = 0, y = 0, ok = false;
    for (var k = 0; k < 24 && !ok; k++) {
      x = b.l + Math.random() * (b.r - b.l);
      y = b.t + Math.random() * (b.b - b.t);
      ok = state.ions.every(function (p) {
        return (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) > (RAD * 2.3) * (RAD * 2.3);
      });
    }

    var ang = Math.random() * Math.PI * 2;
    state.ions.push({
      id: id,
      label: def.label,
      side: def.side,
      x: x, y: y,
      vx: Math.cos(ang) * SPEED,
      vy: Math.sin(ang) * SPEED,
      r: RAD,
      phase: Math.random() * 6.28
    });
    refreshUI();
    return true;
  }

  function clearAll() {
    state.ions = [];
    state.solids = [];
    state.bubbles = [];
    state.drops = [];
    state.flashes = [];
    state.ripples = [];
    state.tint = 0;
    logEl.innerHTML = '<li class="empty">还没发生反应</li>';
    refreshUI();
  }

  /* ---------- 反应 ---------- */
  function react(a, b, rule) {
    var mx = (a.x + b.x) / 2;
    var my = (a.y + b.y) / 2;

    state.flashes.push({ x: mx, y: my, r: 6, life: 0.42, color: rule.color });

    if (rule.kind === 'transform') {
      // 只消耗一方，另一方“变身”成中间离子
      var target = a.id === rule.from ? a : b;
      var other = target === a ? b : a;
      other.dead = true;
      target.id = rule.to;
      target.label = R.IONS[rule.to].label;
      target.vx *= 0.5;
      target.vy *= 0.5;
      if (rule.to === 'CO3') {
        state.drops.push({ x: mx, y: my, r: 5, life: 1, max: 1, color: rule.color });
      }
      pushLog(rule);
      uiDirty = true;
      return;
    }

    a.dead = true;
    b.dead = true;

    if (rule.kind === 'precip') {
      addSolid(mx, my, rule.color);
    } else if (rule.kind === 'both') {
      addSolid(mx, my, rule.color);
      addBubbles(mx, my, 3);
    } else if (rule.kind === 'gas') {
      addBubbles(mx, my, 5);
    } else if (rule.kind === 'water' || rule.kind === 'weak') {
      state.drops.push({ x: mx, y: my, r: 5, life: 1.1, max: 1.1, color: rule.color });
    } else if (rule.kind === 'redox') {
      state.tint = Math.min(1, state.tint + 0.45);
      state.drops.push({ x: mx, y: my, r: 7, life: 1.4, max: 1.4, color: rule.color });
    }

    pushLog(rule);
    uiDirty = true;
  }

  function addSolid(x, y, color) {
    if (state.solids.length > 80) state.solids.shift();
    state.solids.push({
      x: Math.min(W - PAD - 8, Math.max(PAD + 8, x)),
      y: y,
      vx: (Math.random() - 0.5) * 24,
      vy: 8,
      r: 7 + Math.random() * 4,
      color: color,
      settled: false
    });
  }

  function addBubbles(x, y, n) {
    for (var i = 0; i < n; i++) {
      if (state.bubbles.length > 120) break;
      state.bubbles.push({
        x: x + (Math.random() - 0.5) * 56,
        y: y + (Math.random() - 0.5) * 26,
        r: 4.5 + Math.random() * 4,
        vy: -(58 + Math.random() * 48),
        phase: Math.random() * 6.28
      });
    }
  }

  /* ---------- 物理 ---------- */
  function step(dt) {
    state.t += dt;

    // 甩出去的速度可能很高：拆成小步，避免“穿过对方却不触发反应”
    var maxV = SPEED;
    for (var i = 0; i < state.ions.length; i++) {
      var q = state.ions[i];
      if (q.drag) continue;
      var v = Math.sqrt(q.vx * q.vx + q.vy * q.vy);
      if (v > maxV) maxV = v;
    }
    var n = Math.min(4, Math.max(1, Math.ceil((maxV * dt) / 8)));
    var sub = dt / n;
    for (var k = 0; k < n; k++) subStep(sub);

    updateEffects(dt);
  }

  function subStep(dt) {
    var b = bounds();
    var ions = state.ions;

    for (var i = 0; i < ions.length; i++) {
      var p = ions[i];
      if (p.drag) continue;

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x < b.l) { p.x = b.l; p.vx = Math.abs(p.vx); }
      if (p.x > b.r) { p.x = b.r; p.vx = -Math.abs(p.vx); }
      if (p.y < b.t) { p.y = b.t; p.vy = Math.abs(p.vy); }
      if (p.y > b.b) { p.y = b.b; p.vy = -Math.abs(p.vy); }

      // 布朗扰动；被甩出去的高速会逐渐衰减回正常水平
      p.vx += (Math.random() - 0.5) * 70 * dt;
      p.vy += (Math.random() - 0.5) * 70 * dt;
      var sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (sp > 46) {
        var ns = 46 + (sp - 46) * Math.exp(-2.3 * dt);
        p.vx *= ns / sp; p.vy *= ns / sp;
      } else if (sp < 20) {
        if (sp < 0.001) { p.vx = SPEED; p.vy = 0; }
        else { p.vx *= 20 / sp; p.vy *= 20 / sp; }
      }
    }

    // 碰撞：先看是否反应，否则弹开
    for (var a = 0; a < ions.length; a++) {
      if (ions[a].dead) continue;
      for (var c = a + 1; c < ions.length; c++) {
        if (ions[c].dead) continue;
        var A = ions[a], B = ions[c];
        if (A.dead) break;
        var dx = B.x - A.x, dy = B.y - A.y;
        var d2 = dx * dx + dy * dy;
        var rs = A.r + B.r;
        var rule = R.rule(A.id, B.id);

        if (d2 > rs * rs) {
          if (rule && !A.drag && !B.drag) attract(A, B, dx, dy, d2, dt);
          continue;
        }

        if (rule) { react(A, B, rule); continue; }
        if (A.drag || B.drag) pushAway(A, B, dx, dy, d2, rs);
        else bounce(A, B, dx, dy, d2, rs);
      }
    }

    state.ions = ions.filter(function (p) { return !p.dead; });
    if (DRAG.ion && DRAG.ion.dead) endDrag(false);
    if (uiDirty) { uiDirty = false; refreshUI(); }
  }

  function updateEffects(dt) {
    // 沉淀下落
    for (var s = 0; s < state.solids.length; s++) {
      var o = state.solids[s];
      if (o.settled) continue;
      o.vy += 320 * dt;
      o.y += o.vy * dt;
      o.x += o.vx * dt;
      if (o.x < PAD + o.r) { o.x = PAD + o.r; o.vx = Math.abs(o.vx) * 0.5; }
      if (o.x > W - PAD - o.r) { o.x = W - PAD - o.r; o.vx = -Math.abs(o.vx) * 0.5; }
      if (o.y > H - BOTTOM - o.r) {
        o.y = H - BOTTOM - o.r;
        o.vy *= -0.28;
        o.vx *= 0.7;
        if (Math.abs(o.vy) < 16) { o.vy = 0; o.vx = 0; o.settled = true; }
      }
    }

    // 气泡上浮
    for (var g = state.bubbles.length - 1; g >= 0; g--) {
      var bu = state.bubbles[g];
      bu.y += bu.vy * dt;
      bu.x += Math.sin(state.t * 3 + bu.phase) * 14 * dt;
      if (bu.y < TOP - 4) {
        state.ripples.push({ x: bu.x, y: TOP, r: 3, life: 0.7, max: 0.7 });
        state.bubbles.splice(g, 1);
      }
    }

    // 水分子 / 碘粒淡出
    for (var d = state.drops.length - 1; d >= 0; d--) {
      state.drops[d].life -= dt;
      state.drops[d].y -= 6 * dt;
      if (state.drops[d].life <= 0) state.drops.splice(d, 1);
    }

    // 闪光与涟漪
    for (var f = state.flashes.length - 1; f >= 0; f--) {
      state.flashes[f].r += 85 * dt;
      state.flashes[f].life -= dt;
      if (state.flashes[f].life <= 0) state.flashes.splice(f, 1);
    }
    for (var rp = state.ripples.length - 1; rp >= 0; rp--) {
      state.ripples[rp].r += 46 * dt;
      state.ripples[rp].life -= dt;
      if (state.ripples[rp].life <= 0) state.ripples.splice(rp, 1);
    }
  }

  function attract(A, B, dx, dy, d2, dt) {
    var d = Math.sqrt(d2) || 1;
    var f = 42 * dt;
    var ax = dx / d * f, ay = dy / d * f;
    A.vx += ax; A.vy += ay;
    B.vx -= ax; B.vy -= ay;
  }

  function bounce(A, B, dx, dy, d2, rs) {
    var d = Math.sqrt(d2);
    var nx = dx / d, ny = dy / d;
    var overlap = (rs - d) / 2;
    A.x -= nx * overlap; A.y -= ny * overlap;
    B.x += nx * overlap; B.y += ny * overlap;
    var va = A.vx * nx + A.vy * ny;
    var vb = B.vx * nx + B.vy * ny;
    A.vx += (vb - va) * nx; A.vy += (vb - va) * ny;
    B.vx += (va - vb) * nx; B.vy += (va - vb) * ny;
  }

  function pushAway(A, B, dx, dy, d2, rs) {
    var d = Math.sqrt(d2) || 1;
    var nx = dx / d, ny = dy / d;
    var overlap = rs - d;
    if (A.drag) {
      B.x += nx * overlap; B.y += ny * overlap;
      B.vx += nx * 26; B.vy += ny * 26;
    } else {
      A.x -= nx * overlap; A.y -= ny * overlap;
      A.vx -= nx * 26; A.vy -= ny * 26;
    }
  }

  /* ---------- 拖拽 ---------- */
  var DRAG = { pointerId: null, ion: null, offsetX: 0, offsetY: 0, samples: [] };
  var MAX_THROW = 950;

  function toCanvas(e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function nearestIon(x, y, pad) {
    var best = null, bd = 1e9;
    for (var i = 0; i < state.ions.length; i++) {
      var p = state.ions[i];
      var dx = p.x - x, dy = p.y - y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d <= p.r + pad && d < bd) { bd = d; best = p; }
    }
    return best;
  }

  function clampNum(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  // 拖动时也要能反应：碰到能反应的离子立刻触发
  function touchCheck(ion) {
    for (var i = 0; i < state.ions.length; i++) {
      var o = state.ions[i];
      if (o === ion || o.dead) continue;
      var dx = o.x - ion.x, dy = o.y - ion.y;
      var rs = ion.r + o.r;
      if (dx * dx + dy * dy > rs * rs) continue;

      var rule = R.rule(ion.id, o.id);
      if (rule) {
        react(ion, o, rule);
        state.ions = state.ions.filter(function (p) { return !p.dead; });
        if (uiDirty) { uiDirty = false; refreshUI(); }
        endDrag(false);
        return;
      }

      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      o.x += dx / d * (rs - d);
      o.y += dy / d * (rs - d);
      o.vx += dx / d * 45;
      o.vy += dy / d * 45;
    }
  }

  function endDrag(withThrow) {
    if (!DRAG.ion) return;
    var ion = DRAG.ion;
    ion.drag = false;

    if (withThrow && !ion.dead) {
      var s = DRAG.samples;
      if (s.length >= 2) {
        var last = s[s.length - 1];
        var ref = s[0];
        for (var i = s.length - 1; i >= 0; i--) {
          if (last.t - s[i].t >= 70) { ref = s[i]; break; }
        }
        var secs = (last.t - ref.t) / 1000;
        if (secs > 0.02) {
          var vx = (last.x - ref.x) / secs;
          var vy = (last.y - ref.y) / secs;
          var sp = Math.sqrt(vx * vx + vy * vy);
          if (sp > 60) {
            if (sp > MAX_THROW) { vx *= MAX_THROW / sp; vy *= MAX_THROW / sp; }
            ion.vx = vx;
            ion.vy = vy;
          }
        }
      }
    }

    DRAG.ion = null;
    DRAG.pointerId = null;
    DRAG.samples = [];
    canvas.style.cursor = 'grab';
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var pt = toCanvas(e);
    var ion = nearestIon(pt.x, pt.y, 12);
    if (!ion) return;

    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }

    DRAG.pointerId = e.pointerId;
    DRAG.ion = ion;
    DRAG.offsetX = ion.x - pt.x;
    DRAG.offsetY = ion.y - pt.y;
    DRAG.samples = [{ x: ion.x, y: ion.y, t: performance.now() }];
    ion.drag = true;
    ion.vx = 0;
    ion.vy = 0;
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', function (e) {
    if (DRAG.ion && e.pointerId === DRAG.pointerId) {
      e.preventDefault();
      var pt = toCanvas(e);
      var b = bounds();
      var ion = DRAG.ion;

      ion.x = clampNum(pt.x + DRAG.offsetX, b.l, b.r);
      ion.y = clampNum(pt.y + DRAG.offsetY, b.t, b.b);

      var now = performance.now();
      DRAG.samples.push({ x: ion.x, y: ion.y, t: now });
      if (DRAG.samples.length > 14) DRAG.samples.shift();

      touchCheck(ion);
      return;
    }

    if (e.pointerType === 'mouse') {
      var p = toCanvas(e);
      canvas.style.cursor = nearestIon(p.x, p.y, 8) ? 'grab' : 'default';
    }
  });

  canvas.addEventListener('pointerup', function (e) {
    if (e.pointerId === DRAG.pointerId) endDrag(true);
  });

  canvas.addEventListener('pointercancel', function (e) {
    if (e.pointerId === DRAG.pointerId) endDrag(false);
  });

  canvas.addEventListener('lostpointercapture', function () {
    if (DRAG.ion) endDrag(false);
  });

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

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // 玻璃杯
    roundRect(8, 8, W - 16, H - 16, 16);
    ctx.fillStyle = '#fffdf7';
    ctx.fill();
    ctx.strokeStyle = '#ddd6c3';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 水
    roundRect(PAD, TOP, W - PAD * 2, H - BOTTOM - TOP, 10);
    ctx.fillStyle = '#e9f4f0';
    ctx.fill();
    if (state.tint > 0) {
      ctx.fillStyle = 'rgba(146,80,28,' + (0.20 * state.tint).toFixed(3) + ')';
      ctx.fill();
    }

    // 水面波纹
    ctx.beginPath();
    ctx.moveTo(PAD, TOP);
    for (var x = PAD; x <= W - PAD; x += 6) {
      ctx.lineTo(x, TOP + Math.sin(x * 0.055 + state.t * 1.8) * 2);
    }
    ctx.strokeStyle = 'rgba(88,164,143,.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 沉淀
    ctx.save();
    ctx.shadowColor = 'rgba(64,54,36,.20)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
    for (var s = 0; s < state.solids.length; s++) {
      var o = state.solids[s];
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, 6.2832);
      ctx.fillStyle = o.color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(88,78,58,.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    // 离子
    for (var i = 0; i < state.ions.length; i++) {
      var p = state.ions[i];
      var style = p.side === 'c' ? CATION : ANION;

      var spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (spd > 90) {
        ctx.globalAlpha = Math.min(0.45, (spd - 90) / 900);
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (p.drag) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 5, 0, 6.2832);
        ctx.strokeStyle = 'rgba(12,107,86,.55)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fillStyle = style.fill;
      ctx.fill();
      ctx.strokeStyle = style.stroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = style.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 ' + (p.label.length > 3 ? 9.5 : 12.5) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(p.label, p.x, p.y + 0.5);
    }

    // 水分子 / 碘粒
    for (var d = 0; d < state.drops.length; d++) {
      var dr = state.drops[d];
      var k = Math.max(0, dr.life / dr.max);
      ctx.globalAlpha = k;
      ctx.beginPath();
      ctx.arc(dr.x, dr.y, dr.r, 0, 6.2832);
      ctx.fillStyle = dr.color;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 气泡
    for (var g = 0; g < state.bubbles.length; g++) {
      var bu = state.bubbles[g];
      ctx.beginPath();
      ctx.arc(bu.x, bu.y, bu.r, 0, 6.2832);
      ctx.fillStyle = 'rgba(216,241,234,.95)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(64,132,116,.8)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bu.x - bu.r * 0.3, bu.y - bu.r * 0.32, Math.max(1, bu.r * 0.26), 0, 6.2832);
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.fill();
    }

    // 闪光
    for (var f = 0; f < state.flashes.length; f++) {
      var fl = state.flashes[f];
      ctx.globalAlpha = Math.max(0, fl.life / 0.42) * 0.5;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, fl.r, 0, 6.2832);
      ctx.strokeStyle = fl.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 水面涟漪
    for (var rp = 0; rp < state.ripples.length; rp++) {
      var ri = state.ripples[rp];
      ctx.globalAlpha = Math.max(0, ri.life / ri.max) * 0.6;
      ctx.beginPath();
      ctx.ellipse(ri.x, ri.y, ri.r, ri.r * 0.35, 0, 0, 6.2832);
      ctx.strokeStyle = '#6fb3a2';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- 界面 ---------- */
  function buildChips() {
    var cbox = document.getElementById('chipsC');
    var abox = document.getElementById('chipsA');

    function make(id, side) {
      var def = R.IONS[id];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip ' + side;
      btn.dataset.id = id;
      btn.setAttribute('aria-label', '加入' + def.name);
      btn.innerHTML = '<span class="lb">' + def.label + '</span><span class="cnt">0</span>';
      btn.addEventListener('click', function () {
        add(id);
        btn.classList.remove('pulse');
        void btn.offsetWidth;
        btn.classList.add('pulse');
      });
      return btn;
    }

    R.ORDER_C.forEach(function (id) { cbox.appendChild(make(id, 'c')); });
    R.ORDER_A.forEach(function (id) { abox.appendChild(make(id, 'a')); });
  }

  function counts() {
    var m = {};
    state.ions.forEach(function (p) { m[p.id] = (m[p.id] || 0) + 1; });
    return m;
  }

  function refreshUI() {
    var c = counts();
    var chips = document.querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) {
      var id = chips[i].dataset.id;
      var n = c[id] || 0;
      var el = chips[i].querySelector('.cnt');
      el.textContent = String(n);
      chips[i].classList.toggle('has', n > 0);
    }

    var ions = state.ions;
    if (!ions.length) {
      statusEl.textContent = '烧杯是空的，从下面投离子。';
      return;
    }

    var present = Object.keys(c);
    var reactive = null;
    for (var a = 0; a < present.length && !reactive; a++) {
      for (var b = a + 1; b < present.length; b++) {
        var rule = R.rule(present[a], present[b]);
        if (rule) { reactive = rule; break; }
      }
    }

    if (reactive) {
      statusEl.textContent = '还会反应：' + R.IONS[reactive.a].label + ' + ' +
        R.IONS[reactive.b].label + ' → ' + reactive.product +
        '（' + ions.length + ' 个粒子）';
    } else {
      statusEl.textContent = '这些离子可以稳定共存：没有沉淀、气体或弱电解质生成（' + ions.length + ' 个粒子）。';
    }
  }

  function pushLog(rule) {
    var empty = logEl.querySelector('.empty');
    if (empty) empty.remove();
    var li = document.createElement('li');
    li.className = 'log-item';
    li.innerHTML =
      '<span class="dot" style="background:' + rule.color + '"></span>' +
      '<div><code>' + rule.eq + '</code><small>' + rule.phen + '</small></div>';
    logEl.insertBefore(li, logEl.firstChild);
    while (logEl.children.length > 8) logEl.removeChild(logEl.lastChild);

    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'lab:log', eq: rule.eq, cond: '离子', phen: rule.phen }, '*');
      }
    } catch (err) {}
  }

  function pushInfo(text) {
    var empty = logEl.querySelector('.empty');
    if (empty) empty.remove();
    var li = document.createElement('li');
    li.className = 'log-item info';
    li.innerHTML = '<span class="dot"></span><div><small>' + text + '</small></div>';
    logEl.insertBefore(li, logEl.firstChild);
    while (logEl.children.length > 8) logEl.removeChild(logEl.lastChild);
  }

  /* ---------- 控制 ---------- */
  document.getElementById('btnClear').addEventListener('click', function () {
    clearAll();
    try {
      if (window.parent && window.parent !== window) window.parent.postMessage({ type: 'lab:reset' }, '*');
    } catch (err) {}
  });

  pauseBtn.addEventListener('click', function () {
    state.paused = !state.paused;
    pauseBtn.textContent = state.paused ? '继续' : '暂停';
    pauseBtn.setAttribute('aria-pressed', String(state.paused));
  });

  document.getElementById('btnNeutral').addEventListener('click', function () {
    add('H'); add('H'); add('OH'); add('OH');
  });

  /* ---------- 启动 ---------- */
  buildChips();
  resize();

  if (window.ResizeObserver) {
    new ResizeObserver(function () { resize(); }).observe(canvas);
  } else {
    window.addEventListener('resize', resize);
  }

  var last = 0;
  function loop(ts) {
    var dt = last ? Math.min(0.033, (ts - last) / 1000) : 0.016;
    last = ts;
    if (!state.paused) step(dt);
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // 便于自检/调试
  window.BeakerSim = {
    add: add,
    clear: clearAll,
    state: state,
    rule: R.rule
  };

  // 单页入口：?ion=Na 或 ?ions=Na,Cl 直接投离子
  (function () {
    var m = /[?&]ion=([^&]+)/.exec(location.search) || /[?&]ions=([^&]+)/.exec(location.search);
    if (!m) return;
    var ids = decodeURIComponent(m[1]).split(',').filter(Boolean);
    ids.forEach(function (id) { add(id); });
  })();

  // 单页入口通过 postMessage 投离子
  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.type === 'beaker:add' && typeof d.id === 'string') {
      add(d.id);
      try { if (e.source) e.source.postMessage({ type: 'beaker:ack', id: d.id }, '*'); } catch (err) {}
    }
  });
})();
