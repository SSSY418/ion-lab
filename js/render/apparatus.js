/* 装置绘制：酒精灯 / 喷灯（含分层火焰、辉光、热浪）
 * 统一接口：Apparatus.lamp(ctx, {x, baseY, scale, lit, blowtorch, t, targetY})
 */
(function (global) {
  'use strict';

  function alcoholBody(ctx, x, base, s) {
    var w = 46 * s, h = 50 * s;
    var top = base - h;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 3 * s, top + 8 * s);
    ctx.quadraticCurveTo(x - w / 2, top, x - w / 2 + 8 * s, top);
    ctx.lineTo(x + w / 2 - 8 * s, top);
    ctx.quadraticCurveTo(x + w / 2, top, x + w / 2 - 3 * s, top + 8 * s);
    ctx.quadraticCurveTo(x + w / 2 - 1 * s, base - 6 * s, x + w / 2 - 8 * s, base);
    ctx.lineTo(x - w / 2 + 8 * s, base);
    ctx.quadraticCurveTo(x - w / 2 + 1 * s, base - 6 * s, x - w / 2 + 3 * s, top + 8 * s);
    ctx.closePath();

    var glass = ctx.createLinearGradient(x - w / 2, top, x + w / 2, base);
    glass.addColorStop(0, 'rgba(238,250,246,.9)');
    glass.addColorStop(0.45, 'rgba(206,230,223,.75)');
    glass.addColorStop(1, 'rgba(170,200,192,.7)');
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,150,142,.55)';
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 5 * s, base - 16 * s);
    ctx.lineTo(x + w / 2 - 5 * s, base - 16 * s);
    ctx.lineTo(x + w / 2 - 8 * s, base - 2 * s);
    ctx.lineTo(x - w / 2 + 8 * s, base - 2 * s);
    ctx.closePath();
    ctx.fillStyle = 'rgba(150,205,192,.35)';
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.fillRect(x - w / 2 + 4 * s, top + 6 * s, 3 * s, h - 14 * s);
    ctx.restore();

    var neckW = 16 * s, neckH = 10 * s;
    ctx.fillStyle = 'rgba(214,234,228,.95)';
    ctx.fillRect(x - neckW / 2, top - neckH, neckW, neckH + 1);
    ctx.strokeStyle = 'rgba(120,150,142,.5)';
    ctx.strokeRect(x - neckW / 2, top - neckH, neckW, neckH);

    ctx.fillStyle = '#5c5548';
    ctx.fillRect(x - 3 * s, top - neckH - 5 * s, 6 * s, 6 * s);
    return top - neckH - 5 * s;
  }

  function torchBody(ctx, x, base, s) {
    var w = 40 * s, h = 34 * s;
    var top = base - h;

    ctx.save();
    var metal = ctx.createLinearGradient(x - w / 2, top, x + w / 2, base);
    metal.addColorStop(0, '#b9c3c8');
    metal.addColorStop(0.5, '#8d979c');
    metal.addColorStop(1, '#5f6a6f');
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + 4 * s);
    ctx.quadraticCurveTo(x - w / 2, top, x - w / 2 + 4 * s, top);
    ctx.lineTo(x + w / 2 - 4 * s, top);
    ctx.quadraticCurveTo(x + w / 2, top, x + w / 2, top + 4 * s);
    ctx.lineTo(x + w / 2, base);
    ctx.lineTo(x - w / 2, base);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(50,60,64,.5)';
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.fillRect(x - w / 2 + 4 * s, top + 6 * s, 3 * s, h - 12 * s);

    ctx.fillStyle = '#3d464a';
    ctx.fillRect(x - 8 * s, top - 8 * s, 16 * s, 9 * s);
    ctx.fillStyle = '#6d777c';
    ctx.fillRect(x - 4 * s, top - 14 * s, 8 * s, 7 * s);
    ctx.restore();
    return top - 14 * s;
  }

  function flame(ctx, x, wickY, targetY, s, t, blue) {
    var h = Math.max(24, wickY - targetY);
    var wob = Math.sin(t * 9) * 2.2 * s;
    var wob2 = Math.cos(t * 6.3) * 1.6 * s;

    var glow = ctx.createRadialGradient(x, wickY - h * 0.35, 2, x, wickY - h * 0.35, h * 0.9);
    glow.addColorStop(0, blue ? 'rgba(120,170,255,.35)' : 'rgba(255,170,70,.30)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, wickY - h * 0.35, h * 0.9, 0, 6.2832);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x - 9 * s, wickY);
    ctx.quadraticCurveTo(x - 11 * s + wob, wickY - h * 0.55, x + wob2, wickY - h);
    ctx.quadraticCurveTo(x + 11 * s + wob, wickY - h * 0.55, x + 9 * s, wickY);
    ctx.closePath();
    var outer = ctx.createLinearGradient(x, wickY, x, wickY - h);
    if (blue) {
      outer.addColorStop(0, 'rgba(110,170,255,.85)');
      outer.addColorStop(0.55, 'rgba(70,130,235,.7)');
      outer.addColorStop(1, 'rgba(150,200,255,.15)');
    } else {
      outer.addColorStop(0, 'rgba(255,150,40,.9)');
      outer.addColorStop(0.5, 'rgba(255,185,80,.85)');
      outer.addColorStop(1, 'rgba(255,220,150,.15)');
    }
    ctx.fillStyle = outer;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x - 4.5 * s, wickY);
    ctx.quadraticCurveTo(x - 5 * s + wob * 0.6, wickY - h * 0.45, x + wob2 * 0.6, wickY - h * 0.72);
    ctx.quadraticCurveTo(x + 5 * s + wob * 0.6, wickY - h * 0.45, x + 4.5 * s, wickY);
    ctx.closePath();
    var inner = ctx.createLinearGradient(x, wickY, x, wickY - h * 0.72);
    if (blue) {
      inner.addColorStop(0, 'rgba(235,248,255,.95)');
      inner.addColorStop(1, 'rgba(190,225,255,.2)');
    } else {
      inner.addColorStop(0, 'rgba(255,244,200,.98)');
      inner.addColorStop(1, 'rgba(255,210,120,.25)');
    }
    ctx.fillStyle = inner;
    ctx.fill();

    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = blue ? 'rgba(160,200,255,.8)' : 'rgba(255,190,120,.8)';
    ctx.lineWidth = 2 * s;
    for (var i = 0; i < 3; i++) {
      var yy = wickY - h - 6 * s - i * 7 * s;
      ctx.beginPath();
      for (var gx = -12 * s; gx <= 12 * s; gx += 4 * s) {
        var gy = yy + Math.sin(gx * 0.25 + t * 3 + i) * 2.2 * s;
        if (gx === -12 * s) ctx.moveTo(x + gx, gy);
        else ctx.lineTo(x + gx, gy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function lamp(ctx, o) {
    var s = o.scale || 1;
    var wickY;
    if (o.blowtorch) wickY = torchBody(ctx, o.x, o.baseY, s);
    else wickY = alcoholBody(ctx, o.x, o.baseY, s);

    if (o.lit) {
      flame(ctx, o.x, wickY, o.targetY != null ? o.targetY : wickY - 60 * s, s, o.t || 0, !!o.blowtorch);
    }
  }

  var API = { lamp: lamp };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.Apparatus = API;
})(typeof window !== 'undefined' ? window : globalThis);
