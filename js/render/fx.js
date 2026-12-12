/* 特效引擎：辉光粒子 / 烟 / 闪光 / 冲击环 / 热浪
 * 使用离屏辉光贴图 + lighter 混合，避免每帧创建渐变。
 */
(function (global) {
  'use strict';

  var glows = {};

  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function sprite(color) {
    if (glows[color]) return glows[color];
    var c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, rgba(color, 0.95));
    grd.addColorStop(0.35, rgba(color, 0.45));
    grd.addColorStop(1, rgba(color, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    glows[color] = c;
    return c;
  }

  var sparks = [];
  var smokes = [];
  var rings = [];
  var flashes = [];

  function spark(x, y, n, color) {
    for (var i = 0; i < n; i++) {
      sparks.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 260,
        vy: -70 - Math.random() * 200,
        r: 1.4 + Math.random() * 2,
        life: 0.45 + Math.random() * 0.5,
        max: 0.95,
        color: color || (Math.random() > 0.4 ? '#f6c14e' : '#fff3d0')
      });
    }
    if (sparks.length > 600) sparks.splice(0, sparks.length - 600);
  }

  function smoke(x, y, n, color) {
    for (var i = 0; i < n; i++) {
      smokes.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y - 2,
        vx: (Math.random() - 0.5) * 24,
        vy: -22 - Math.random() * 28,
        r: 5 + Math.random() * 7,
        grow: 4 + Math.random() * 4,
        life: 1.3 + Math.random() * 1.2,
        max: 2.5,
        color: color || '#cfd4cc'
      });
    }
    if (smokes.length > 300) smokes.splice(0, smokes.length - 300);
  }

  function ring(x, y, color) {
    rings.push({ x: x, y: y, r: 6, life: 0.55, max: 0.55, color: color || '#e8a33d' });
    if (rings.length > 40) rings.splice(0, rings.length - 40);
  }

  function flash(x, y, color, size) {
    flashes.push({ x: x, y: y, r: size || 46, life: 0.45, max: 0.45, color: color || '#fff2cf' });
    if (flashes.length > 20) flashes.splice(0, flashes.length - 20);
  }

  function update(dt) {
    for (var i = sparks.length - 1; i >= 0; i--) {
      var p = sparks[i];
      p.life -= dt;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 380 * dt;
      p.vx *= 0.985;
    }
    for (var j = smokes.length - 1; j >= 0; j--) {
      var s = smokes[j];
      s.life -= dt;
      if (s.life <= 0) { smokes.splice(j, 1); continue; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy -= 5 * dt;
      s.r += s.grow * dt;
    }
    for (var k = rings.length - 1; k >= 0; k--) {
      rings[k].r += 120 * dt;
      rings[k].life -= dt;
      if (rings[k].life <= 0) rings.splice(k, 1);
    }
    for (var f = flashes.length - 1; f >= 0; f--) {
      flashes[f].life -= dt;
      flashes[f].r += 40 * dt;
      if (flashes[f].life <= 0) flashes.splice(f, 1);
    }
  }

  function draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (var f = 0; f < flashes.length; f++) {
      var fl = flashes[f];
      var a = Math.max(0, fl.life / fl.max);
      var img = sprite(fl.color);
      ctx.globalAlpha = a * 0.75;
      ctx.drawImage(img, fl.x - fl.r, fl.y - fl.r, fl.r * 2, fl.r * 2);
    }

    for (var s = 0; s < sparks.length; s++) {
      var p = sparks[s];
      var al = Math.max(0, p.life / p.max);
      var img2 = sprite(p.color);
      ctx.globalAlpha = al;
      ctx.drawImage(img2, p.x - p.r * 6, p.y - p.r * 6, p.r * 12, p.r * 12);
      ctx.strokeStyle = 'rgba(255,230,170,' + (al * 0.55).toFixed(2) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02);
      ctx.stroke();
    }

    for (var r = 0; r < rings.length; r++) {
      var rg = rings[r];
      var ra = Math.max(0, rg.life / rg.max);
      ctx.globalAlpha = ra * 0.8;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, 6.2832);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    ctx.restore();

    for (var m = 0; m < smokes.length; m++) {
      var sm = smokes[m];
      var sa = Math.max(0, sm.life / sm.max);
      var img3 = sprite(sm.color);
      ctx.globalAlpha = sa * 0.22;
      ctx.drawImage(img3, sm.x - sm.r, sm.y - sm.r, sm.r * 2, sm.r * 2);
    }
    ctx.globalAlpha = 1;
  }

  function clear() {
    sparks.length = 0;
    smokes.length = 0;
    rings.length = 0;
    flashes.length = 0;
  }

  var API = { spark: spark, smoke: smoke, ring: ring, flash: flash, update: update, draw: draw, clear: clear };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.FX = API;
})(typeof window !== 'undefined' ? window : globalThis);
