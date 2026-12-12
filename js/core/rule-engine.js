/* 干态反应引擎：从方程式库筛出可在固体盘/坩埚发生的反应
 * 条件模型：{ heat: 0|2|3, ignite, gas, water, catalyst }
 */
(function (global) {
  'use strict';

  var D = global.EquationData ||
    (typeof require !== 'undefined' ? require('../equations-data.js') : null);
  var SUB = global.Substances ||
    (typeof require !== 'undefined' ? require('../data/substances.js') : null);

  var SUBS = '₀₁₂₃₄₅₆₇₈₉';
  function toAscii(f) {
    return String(f).replace(/[₀-₉]/g, function (c) { return String(SUBS.indexOf(c)); });
  }
  function cleanTerm(t) {
    var m = toAscii(t.trim()
      .replace(/\((浓|稀|g|固|液|气)\)/g, '')
      .replace(/[↑↓]/g, '')
      .replace(/\s/g, ''));
    var cm = m.match(/^(\d*)(.*)$/);
    return { f: cm[2], coef: cm[1] ? parseInt(cm[1], 10) : 1 };
  }

  var DRY_SOLIDS = ['Fe', 'Cu', 'Al', 'Mg', 'Na', 'Zn', 'Ag', 'K', 'Ca', 'Cr',
    'S', 'C', 'P', 'Si',
    'CuO', 'Fe2O3', 'Fe3O4', 'CaO', 'MgO', 'Al2O3', 'Na2O', 'Na2O2', 'SiO2',
    'Cr2O3', 'MnO2', 'P2O5',
    'CaCO3', 'MgCO3', 'Na2CO3', 'NaHCO3', 'NH4Cl', 'Ca(OH)2', 'Al(OH)3',
    'Cu(OH)2', 'Fe(OH)3', 'KMnO4', 'KClO3', 'CaC2', 'NaOH', 'Mn'];
  var DRY_GASES = ['O2', 'CO2', 'Cl2', 'H2', 'CO', 'H2S'];

  function stateOf(f) {
    return SUB ? SUB.stateOf(f) : 's';
  }

  var RULES = [];

  if (D) {
    D.DATA.forEach(function (e) {
      var parts = e.eq.split(/[=⇌]/);
      var rs = parts[0].split('+').map(cleanTerm).filter(function (x) { return x.f; });
      var ps = parts[1].split('+').map(function (t) {
        var c = cleanTerm(t);
        return { f: c.f, coef: c.coef, gas: /↑/.test(t), solid: /↓/.test(t) };
      }).filter(function (x) { return x.f; });

      var cond = e.cond || '';
      if (/通电/.test(cond)) return;

      var hasSolid = false;
      for (var i = 0; i < rs.length; i++) {
        var f = rs[i].f;
        var st = stateOf(f);
        if (st === 's') {
          if (DRY_SOLIDS.indexOf(f) < 0) return;
          hasSolid = true;
        } else if (st === 'g') {
          if (DRY_GASES.indexOf(f) < 0) return;
        } else {
          if (f !== 'H2O') return;
        }
      }
      if (!hasSolid) return;

      var need = { heat: 0, ignite: false, gas: null, water: false, catalyst: null };
      if (/点燃/.test(cond)) need.ignite = true;
      else if (/高温/.test(cond)) need.heat = 3;
      else if (/加热/.test(cond)) need.heat = 2;
      if (/MnO₂/.test(cond)) need.catalyst = 'MnO2';

      var gasR = rs.filter(function (r) { return stateOf(r.f) === 'g'; })[0];
      if (gasR) need.gas = gasR.f;
      if (rs.some(function (r) { return r.f === 'H2O'; })) need.water = true;

      RULES.push({
        eq: e.eq, cond: cond, phen: e.phen, cat: e.cat,
        reactants: rs, products: ps, need: need,
        solidPair: rs.length === 2 && rs.every(function (r) { return stateOf(r.f) === 's'; })
      });
    });
  }

  function hasFn(ctx) {
    return ctx && typeof ctx.has === 'function' ? ctx.has : function () { return false; };
  }

  function condText(rule) {
    var n = rule.need;
    if (n.ignite) return '需要点燃' + (n.gas ? '（通入 ' + n.gas + '）' : '');
    if (n.heat === 3) return '需要高温（喷灯）';
    if (n.heat === 2) return '需要加热（酒精灯）';
    if (n.water) return '需要加水';
    if (n.catalyst) return '需要 ' + n.catalyst + ' 作催化剂';
    return '常温即可';
  }

  function missing(rule, ctx) {
    var n = rule.need;
    var has = hasFn(ctx);
    if (n.gas && ctx.gas !== n.gas) return '需要通入 ' + n.gas;
    if (n.water && !ctx.water) return '需要加水';
    if (n.catalyst && !has(n.catalyst)) return '需要 ' + n.catalyst;
    if (n.ignite && !ctx.ignite) return '需要点燃';
    if (!n.ignite && ctx.heat < n.heat) return condText(rule);
    for (var i = 0; i < rule.reactants.length; i++) {
      var r = rule.reactants[i];
      if (r.f === 'H2O') continue;
      if (stateOf(r.f) === 'g') continue;
      if (!has(r.f)) return '缺少 ' + r.f;
    }
    return null;
  }

  function match(ctx) {
    return RULES.filter(function (r) { return missing(r, ctx) === null; });
  }

  function pairRule(a, b) {
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i];
      if (!r.solidPair) continue;
      var fs = r.reactants.map(function (x) { return x.f; });
      if ((fs[0] === a && fs[1] === b) || (fs[0] === b && fs[1] === a)) return r;
    }
    return null;
  }

  var API = {
    rules: RULES,
    match: match,
    missing: missing,
    condText: condText,
    pairRule: pairRule,
    stateOf: stateOf
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.RuleEngine = API;
})(typeof window !== 'undefined' ? window : globalThis);
