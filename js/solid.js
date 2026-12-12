/* 固体反应盘 · 干态反应（一期）
 * 规则来自 RuleEngine（方程式库 → 干态规则），外观来自 Substances 注册表。
 * 全局调试接口 window.SolidSim 保留：add / state / rules / tick。
 */
(function () {
  'use strict';

  var SUB = window.Substances;
  var RE = window.RuleEngine;
  if (!SUB || !RE) return;

  var canvas = document.getElementById('dish');
  var ctx = canvas.getContext('2d');

  var W = 0, H = 0, dpr = 1;
  var cx = 0, rimY = 0, botY = 0, R = 0, floorY = 0;

  var S = {
    chunks: [],
    heat: 1,
    gas: '',
    water: false,
    particles: [],
    flashes: [],
    pending: [],
    t: 0,
    warnText: '',
    warnUntil: 0
  };

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = Math.max(260, Math.round(r.width));
    H = Math.max(260, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cx = Math.round(W * 0.55);
    R = Math.min(W / 2 - 26, 150);
    rimY = H * 0.28;
    botY = H * 0.66;
    floorY = botY - 12;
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

  function halfWidthAt(y) {
    var t = (y - rimY) / (botY - rimY);
    t = Math.max(0, Math.min(1, t));
    return Math.max(14, R * Math.sqrt(Math.max(0, 1 - t * t)) - 10);
  }

  function count(f) {
    for (var i = 0; i < S.chunks.length; i++) if (S.chunks[i].f === f) return S.chunks[i].count;
    return 0;
  }

  function addChunk(f, n) {
    if (!SUB.get(f)) return;
    for (var i = 0; i < S.chunks.length; i++) {
      if (S.chunks[i].f === f) {
        S.chunks[i].count += n || 1;
        refreshUI();
        return;
      }
    }
    var rec = SUB.get(f);
    var r = rec.form === 'metal' ? 26 : rec.form === 'powder' ? 24 : 22;
    var slot = S.chunks.length % 6;
    S.chunks.push({
      f: f,
      count: n || 1,
      x: cx + (slot - 2.5) * Math.min(48, (R * 1.7) / 6),
      y: rimY + 20 + (slot % 2) * 10,
      vx: 0, vy: 0,
      r: r,
      drag: false,
      dead: false,
      warnUntil: 0,
      bornAt: performance.now(),
      reactAt: 0
    });
    refreshUI();
  }

  function add(f) {
    addChunk(f, 1);
    schedule(400);
  }

  function consume(f, n) {
    for (var i = 0; i < S.chunks.length; i++) {
      var c = S.chunks[i];
      if (c.f !== f) continue;
      c.count -= n;
      if (c.count <= 0) S.chunks.splice(i, 1);
      return;
    }
  }

  function ctxNow(ignite) {
    return {
      gas: S.gas || null,
      heat: S.heat,
      ignite: !!ignite,
      water: S.water,
      has: function (f) { return count(f) > 0; }
    };
  }

  function ruleMid(rule) {
    var xs = [], ys = [];
    rule.reactants.forEach(function (r) {
      S.chunks.forEach(function (c) {
        if (c.f === r.f) { xs.push(c.x); ys.push(c.y); }
      });
    });
    if (!xs.length) return { x: cx, y: rimY + 40 };
    return {
      x: xs.reduce(function (a, b) { return a + b; }, 0) / xs.length,
      y: ys.reduce(function (a, b) { return a + b; }, 0) / ys.length
    };
  }

  function fire(rule, at) {
    var mid = at || ruleMid(rule);

    rule.reactants.forEach(function (r) {
      if (SUB.stateOf(r.f) === 's') consume(r.f, r.coef);
    });

    rule.products.forEach(function (p) {
      var st = SUB.stateOf(p.f);
      if (p.gas || st === 'g') { smoke(mid); return; }
      if (p.f === 'H2O') return;
      addChunk(p.f, p.coef);
    });

    FX.ring(mid.x, mid.y, rule.need.heat === 3 ? '#9fc4ff' : '#f0b25a');
    FX.flash(mid.x, mid.y, rule.need.heat === 3 ? '#bcd6ff' : '#fff2cf', 46);
    FX.spark(mid.x, mid.y, 18, rule.need.heat === 3 ? '#bcd6ff' : '#f6c14e');
    addLog(rule);
    refreshUI();
  }

  function sparks(at) {
    FX.spark(at.x, at.y, 18);
  }

  function smoke(at) {
    FX.smoke(at.x, at.y, 7);
  }

  function beginReaction(rule, a, b, at) {
    var now = performance.now();
    if (a.reactAt || b.reactAt) return;
    a.reactAt = now;
    b.reactAt = now;
    a.warnUntil = b.warnUntil = 0;
    a.vx = a.vy = b.vx = b.vy = 0;
    S.warnUntil = 0;
    S.pending.push({ rule: rule, at: now + 300, mid: at });
    FX.ring(at.x, at.y, '#f0b25a');
  }

  var contacts = {};
  var cooldown = {};

  function tickContact(now) {
    for (var i = 0; i < S.chunks.length; i++) {
      for (var j = i + 1; j < S.chunks.length; j++) {
        var a = S.chunks[i], b = S.chunks[j];
        if (a.f === b.f) continue;
        var dx = b.x - a.x, dy = b.y - a.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var reach = (a.r + b.r) * 0.86;
        var key = a.f + '|' + b.f;
        if (dist > reach) { delete contacts[key]; continue; }

        var rule = RE.pairRule(a.f, b.f);
        if (!rule) continue;

        var miss = RE.missing(rule, ctxNow(false));
        if (miss) {
          a.warnUntil = b.warnUntil = now + 1200;
          S.warnText = a.f + ' + ' + b.f + '：' + miss;
          S.warnUntil = now + 1200;
          continue;
        }

        if (cooldown[key] && now - cooldown[key] < 300) continue;

        var speed = Math.abs(a.vx - b.vx) + Math.abs(a.vy - b.vy);
        if (!contacts[key]) contacts[key] = now;
        if (now - contacts[key] < 120 && speed < 60) continue;

        var at = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        beginReaction(rule, a, b, at);
        cooldown[key] = now;
        contacts[key] = now;
        return;
      }
    }
  }

  function tickDry(ignite) {
    var ctxn = ctxNow(ignite);
    var fired = 0;
    for (var i = 0; i < RE.rules.length && fired < 2; i++) {
      var r = RE.rules[i];
      if (r.solidPair) continue;
      if (r.need.ignite && !ignite) continue;
      if (!r.need.ignite && r.need.heat > S.heat) continue;
      if (r.need.gas && S.gas !== r.need.gas) continue;
      if (r.need.water && !S.water) continue;
      if (r.need.catalyst && !ctxn.has(r.need.catalyst)) continue;
      if (RE.missing(r, ctxn)) continue;
      fire(r);
      fired++;
    }
    if (fired) schedule(650);
  }

  function tick(ignite) {
    tickContact(performance.now());
    tickDry(ignite);
    refreshUI();
  }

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
  }

  function refreshUI() {
    var names = [];
    S.chunks.forEach(function (c) {
      names.push(SUB.get(c.f).n + (c.count > 1 ? '×' + c.count : ''));
    });
    var parts = [];
    parts.push(names.length ? names.join('、') : '空的');
    if (S.water) parts.push('已加水');
    if (S.gas) parts.push('通' + gasName(S.gas));
    var heat = S.heat === 3 ? '喷灯' : S.heat === 2 ? '酒精灯' : '未加热';

    var el = document.getElementById('status');
    var now = performance.now();
    if (S.warnUntil > now) {
      el.textContent = S.warnText;
      el.classList.add('warn');
    } else {
      el.textContent = '盘子里：' + parts.join(' · ') + ' · ' + heat;
      el.classList.remove('warn');
    }
    document.querySelectorAll('.heat-toggle').forEach(function (b) {
      b.setAttribute('aria-pressed', String(+b.dataset.level === S.heat));
    });
    document.getElementById('btnWater').setAttribute('aria-pressed', String(S.water));
  }

  function gasName(g) {
    return { O2: '空气（O₂）', CO2: '二氧化碳', Cl2: '氯气', H2: '氢气', CO: '一氧化碳' }[g] || g;
  }

  var CATS = ['金属', '非金属', '氧化物', '盐与碱', '其他'];
  var METALS = ['Fe', 'Cu', 'Al', 'Mg', 'Na', 'Zn', 'Ag', 'K', 'Ca', 'Cr'];
  var NONMETALS = ['S', 'C', 'P', 'Si'];
  var OXIDES = ['CuO', 'Fe2O3', 'Fe3O4', 'CaO', 'MgO', 'Al2O3', 'Na2O', 'Na2O2', 'SiO2', 'Cr2O3', 'MnO2', 'P2O5'];

  function catOf(f) {
    if (METALS.indexOf(f) >= 0) return '金属';
    if (NONMETALS.indexOf(f) >= 0) return '非金属';
    if (OXIDES.indexOf(f) >= 0) return '氧化物';
    if (['CaCO3', 'MgCO3', 'Na2CO3', 'NaHCO3', 'NH4Cl', 'Ca(OH)2', 'Al(OH)3', 'Cu(OH)2', 'Fe(OH)3', 'KMnO4', 'KClO3'].indexOf(f) >= 0) return '盐与碱';
    return '其他';
  }

  function badgesOf(f) {
    var out = [], seen = {};
    RE.rules.forEach(function (r) {
      if (!r.reactants.some(function (x) { return x.f === f; })) return;
      var b;
      if (r.need.ignite) b = ['⚡', 'hot'];
      else if (r.need.heat === 3) b = ['高温', 'hot'];
      else if (r.need.heat === 2) b = ['△', ''];
      else if (r.need.gas) b = ['通气', 'cold'];
      else if (r.need.water) b = ['加水', 'cold'];
      else b = ['常温', 'cold'];
      if (!seen[b[0]]) { seen[b[0]] = 1; out.push(b); }
    });
    return out.slice(0, 3);
  }

  function buildPalette() {
    var solids = {};
    RE.rules.forEach(function (r) {
      r.reactants.forEach(function (x) {
        if (SUB.stateOf(x.f) === 's') solids[x.f] = 1;
      });
    });
    var list = Object.keys(solids).sort(function (a, b) {
      return SUB.get(a).n.localeCompare(SUB.get(b).n, 'zh-Hans-CN');
    });

    var catsEl = document.getElementById('cats');
    var shelf = document.getElementById('shelf');
    var active = '金属';

    function render() {
      shelf.innerHTML = '';
      list.filter(function (f) { return catOf(f) === active; }).forEach(function (f) {
        var rec = SUB.get(f);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'reagent';
        var badges = badgesOf(f).map(function (x) {
          return '<span class="b ' + x[1] + '">' + x[0] + '</span>';
        }).join('');
        var label = rec.f.replace(/([A-Za-z)])(\d+)/g, function (m, a, d) {
          return a + d.split('').map(function (c) { return '₀₁₂₃₄₅₆₇₈₉'[+c]; }).join('');
        });
        b.innerHTML = '<span class="f">' + label + '</span><span class="n">' + rec.n + '</span><span class="badges">' + badges + '</span>';
        b.addEventListener('click', function () { add(f); });
        shelf.appendChild(b);
      });
      Array.prototype.forEach.call(catsEl.children, function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.cat === active));
      });
    }

    CATS.forEach(function (cat) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat-chip';
      b.dataset.cat = cat;
      b.textContent = cat;
      b.addEventListener('click', function () { active = cat; render(); });
      catsEl.appendChild(b);
    });
    render();
  }

  function drawForm(c) {
    var rec = SUB.get(c.f);

    // 二期：程序化纹理 + 统一光源 + 接地阴影；物体上不写化学式
    if (window.SubstanceRender) {
      var nowT = performance.now();
      var sc = c.r / 26;
      var alpha = 1;

      if (c.reactAt && nowT < c.reactAt + 300) {
        var pr = (nowT - c.reactAt) / 300;
        sc *= 1 - 0.45 * pr;
        alpha = 1 - 0.35 * pr;
      }
      if (c.bornAt && nowT - c.bornAt < 420) {
        var pb = Math.min(1, (nowT - c.bornAt) / 420);
        var ease = 1 - Math.pow(1 - pb, 3);
        sc *= 0.35 + 0.65 * ease;
      }

      ctx.globalAlpha = alpha;
      window.SubstanceRender.draw(ctx, c.f, c.x, c.y, sc);
      ctx.globalAlpha = 1;

      if (c.warnUntil > performance.now()) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r + 6, 0, 6.2832);
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = 'rgba(194,65,12,.75)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (c.count > 1) {
        ctx.fillStyle = 'rgba(28,42,37,.85)';
        roundRect(c.x + c.r * 0.35, c.y - c.r - 6, 20, 13, 6);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '700 9px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('×' + c.count, c.x + c.r * 0.35 + 10, c.y - c.r + 0.5);
      }
      return;
    }
    ctx.save();
    ctx.translate(x, y);

    if (rec.form === 'powder') {
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.55);
      ctx.quadraticCurveTo(0, -r * 0.75, r, r * 0.55);
      ctx.closePath();
      ctx.fillStyle = rec.color;
      ctx.fill();
      ctx.strokeStyle = rec.color3;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = rec.color3;
      for (var i = 0; i < 10; i++) {
        var a = Math.random() * Math.PI, rr = Math.random() * r * 0.85;
        ctx.fillRect(Math.cos(a) * rr * 0.9, Math.abs(Math.sin(a)) * rr * 0.45, 1.2, 1.2);
      }
    } else if (rec.form === 'metal') {
      var g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, rec.color2);
      g.addColorStop(0.45, rec.color);
      g.addColorStop(1, rec.color3);
      roundRect(-r, -r * 0.7, r * 2, r * 1.4, 6);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = rec.color3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(-r * 0.6, -r * 0.45, r * 0.9, 2);
    } else if (rec.form === 'crystal') {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.8, 0);
      ctx.lineTo(0, r * 0.9);
      ctx.lineTo(-r * 0.8, 0);
      ctx.closePath();
      ctx.fillStyle = rec.color;
      ctx.fill();
      ctx.strokeStyle = rec.color3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(0, r * 0.9);
      ctx.strokeStyle = 'rgba(255,255,255,.45)';
      ctx.stroke();
    } else if (rec.form === 'flake') {
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, -r * 0.2);
      ctx.lineTo(r * 0.8, -r * 0.5);
      ctx.lineTo(r * 0.9, r * 0.25);
      ctx.lineTo(-r * 0.8, r * 0.45);
      ctx.closePath();
      ctx.fillStyle = rec.color;
      ctx.fill();
      ctx.strokeStyle = rec.color3;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, 6.2832);
      ctx.fillStyle = rec.color;
      ctx.fill();
      ctx.strokeStyle = rec.color3;
      ctx.stroke();
      ctx.fillStyle = rec.color2;
      for (var k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc((Math.random() - 0.5) * r, (Math.random() - 0.5) * r, 2.6, 0, 6.2832);
        ctx.fill();
      }
    }

    if (c.warnUntil > performance.now()) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, 6.2832);
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(194,65,12,.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (c.count > 1) {
      ctx.fillStyle = 'rgba(28,42,37,.85)';
      roundRect(r * 0.35, -r - 6, 20, 13, 6);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 9px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('×' + c.count, r * 0.35 + 10, -r + 0.5);
    }
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#e6e0d1';
    ctx.fillRect(0, H - 14, W, 14);

    if (window.Apparatus) {
      window.Apparatus.lamp(ctx, {
        x: cx,
        baseY: H - 14,
        scale: 1.0,
        lit: S.heat >= 2,
        blowtorch: S.heat === 3,
        t: S.t,
        targetY: botY + 2
      });
    }

    var depth = botY - rimY;
    ctx.beginPath();
    ctx.ellipse(cx, rimY, R + 12, depth + 4, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = '#cfc9ba';
    ctx.fill();
    ctx.strokeStyle = '#8f8878';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, rimY, R, depth - 2, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = S.water ? '#7d8f88' : '#a0988a';
    ctx.fill();
    ctx.strokeStyle = '#6f6859';
    ctx.stroke();

    if (S.water) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, rimY, R - 4, depth - 6, 0, 0, Math.PI);
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = 'rgba(150,200,215,.28)';
      ctx.fillRect(cx - R, rimY, R * 2, depth + 4);
      ctx.restore();
    }

    S.chunks.forEach(drawForm);
    S.chunks.forEach(function (c) {
      if (!c.drag) return;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r + 6, 0, 6.2832);
      ctx.strokeStyle = 'rgba(12,107,86,.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    if (window.FX) window.FX.draw(ctx);
  }

  function step(dt) {
    S.t += dt;
    var now = performance.now();

    for (var i = 0; i < S.chunks.length; i++) {
      var c = S.chunks[i];
      if (c.drag) continue;
      if (c.reactAt && now < c.reactAt + 300) continue;
      c.vy += 260 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;

      var hw = Math.max(14, halfWidthAt(c.y) - c.r * 0.6);
      if (c.x < cx - hw) { c.x = cx - hw; c.vx = Math.abs(c.vx) * 0.5; }
      if (c.x > cx + hw) { c.x = cx + hw; c.vx = -Math.abs(c.vx) * 0.5; }
      if (c.y > floorY - c.r * 0.5) {
        c.y = floorY - c.r * 0.5;
        c.vy *= -0.2;
        c.vx *= 0.92;
        if (Math.abs(c.vy) < 16) c.vy = 0;
      }
      if (c.y < rimY + 16) c.y = rimY + 16;
    }

    for (var pi = S.pending.length - 1; pi >= 0; pi--) {
      if (now >= S.pending[pi].at) {
        var pd = S.pending.splice(pi, 1)[0];
        fire(pd.rule, pd.mid);
      }
    }

    tickContact(now);

    if (window.FX) window.FX.update(dt);
  }

  var DRAG = { pointerId: null, chunk: null, ox: 0, oy: 0, samples: [] };

  function toCanvas(e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function pick(x, y) {
    var best = null, bd = 1e9;
    S.chunks.forEach(function (c) {
      var d = Math.sqrt((c.x - x) * (c.x - x) + (c.y - y) * (c.y - y));
      if (d < c.r + 8 && d < bd) { bd = d; best = c; }
    });
    return best;
  }

  function endDrag(fling) {
    if (!DRAG.chunk) return;
    var c = DRAG.chunk;
    c.drag = false;
    if (fling && DRAG.samples.length >= 2) {
      var s = DRAG.samples;
      var last = s[s.length - 1], ref = s[0];
      for (var i = s.length - 1; i >= 0; i--) if (last.t - s[i].t >= 70) { ref = s[i]; break; }
      var secs = (last.t - ref.t) / 1000;
      if (secs > 0.02) {
        var vx = (last.x - ref.x) / secs, vy = (last.y - ref.y) / secs;
        var sp = Math.sqrt(vx * vx + vy * vy);
        if (sp > 40) {
          if (sp > 800) { vx *= 800 / sp; vy *= 800 / sp; }
          c.vx = vx; c.vy = vy;
        }
      }
    }
    DRAG.chunk = null; DRAG.pointerId = null; DRAG.samples = [];
    canvas.style.cursor = 'grab';
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var p = toCanvas(e);
    var c = pick(p.x, p.y);
    if (!c) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    DRAG.pointerId = e.pointerId;
    DRAG.chunk = c;
    DRAG.ox = c.x - p.x;
    DRAG.oy = c.y - p.y;
    DRAG.samples = [{ x: c.x, y: c.y, t: performance.now() }];
    c.drag = true;
    c.vx = 0; c.vy = 0;
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', function (e) {
    if (DRAG.chunk && e.pointerId === DRAG.pointerId) {
      e.preventDefault();
      var p = toCanvas(e);
      var c = DRAG.chunk;
      c.y = Math.max(rimY + 16, Math.min(floorY - c.r * 0.5, p.y + DRAG.oy));
      var hw = Math.max(14, halfWidthAt(c.y) - c.r * 0.6);
      c.x = Math.max(cx - hw, Math.min(cx + hw, p.x + DRAG.ox));
      DRAG.samples.push({ x: c.x, y: c.y, t: performance.now() });
      if (DRAG.samples.length > 12) DRAG.samples.shift();
      return;
    }
    if (e.pointerType === 'mouse') {
      var pt = toCanvas(e);
      canvas.style.cursor = pick(pt.x, pt.y) ? 'grab' : 'default';
    }
  });

  canvas.addEventListener('pointerup', function (e) {
    if (e.pointerId === DRAG.pointerId) endDrag(true);
  });
  canvas.addEventListener('pointercancel', function (e) {
    if (e.pointerId === DRAG.pointerId) endDrag(false);
  });
  canvas.addEventListener('lostpointercapture', function () {
    if (DRAG.chunk) endDrag(false);
  });

  var pending = null;
  function schedule(delay) {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      tick(false);
    }, delay);
  }

  buildPalette();
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);

  document.querySelectorAll('.heat-toggle').forEach(function (b) {
    b.addEventListener('click', function () {
      S.heat = +b.dataset.level;
      S.warnUntil = 0;
      S.chunks.forEach(function (c) { c.warnUntil = 0; });
      refreshUI();
      schedule(300);
    });
  });

  document.getElementById('gas').addEventListener('change', function (e) {
    S.gas = e.target.value;
    S.warnUntil = 0;
    S.chunks.forEach(function (c) { c.warnUntil = 0; });
    refreshUI();
    schedule(300);
  });

  document.getElementById('btnWater').addEventListener('click', function () {
    S.water = true;
    S.warnUntil = 0;
    S.chunks.forEach(function (c) { c.warnUntil = 0; });
    refreshUI();
    schedule(300);
  });

  document.getElementById('btnIgnite').addEventListener('click', function () {
    if (window.FX) {
      window.FX.flash(cx, rimY + 30, '#ffd9a0', 40);
      window.FX.ring(cx, rimY + 30, '#e8a33d');
    }
    tick(true);
  });

  document.getElementById('btnClear').addEventListener('click', function () {
    S.chunks = [];
    S.pending = [];
    S.heat = 1;
    S.gas = '';
    S.water = false;
    S.warnText = '';
    S.warnUntil = 0;
    if (window.FX) window.FX.clear();
    document.getElementById('gas').value = '';
    document.getElementById('log').innerHTML = '<li class="empty">还没发生反应</li>';
    refreshUI();
  });

  refreshUI();
  var last = 0;
  var lastUI = 0;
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
    if (ts - lastUI > 300) { lastUI = ts; refreshUI(); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  window.SolidSim = {
    add: add,
    state: S,
    rules: RE.rules,
    tick: tick
  };
})();
