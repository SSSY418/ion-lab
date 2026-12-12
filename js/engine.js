/* 离子实验台 · 离子反应数据 + 判定引擎
 * 只覆盖中学（人教版）常见离子对；微溶物按“稀溶液可共存”处理。
 * 浏览器里挂到 window.IonLab；Node 里可直接 require 做自检。
 */
(function (global) {
  'use strict';

  var CATIONS = [
    { id: 'H',   label: 'H⁺',    name: '氢离子' },
    { id: 'Na',  label: 'Na⁺',   name: '钠离子' },
    { id: 'K',   label: 'K⁺',    name: '钾离子' },
    { id: 'NH4', label: 'NH₄⁺',  name: '铵根离子' },
    { id: 'Mg',  label: 'Mg²⁺',  name: '镁离子' },
    { id: 'Ca',  label: 'Ca²⁺',  name: '钙离子' },
    { id: 'Ba',  label: 'Ba²⁺',  name: '钡离子' },
    { id: 'Zn',  label: 'Zn²⁺',  name: '锌离子' },
    { id: 'Fe2', label: 'Fe²⁺',  name: '亚铁离子' },
    { id: 'Cu',  label: 'Cu²⁺',  name: '铜离子' },
    { id: 'Al',  label: 'Al³⁺',  name: '铝离子' },
    { id: 'Fe3', label: 'Fe³⁺',  name: '铁离子' },
    { id: 'Ag',  label: 'Ag⁺',   name: '银离子' }
  ];

  var ANIONS = [
    { id: 'OH',     label: 'OH⁻',     name: '氢氧根离子' },
    { id: 'Cl',     label: 'Cl⁻',     name: '氯离子' },
    { id: 'Br',     label: 'Br⁻',     name: '溴离子' },
    { id: 'I',      label: 'I⁻',      name: '碘离子' },
    { id: 'NO3',    label: 'NO₃⁻',    name: '硝酸根离子' },
    { id: 'SO4',    label: 'SO₄²⁻',   name: '硫酸根离子' },
    { id: 'CO3',    label: 'CO₃²⁻',   name: '碳酸根离子' },
    { id: 'HCO3',   label: 'HCO₃⁻',   name: '碳酸氢根离子' },
    { id: 'CH3COO', label: 'CH₃COO⁻', name: '醋酸根离子' }
  ];

  var K = {};

  function put(c, a, o) { K[c + '|' + a] = o; }

  /* ---------- OH⁻ ---------- */
  put('H', 'OH', {
    eq: 'H⁺ + OH⁻ = H₂O',
    phen: '没有明显现象，但溶液温度升高（中和反应放热，ΔH = −57.3 kJ/mol）',
    verdict: 'no',
    why: 'H⁺ 与 OH⁻ 结合成难电离的水，不能大量共存。'
  });
  put('NH4', 'OH', {
    eq: 'NH₄⁺ + OH⁻ = NH₃·H₂O',
    phen: '常温下无明显现象；加热或浓度大时有刺激性气味的气体放出',
    verdict: 'no',
    why: '生成弱电解质一水合氨（NH₃·H₂O），不能大量共存。'
  });
  put('Mg', 'OH', {
    eq: 'Mg²⁺ + 2OH⁻ = Mg(OH)₂↓',
    phen: '产生白色沉淀',
    verdict: 'no',
    why: 'Mg(OH)₂ 难溶。'
  });
  put('Ca', 'OH', {
    eq: '',
    phen: '澄清石灰水中两者可以共存；浓度较大时会析出微溶的 Ca(OH)₂',
    verdict: 'slight',
    why: 'Ca(OH)₂ 微溶：稀溶液中视为可共存。'
  });
  put('Zn', 'OH', {
    eq: 'Zn²⁺ + 2OH⁻ = Zn(OH)₂↓',
    phen: '产生白色沉淀（继续加强碱，沉淀会溶解）',
    verdict: 'no',
    why: 'Zn(OH)₂ 难溶且两性，不能大量共存。'
  });
  put('Fe2', 'OH', {
    eq: 'Fe²⁺ + 2OH⁻ = Fe(OH)₂↓',
    phen: '白色沉淀迅速变灰绿色，最后变红褐色',
    verdict: 'no',
    why: 'Fe(OH)₂ 难溶，且易被空气中的氧气氧化。'
  });
  put('Cu', 'OH', {
    eq: 'Cu²⁺ + 2OH⁻ = Cu(OH)₂↓',
    phen: '产生蓝色沉淀',
    verdict: 'no',
    why: 'Cu(OH)₂ 难溶。'
  });
  put('Al', 'OH', {
    eq: 'Al³⁺ + 3OH⁻ = Al(OH)₃↓',
    phen: '产生白色沉淀（强碱过量时沉淀又溶解）',
    verdict: 'no',
    why: 'Al(OH)₃ 难溶且两性：过量 OH⁻ 时生成 AlO₂⁻。'
  });
  put('Fe3', 'OH', {
    eq: 'Fe³⁺ + 3OH⁻ = Fe(OH)₃↓',
    phen: '产生红褐色沉淀',
    verdict: 'no',
    why: 'Fe(OH)₃ 难溶。'
  });
  put('Ag', 'OH', {
    eq: '2Ag⁺ + 2OH⁻ = Ag₂O↓ + H₂O',
    phen: '产生棕黑色沉淀',
    verdict: 'no',
    why: 'AgOH 不稳定，立即分解为 Ag₂O。',
    tip: '中学不要求这个方程式，记住“Ag⁺ 与 OH⁻ 不能大量共存”即可。'
  });

  /* ---------- Cl⁻ / Br⁻ / I⁻ ---------- */
  put('Ag', 'Cl', {
    eq: 'Ag⁺ + Cl⁻ = AgCl↓',
    phen: '产生白色沉淀，不溶于稀硝酸',
    verdict: 'no',
    why: 'AgCl 难溶。'
  });
  put('Ag', 'Br', {
    eq: 'Ag⁺ + Br⁻ = AgBr↓',
    phen: '产生淡黄色沉淀',
    verdict: 'no',
    why: 'AgBr 难溶（见光分解，用作感光材料）。'
  });
  put('Ag', 'I', {
    eq: 'Ag⁺ + I⁻ = AgI↓',
    phen: '产生黄色沉淀',
    verdict: 'no',
    why: 'AgI 难溶。'
  });
  put('Fe3', 'I', {
    eq: '2Fe³⁺ + 2I⁻ = 2Fe²⁺ + I₂',
    phen: '溶液颜色加深，析出紫黑色固体',
    verdict: 'no',
    why: 'Fe³⁺ 把 I⁻ 氧化成 I₂，自身被还原成 Fe²⁺。',
    tip: '这是氧化还原反应，不是复分解：不会生成 FeI₃。'
  });
  put('Cu', 'I', {
    eq: '2Cu²⁺ + 4I⁻ = 2CuI↓ + I₂',
    phen: '生成白色沉淀，同时析出碘',
    verdict: 'no',
    why: 'Cu²⁺ 氧化 I⁻，生成难溶的 CuI。',
    tip: '中学不要求，了解“Cu²⁺ 与 I⁻ 会发生氧化还原”即可。'
  });

  /* ---------- NO₃⁻ ---------- */
  put('H', 'NO3', {
    eq: '',
    phen: '两种离子单独混合时不反应，可以大量共存',
    verdict: 'yes',
    why: 'H⁺ 与 NO₃⁻ 本身不发生反应。',
    tip: '但溶液呈酸性时，NO₃⁻ 具有强氧化性（相当于稀硝酸），能氧化 Fe²⁺、I⁻、S²⁻ 等还原性离子——这是离子共存题的高频陷阱。'
  });
  put('Fe2', 'NO3', {
    eq: '',
    phen: '中性或碱性溶液中可以共存',
    verdict: 'yes',
    why: 'Fe²⁺ 与 NO₃⁻ 本身不反应。',
    tip: '若溶液同时含大量 H⁺，NO₃⁻ 会把 Fe²⁺ 氧化成 Fe³⁺，此时不能大量共存。'
  });

  /* ---------- SO₄²⁻ ---------- */
  put('Ba', 'SO4', {
    eq: 'Ba²⁺ + SO₄²⁻ = BaSO₄↓',
    phen: '产生白色沉淀，不溶于稀盐酸和稀硝酸',
    verdict: 'no',
    why: 'BaSO₄ 难溶，是检验 SO₄²⁻ 的经典反应。'
  });
  put('Ca', 'SO4', {
    eq: '',
    phen: '稀溶液中可以共存；浓度大时会析出微溶的 CaSO₄',
    verdict: 'slight',
    why: 'CaSO₄ 微溶，稀溶液按可共存处理。'
  });
  put('Ag', 'SO4', {
    eq: '',
    phen: '稀溶液中可以共存；浓度大时会析出微溶的 Ag₂SO₄',
    verdict: 'slight',
    why: 'Ag₂SO₄ 微溶，稀溶液按可共存处理。'
  });

  /* ---------- CO₃²⁻ ---------- */
  put('H', 'CO3', {
    eq: 'CO₃²⁻ + 2H⁺ = H₂O + CO₂↑',
    phen: '产生无色无味气体，能使澄清石灰水变浑浊',
    verdict: 'no',
    why: '生成 CO₂ 和 H₂O，不能大量共存。',
    tip: '酸不足量时分两步：CO₃²⁻ + H⁺ = HCO₃⁻，再加酸才产生 CO₂。去“烧杯”里能直接看到这两步。'
  });
  put('Mg', 'CO3', {
    eq: 'Mg²⁺ + CO₃²⁻ = MgCO₃↓',
    phen: '产生白色沉淀（MgCO₃ 微溶，浓溶液中更明显）',
    verdict: 'no',
    why: 'MgCO₃ 微溶，不能大量共存。'
  });
  put('Ca', 'CO3', {
    eq: 'Ca²⁺ + CO₃²⁻ = CaCO₃↓',
    phen: '产生白色沉淀',
    verdict: 'no',
    why: 'CaCO₃ 难溶。'
  });
  put('Ba', 'CO3', {
    eq: 'Ba²⁺ + CO₃²⁻ = BaCO₃↓',
    phen: '产生白色沉淀，可溶于稀盐酸',
    verdict: 'no',
    why: 'BaCO₃ 难溶。'
  });
  put('Zn', 'CO3', {
    eq: 'Zn²⁺ + CO₃²⁻ = ZnCO₃↓',
    phen: '产生白色沉淀',
    verdict: 'no',
    why: 'ZnCO₃ 难溶。'
  });
  put('Fe2', 'CO3', {
    eq: 'Fe²⁺ + CO₃²⁻ = FeCO₃↓',
    phen: '产生灰白色沉淀',
    verdict: 'no',
    why: 'FeCO₃ 难溶（中学较少考）。'
  });
  put('Cu', 'CO3', {
    eq: 'Cu²⁺ + CO₃²⁻ = CuCO₃↓',
    phen: '产生蓝绿色沉淀（实际为碱式碳酸铜）',
    verdict: 'no',
    why: 'Cu²⁺ 与 CO₃²⁻ 生成难溶的碳酸盐。'
  });
  put('Al', 'CO3', {
    eq: '2Al³⁺ + 3CO₃²⁻ + 3H₂O = 2Al(OH)₃↓ + 3CO₂↑',
    phen: '产生白色沉淀，同时放出气体',
    verdict: 'no',
    why: '双水解：Al³⁺ 与 CO₃²⁻ 相互促进水解，反应进行到底。'
  });
  put('Fe3', 'CO3', {
    eq: '2Fe³⁺ + 3CO₃²⁻ + 3H₂O = 2Fe(OH)₃↓ + 3CO₂↑',
    phen: '产生红褐色沉淀，同时放出气体',
    verdict: 'no',
    why: '双水解：Fe³⁺ 与 CO₃²⁻ 相互促进水解。'
  });
  put('Ag', 'CO3', {
    eq: '2Ag⁺ + CO₃²⁻ = Ag₂CO₃↓',
    phen: '产生淡黄色沉淀',
    verdict: 'no',
    why: 'Ag₂CO₃ 难溶。'
  });

  /* ---------- HCO₃⁻ ---------- */
  put('H', 'HCO3', {
    eq: 'HCO₃⁻ + H⁺ = H₂O + CO₂↑',
    phen: '产生无色无味气体',
    verdict: 'no',
    why: 'HCO₃⁻ 与 H⁺ 反应生成 CO₂ 和 H₂O。'
  });
  put('OH', 'HCO3', {
    eq: 'HCO₃⁻ + OH⁻ = CO₃²⁻ + H₂O',
    phen: '没有明显现象',
    verdict: 'no',
    why: 'OH⁻ 夺走 H⁺，HCO₃⁻ 转化为 CO₃²⁻。',
    tip: '如果溶液里还有 Ca²⁺ 或 Ba²⁺，生成的 CO₃²⁻ 会接着沉淀，总反应就变成 Ca²⁺ + HCO₃⁻ + OH⁻ = CaCO₃↓ + H₂O。'
  });
  put('Al', 'HCO3', {
    eq: 'Al³⁺ + 3HCO₃⁻ = Al(OH)₃↓ + 3CO₂↑',
    phen: '产生白色沉淀，同时放出气体',
    verdict: 'no',
    why: '双水解，二者不能大量共存。'
  });
  put('Fe3', 'HCO3', {
    eq: 'Fe³⁺ + 3HCO₃⁻ = Fe(OH)₃↓ + 3CO₂↑',
    phen: '产生红褐色沉淀，同时放出气体',
    verdict: 'no',
    why: '双水解，二者不能大量共存。'
  });
  put('Cu', 'HCO3', {
    eq: '2Cu²⁺ + 4HCO₃⁻ = Cu₂(OH)₂CO₃↓ + 3CO₂↑ + H₂O',
    phen: '产生蓝绿色沉淀，同时放出气体',
    verdict: 'no',
    why: 'Cu²⁺ 与 HCO₃⁻ 相互促进水解（双水解），不能大量共存。',
    tip: '中学较少考这个方程式，但“Cu²⁺ 与 HCO₃⁻ 不能大量共存”是常见的判断题。'
  });

  /* ---------- CH₃COO⁻ ---------- */
  put('H', 'CH3COO', {
    eq: 'CH₃COO⁻ + H⁺ = CH₃COOH',
    phen: '没有明显现象（醋酸有刺激性气味）',
    verdict: 'no',
    why: '生成弱酸醋酸，不能大量共存。'
  });
  put('Ag', 'CH3COO', {
    eq: '',
    phen: '稀溶液中可以共存；浓度大时会析出微溶的醋酸银',
    verdict: 'slight',
    why: 'CH₃COOAg 微溶，稀溶液按可共存处理。'
  });

  var ALIASES = {};
  CATIONS.concat(ANIONS).forEach(function (ion) { ALIASES[ion.id] = ion; });

  function react(cationId, anionId) {
    var c = ALIASES[cationId], a = ALIASES[anionId];
    if (!c || !a) return null;
    var r = K[cationId + '|' + anionId];
    if (!r) {
      return {
        cation: c, anion: a,
        verdict: 'yes',
        phen: '两种离子互不反应，可以在同一溶液中大量共存',
        eq: '',
        why: '没有生成沉淀、气体或弱电解质，也没有发生氧化还原。',
        tip: ''
      };
    }
    return {
      cation: c,
      anion: a,
      verdict: r.verdict || 'no',
      phen: r.phen,
      eq: r.eq || '',
      why: r.why,
      tip: r.tip || ''
    };
  }

  var QUESTIONS = [
    {
      q: '下列离子方程式书写正确的是',
      opts: [
        '铁与稀盐酸反应：2Fe + 6H⁺ = 2Fe³⁺ + 3H₂↑',
        '碳酸钙与稀盐酸反应：CaCO₃ + 2H⁺ = Ca²⁺ + CO₂↑ + H₂O',
        '氢氧化钡与稀硫酸反应：Ba²⁺ + SO₄²⁻ = BaSO₄↓',
        '钠与水反应：Na + 2H₂O = Na⁺ + 2OH⁻ + H₂↑'
      ],
      ans: 1,
      exp: '铁与稀酸只生成 Fe²⁺，不生成 Fe³⁺；Ba(OH)₂ 与 H₂SO₄ 还漏了 H⁺ + OH⁻ = H₂O；钠与水那行电荷不守恒（右边 −1）。碳酸钙难溶，写离子方程式时保留化学式不拆，所以这一项正确。'
    },
    {
      q: '将少量 CO₂ 通入 NaOH 溶液中，离子方程式正确的是',
      opts: [
        'CO₂ + OH⁻ = HCO₃⁻',
        'CO₂ + OH⁻ = CO₃²⁻ + H₂O',
        'CO₂ + 2OH⁻ = CO₃²⁻ + H₂O',
        'CO₂ + 2OH⁻ = CO₃²⁻ + H₂↑'
      ],
      ans: 2,
      exp: 'CO₂ 少量时生成正盐 Na₂CO₃；CO₂ 过量时才生成酸式盐 NaHCO₃。第二项电荷不守恒，第四项凭空出现了 H₂。'
    },
    {
      q: '向 NaHCO₃ 溶液中加入少量 Ca(OH)₂ 溶液，离子方程式正确的是',
      opts: [
        'Ca²⁺ + OH⁻ + HCO₃⁻ = CaCO₃↓ + H₂O',
        'Ca²⁺ + 2OH⁻ + 2HCO₃⁻ = CaCO₃↓ + CO₃²⁻ + 2H₂O',
        'Ca²⁺ + 2HCO₃⁻ = CaCO₃↓ + CO₂↑ + H₂O',
        'Ca²⁺ + 2OH⁻ = Ca(OH)₂↓'
      ],
      ans: 1,
      exp: '“少量”的物质按化学式组成完全反应：Ca(OH)₂ 少量，Ca²⁺ 与 OH⁻ 按 1 : 2 全部用掉，HCO₃⁻ 过量。第一项是 NaHCO₃ 少量时的式子，两者别记混。'
    },
    {
      q: '在无色透明溶液中，能大量共存的离子组是',
      opts: [
        'Na⁺、K⁺、Cl⁻、HCO₃⁻',
        'Fe³⁺、Cl⁻、Na⁺、NO₃⁻',
        'K⁺、SO₄²⁻、Cu²⁺、Cl⁻',
        'Ag⁺、NO₃⁻、Cl⁻、Na⁺'
      ],
      ans: 0,
      exp: 'Fe³⁺ 呈棕黄色、Cu²⁺ 呈蓝色，都违背“无色”；Ag⁺ 与 Cl⁻ 生成 AgCl 沉淀。第一组四种离子互不反应，且都无色。'
    },
    {
      q: 'FeCl₃ 溶液与 KI 溶液混合，离子方程式正确的是',
      opts: [
        'Fe³⁺ + I⁻ = Fe²⁺ + I',
        '2Fe³⁺ + 6I⁻ = 2FeI₃',
        '2Fe³⁺ + 2I⁻ = 2Fe²⁺ + I₂',
        '2Fe³⁺ + 2I⁻ = 2Fe²⁺ + I₂↑'
      ],
      ans: 2,
      exp: 'Fe³⁺ 把 I⁻ 氧化成 I₂，自身被还原为 Fe²⁺，电子守恒。I₂ 在常温下是固体，不标 ↑；Fe³⁺ 与 I⁻ 发生氧化还原，不会生成 FeI₃。'
    },
    {
      q: 'Al³⁺ 与 HCO₃⁻ 能否在同一溶液中大量共存？',
      opts: [
        '能，二者都是离子，互不反应',
        '不能，发生双水解：Al³⁺ + 3HCO₃⁻ = Al(OH)₃↓ + 3CO₂↑',
        '不能，生成 Al₂(CO₃)₃ 沉淀',
        '不能，发生氧化还原反应'
      ],
      ans: 1,
      exp: 'Al³⁺ 水解显酸性，HCO₃⁻ 水解显碱性，二者相互促进水解（双水解），生成 Al(OH)₃ 沉淀和 CO₂ 气体，反应进行到底。'
    },
    {
      q: '醋酸与 NaOH 溶液反应的离子方程式是',
      opts: [
        'H⁺ + OH⁻ = H₂O',
        'CH₃COOH + Na⁺ + OH⁻ = CH₃COONa + H₂O',
        'CH₃COO⁻ + H⁺ = CH₃COOH',
        'CH₃COOH + OH⁻ = CH₃COO⁻ + H₂O'
      ],
      ans: 3,
      exp: '醋酸是弱酸，写离子方程式时保留化学式、不拆成 H⁺；CH₃COONa 可溶，拆成 CH₃COO⁻ 和 Na⁺ 后 Na⁺ 两边约掉。'
    },
    {
      q: 'Ba(OH)₂ 溶液与稀硫酸反应的离子方程式是',
      opts: [
        'Ba²⁺ + SO₄²⁻ = BaSO₄↓',
        'H⁺ + OH⁻ = H₂O',
        'Ba²⁺ + 2OH⁻ + 2H⁺ + SO₄²⁻ = BaSO₄↓ + 2H₂O',
        'Ba²⁺ + OH⁻ + H⁺ + SO₄²⁻ = BaSO₄↓ + H₂O'
      ],
      ans: 2,
      exp: 'Ba²⁺ 与 SO₄²⁻ 生成沉淀、H⁺ 与 OH⁻ 生成水，两组都反应；Ba(OH)₂ 中 Ba²⁺ 与 OH⁻ 是 1 : 2，所以系数不能各写 1。'
    },
    {
      q: '在酸性（含大量 H⁺）溶液中，能大量共存的离子组是',
      opts: [
        'Fe²⁺、NO₃⁻、Cl⁻、Na⁺',
        'Na⁺、K⁺、SO₄²⁻、Cl⁻',
        'HCO₃⁻、Na⁺、Cl⁻、K⁺',
        'Ag⁺、NO₃⁻、Cl⁻、K⁺'
      ],
      ans: 1,
      exp: '酸性条件下 H⁺ 与 NO₃⁻ 相当于稀硝酸，会氧化 Fe²⁺；HCO₃⁻ 遇 H⁺ 放出 CO₂；Ag⁺ 与 Cl⁻ 生成沉淀。第二组四种离子互不反应。'
    },
    {
      q: '少量铁粉加入 FeCl₃ 溶液中，离子方程式正确的是',
      opts: [
        'Fe + Fe³⁺ = 2Fe²⁺',
        '2Fe³⁺ + Fe = 2Fe²⁺',
        'Fe + 3Fe³⁺ = 4Fe²⁺',
        '2Fe³⁺ + Fe = 3Fe²⁺'
      ],
      ans: 3,
      exp: '铁被氧化为 Fe²⁺，Fe³⁺ 被还原为 Fe²⁺。检查守恒：左边电荷 2×(+3) = +6，右边 3×(+2) = +6，原子也守恒。其余三项电荷都不守恒。'
    }
  ];

  var API = {
    CATIONS: CATIONS,
    ANIONS: ANIONS,
    REACTIONS: K,
    QUESTIONS: QUESTIONS,
    react: react,
    findIon: function (id) { return ALIASES[id] || null; }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    global.IonLab = API;
  }
})(typeof window !== 'undefined' ? window : globalThis);
