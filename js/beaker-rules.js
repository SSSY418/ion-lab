/* 离子烧杯 · 粒子反应规则
 * 一个圆点代表一个离子；碰到一起才反应。
 * 方程式与 engine.js 保持一致（由 .check.js 交叉校验）。
 */
(function (global) {
  'use strict';

  var IONS = {
    /* 阳离子 */
    H:   { id: 'H',   label: 'H⁺',    name: '氢离子',   charge: 1,  side: 'c' },
    Na:  { id: 'Na',  label: 'Na⁺',   name: '钠离子',   charge: 1,  side: 'c' },
    NH4: { id: 'NH4', label: 'NH₄⁺',  name: '铵根离子', charge: 1,  side: 'c' },
    Mg:  { id: 'Mg',  label: 'Mg²⁺',  name: '镁离子',   charge: 2,  side: 'c' },
    Ca:  { id: 'Ca',  label: 'Ca²⁺',  name: '钙离子',   charge: 2,  side: 'c' },
    Ba:  { id: 'Ba',  label: 'Ba²⁺',  name: '钡离子',   charge: 2,  side: 'c' },
    Fe3: { id: 'Fe3', label: 'Fe³⁺',  name: '铁离子',   charge: 3,  side: 'c' },
    Cu:  { id: 'Cu',  label: 'Cu²⁺',  name: '铜离子',   charge: 2,  side: 'c' },
    Ag:  { id: 'Ag',  label: 'Ag⁺',   name: '银离子',   charge: 1,  side: 'c' },
    /* 阴离子 */
    OH:   { id: 'OH',   label: 'OH⁻',   name: '氢氧根',   charge: -1, side: 'a' },
    Cl:   { id: 'Cl',   label: 'Cl⁻',   name: '氯离子',   charge: -1, side: 'a' },
    I:    { id: 'I',    label: 'I⁻',    name: '碘离子',   charge: -1, side: 'a' },
    NO3:  { id: 'NO3',  label: 'NO₃⁻',  name: '硝酸根',   charge: -1, side: 'a' },
    SO4:  { id: 'SO4',  label: 'SO₄²⁻', name: '硫酸根',   charge: -2, side: 'a' },
    CO3:  { id: 'CO3',  label: 'CO₃²⁻', name: '碳酸根',   charge: -2, side: 'a' },
    HCO3: { id: 'HCO3', label: 'HCO₃⁻', name: '碳酸氢根', charge: -1, side: 'a' }
  };

  var ORDER_C = ['H', 'Na', 'NH4', 'Mg', 'Ca', 'Ba', 'Fe3', 'Cu', 'Ag'];
  var ORDER_A = ['OH', 'Cl', 'I', 'NO3', 'SO4', 'CO3', 'HCO3'];

  var LIST = [
    { a: 'H', b: 'OH', kind: 'water', product: 'H₂O', color: '#7cc4d8',
      eq: 'H⁺ + OH⁻ = H₂O', phen: '生成水，中和放热' },

    { a: 'NH4', b: 'OH', kind: 'weak', product: 'NH₃·H₂O', color: '#a8b6a0',
      eq: 'NH₄⁺ + OH⁻ = NH₃·H₂O', phen: '生成弱电解质一水合氨' },

    { a: 'Mg', b: 'OH', kind: 'precip', product: 'Mg(OH)₂', color: '#ece9d9',
      eq: 'Mg²⁺ + 2OH⁻ = Mg(OH)₂↓', phen: '白色沉淀' },
    { a: 'Fe3', b: 'OH', kind: 'precip', product: 'Fe(OH)₃', color: '#a0522d',
      eq: 'Fe³⁺ + 3OH⁻ = Fe(OH)₃↓', phen: '红褐色沉淀' },
    { a: 'Cu', b: 'OH', kind: 'precip', product: 'Cu(OH)₂', color: '#4a90c2',
      eq: 'Cu²⁺ + 2OH⁻ = Cu(OH)₂↓', phen: '蓝色沉淀' },
    { a: 'Ag', b: 'OH', kind: 'precip', product: 'Ag₂O', color: '#5a4632',
      eq: '2Ag⁺ + 2OH⁻ = Ag₂O↓ + H₂O', phen: '棕黑色沉淀（AgOH 不稳定）' },

    { a: 'Ag', b: 'Cl', kind: 'precip', product: 'AgCl', color: '#f2f0df',
      eq: 'Ag⁺ + Cl⁻ = AgCl↓', phen: '白色沉淀，不溶于稀硝酸' },
    { a: 'Ag', b: 'I', kind: 'precip', product: 'AgI', color: '#e8c53a',
      eq: 'Ag⁺ + I⁻ = AgI↓', phen: '黄色沉淀' },

    { a: 'Ba', b: 'SO4', kind: 'precip', product: 'BaSO₄', color: '#f2f0df',
      eq: 'Ba²⁺ + SO₄²⁻ = BaSO₄↓', phen: '白色沉淀，不溶于酸' },
    { a: 'Ba', b: 'CO3', kind: 'precip', product: 'BaCO₃', color: '#efecdb',
      eq: 'Ba²⁺ + CO₃²⁻ = BaCO₃↓', phen: '白色沉淀，溶于稀盐酸' },
    { a: 'Ca', b: 'CO3', kind: 'precip', product: 'CaCO₃', color: '#efecdb',
      eq: 'Ca²⁺ + CO₃²⁻ = CaCO₃↓', phen: '白色沉淀' },
    { a: 'Mg', b: 'CO3', kind: 'precip', product: 'MgCO₃', color: '#eae7d5',
      eq: 'Mg²⁺ + CO₃²⁻ = MgCO₃↓', phen: '白色沉淀（微溶）' },
    { a: 'Ag', b: 'CO3', kind: 'precip', product: 'Ag₂CO₃', color: '#efe0a8',
      eq: '2Ag⁺ + CO₃²⁻ = Ag₂CO₃↓', phen: '淡黄色沉淀' },

    { a: 'H', b: 'CO3', kind: 'transform', from: 'CO3', to: 'HCO3',
      product: 'HCO₃⁻', color: '#bfe0d8',
      eq: 'CO₃²⁻ + H⁺ = HCO₃⁻', phen: '酸不足量：先变成 HCO₃⁻，还不冒泡' },
    { a: 'H', b: 'HCO3', kind: 'gas', product: 'CO₂', color: '#dff0ea',
      eq: 'HCO₃⁻ + H⁺ = H₂O + CO₂↑', phen: '冒出气泡（CO₂）' },

    { a: 'OH', b: 'HCO3', kind: 'transform', from: 'HCO3', to: 'CO3',
      product: 'CO₃²⁻', color: '#bfe0d8',
      eq: 'HCO₃⁻ + OH⁻ = CO₃²⁻ + H₂O', phen: 'HCO₃⁻ 转化为 CO₃²⁻' },

    { a: 'Fe3', b: 'CO3', kind: 'both', product: 'Fe(OH)₃ + CO₂', color: '#a0522d',
      eq: '2Fe³⁺ + 3CO₃²⁻ + 3H₂O = 2Fe(OH)₃↓ + 3CO₂↑', phen: '红褐色沉淀，同时冒泡（双水解）' },

    { a: 'Fe3', b: 'I', kind: 'redox', product: 'I₂', color: '#8a4a1e',
      eq: '2Fe³⁺ + 2I⁻ = 2Fe²⁺ + I₂', phen: '析出碘，溶液颜色变深' },
    { a: 'Cu', b: 'I', kind: 'redox', product: 'CuI + I₂', color: '#8a4a1e',
      eq: '2Cu²⁺ + 4I⁻ = 2CuI↓ + I₂', phen: '生成白色 CuI，同时析出碘' }
  ];

  var RULES = {};
  LIST.forEach(function (r) {
    var full = {
      a: r.a, b: r.b, kind: r.kind, product: r.product,
      color: r.color, eq: r.eq, phen: r.phen,
      from: r.from || null, to: r.to || null
    };
    RULES[r.a + '|' + r.b] = full;
    RULES[r.b + '|' + r.a] = full;
  });

  var API = {
    IONS: IONS,
    LIST: LIST,
    RULES: RULES,
    ORDER_C: ORDER_C,
    ORDER_A: ORDER_A,
    rule: function (x, y) { return RULES[x + '|' + y] || null; }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.BeakerRules = API;
})(typeof window !== 'undefined' ? window : globalThis);
