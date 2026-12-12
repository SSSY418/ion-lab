/* 程序化物质纹理：粉末 / 金属 / 晶体 / 颗粒 / 片状
 * 离屏 canvas 生成 + 按物质缓存；统一左上 45° 光源；物体上不写字。
 */
(function (global) {
  'use strict';

  var SUB = global.Substances ||
    (typeof require !== 'undefined' ? require('../data/substances.js') : null);

  var SIZE = 72;
  var DPR = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
  var cache = {};

  function hash(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h) || 1;
  }
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function moundPath(g) {
    g.beginPath();
    g.moveTo(10, 52);
    g.quadraticCurveTo(36, 8, 62, 52);
    g.closePath();
  }

  function drawPowder(g, rec, rnd) {
    moundPath(g);
    var grad = g.createLinearGradient(20, 16, 36, 54);
    grad.addColorStop(0, rec.color2);
    grad.addColorStop(0.5, rec.color);
    grad.addColorStop(1, rec.color3);
    g.fillStyle = grad;
    g.fill();

    g.save();
    moundPath(g);
    g.clip();
    for (var i = 0; i < 260; i++) {
      var x = 8 + rnd() * 56, y = 18 + rnd() * 36;
      g.fillStyle = rnd() > 0.5 ? rec.color3 : rec.color2;
      g.globalAlpha = 0.15 + rnd() * 0.35;
      g.fillRect(x, y, 0.8 + rnd() * 1.1, 0.8 + rnd() * 1.1);
    }
    g.restore();

    g.globalAlpha = 0.28;
    g.beginPath();
    g.moveTo(18, 40);
    g.quadraticCurveTo(36, 12, 52, 34);
    g.strokeStyle = rec.color2;
    g.lineWidth = 3;
    g.stroke();
    g.globalAlpha = 1;

    for (var k = 0; k < 7; k++) {
      g.globalAlpha = 0.25 + rnd() * 0.3;
      g.fillStyle = rec.color2;
      g.beginPath();
      g.arc(14 + rnd() * 44, 4 + rnd() * 14, 0.6 + rnd() * 1.2, 0, 6.2832);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function drawMetal(g, rec, rnd) {
    var n = 9;
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 - Math.PI / 2;
      var rad = 17 + rnd() * 9;
      pts.push([36 + Math.cos(a) * rad, 36 + Math.sin(a) * rad * 0.9]);
    }
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (var j = 1; j < n; j++) g.lineTo(pts[j][0], pts[j][1]);
    g.closePath();

    var grad = g.createLinearGradient(12, 12, 60, 60);
    grad.addColorStop(0, rec.color2);
    grad.addColorStop(0.45, rec.color);
    grad.addColorStop(1, rec.color3);
    g.fillStyle = grad;
    g.fill();
    g.strokeStyle = rec.color3;
    g.lineWidth = 1.4;
    g.stroke();

    g.beginPath();
    g.moveTo(pts[0][0] + 2, pts[0][1] + 2);
    g.lineTo(pts[1][0] + 2, pts[1][1] + 2);
    g.lineTo(pts[2][0] + 2, pts[2][1] + 2);
    g.strokeStyle = 'rgba(255,255,255,.55)';
    g.lineWidth = 1.6;
    g.stroke();

    g.beginPath();
    g.moveTo(24, 34);
    g.lineTo(44, 20);
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 2;
    g.stroke();
  }

  function drawCrystal(g, rec) {
    var top = [36, 10], right = [60, 34], bottom = [36, 62], left = [12, 34];
    g.beginPath();
    g.moveTo(top[0], top[1]);
    g.lineTo(right[0], right[1]);
    g.lineTo(bottom[0], bottom[1]);
    g.lineTo(left[0], left[1]);
    g.closePath();
    g.fillStyle = rec.color;
    g.fill();

    g.beginPath();
    g.moveTo(top[0], top[1]);
    g.lineTo(left[0], left[1]);
    g.lineTo(bottom[0], bottom[1]);
    g.lineTo(36, 36);
    g.closePath();
    g.fillStyle = rec.color3;
    g.globalAlpha = 0.55;
    g.fill();
    g.globalAlpha = 1;

    g.beginPath();
    g.moveTo(top[0], top[1]);
    g.lineTo(right[0], right[1]);
    g.lineTo(36, 36);
    g.closePath();
    g.fillStyle = rec.color2;
    g.globalAlpha = 0.75;
    g.fill();
    g.globalAlpha = 1;

    g.beginPath();
    g.moveTo(top[0], top[1]);
    g.lineTo(bottom[0], bottom[1]);
    g.strokeStyle = 'rgba(255,255,255,.45)';
    g.lineWidth = 1;
    g.stroke();

    g.beginPath();
    g.moveTo(top[0], top[1]);
    g.lineTo(right[0], right[1]);
    g.lineTo(bottom[0], bottom[1]);
    g.lineTo(left[0], left[1]);
    g.closePath();
    g.strokeStyle = rec.color3;
    g.lineWidth = 1.2;
    g.stroke();
  }

  function drawGranule(g, rec, rnd) {
    for (var i = 0; i < 8; i++) {
      var a = rnd() * Math.PI * 2;
      var d = rnd() * 17;
      var x = 36 + Math.cos(a) * d;
      var y = 36 + Math.sin(a) * d * 0.8;
      var r = 4 + rnd() * 4;
      var grad = g.createRadialGradient(x - r * 0.4, y - r * 0.4, 0.5, x, y, r);
      grad.addColorStop(0, rec.color2);
      grad.addColorStop(0.6, rec.color);
      grad.addColorStop(1, rec.color3);
      g.beginPath();
      g.arc(x, y, r, 0, 6.2832);
      g.fillStyle = grad;
      g.fill();
      g.strokeStyle = 'rgba(40,34,22,.25)';
      g.lineWidth = 0.8;
      g.stroke();
    }
  }

  function drawFlake(g, rec, rnd) {
    g.beginPath();
    g.moveTo(10, 30);
    g.lineTo(30, 18);
    g.lineTo(62, 26);
    g.lineTo(50, 44);
    g.lineTo(22, 48);
    g.closePath();
    var grad = g.createLinearGradient(14, 20, 58, 48);
    grad.addColorStop(0, rec.color2);
    grad.addColorStop(0.5, rec.color);
    grad.addColorStop(1, rec.color3);
    g.fillStyle = grad;
    g.fill();
    g.strokeStyle = rec.color3;
    g.lineWidth = 1.2;
    g.stroke();
    g.beginPath();
    g.moveTo(20, 32);
    g.lineTo(48, 26);
    g.strokeStyle = 'rgba(255,255,255,.3)';
    g.lineWidth = 1.4;
    g.stroke();
  }

  function makeTexture(f) {
    var rec = SUB.get(f);
    var c = document.createElement('canvas');
    c.width = SIZE * DPR;
    c.height = SIZE * DPR;
    var g = c.getContext('2d');
    g.scale(DPR, DPR);
    var rnd = rng(hash(f));

    var form = rec.form;
    if (form === 'powder') drawPowder(g, rec, rnd);
    else if (form === 'metal') drawMetal(g, rec, rnd);
    else if (form === 'crystal') drawCrystal(g, rec);
    else if (form === 'granule') drawGranule(g, rec, rnd);
    else if (form === 'flake') drawFlake(g, rec, rnd);
    else {
      g.beginPath();
      g.arc(36, 36, 22, 0, 6.2832);
      g.fillStyle = rec.color;
      g.fill();
      g.strokeStyle = rec.color3;
      g.stroke();
    }

    return { canvas: c, size: SIZE, form: form, color: rec.color };
  }

  function ensure(f) {
    if (!cache[f]) cache[f] = makeTexture(f);
    return cache[f];
  }

  function draw(ctx, f, x, y, scale) {
    var t = ensure(f);
    var s = scale || 1;

    var shadow = ctx.createRadialGradient(x, y + 18 * s, 2, x, y + 18 * s, 28 * s);
    shadow.addColorStop(0, 'rgba(0,0,0,.18)');
    shadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(x, y + 18 * s, 28 * s, 9 * s, 0, 0, 6.2832);
    ctx.fill();
    ctx.drawImage(t.canvas, x - 36 * s, y - 36 * s, 72 * s, 72 * s);
    ctx.restore();
  }

  function radiusOf(f) {
    var form = SUB.formOf(f);
    return form === 'metal' ? 22 : form === 'powder' ? 20 : 18;
  }

  var API = { draw: draw, ensure: ensure, radiusOf: radiusOf, SIZE: SIZE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.SubstanceRender = API;
})(typeof window !== 'undefined' ? window : globalThis);
