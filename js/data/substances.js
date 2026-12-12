/* 物质注册表：外观 / 形态 / 颜色（全站唯一来源）
 * 颜色禁令：不得使用随机色；未列出的物质按形态取固定默认色。
 */
(function (global) {
  'use strict';

  var D = global.EquationData ||
    (typeof require !== 'undefined' ? require('../equations-data.js') : null);

  var GAS = ['H2', 'O2', 'N2', 'Cl2', 'CO2', 'SO2', 'SO3', 'NH3', 'NO', 'NO2', 'CO', 'H2S', 'SiF4', 'CH4', 'C2H4', 'C2H2'];
  var LIQUID = ['H2O', 'H2SO4', 'HNO3', 'CH3COOH', 'C2H5OH', 'CH3COOC2H5', 'HCl', 'H2O2', 'Br2'];

  var FORM = {
    Fe: 'metal', Cu: 'metal', Al: 'metal', Mg: 'metal', Na: 'metal', Zn: 'metal',
    Ag: 'metal', K: 'metal', Ca: 'metal', Cr: 'metal',
    S: 'powder', P: 'powder', C: 'flake', Si: 'granule',
    CuO: 'powder', Fe2O3: 'powder', Fe3O4: 'powder', CaO: 'granule', MgO: 'powder',
    Al2O3: 'powder', Na2O: 'powder', Na2O2: 'powder', SiO2: 'granule',
    Cr2O3: 'powder', MnO2: 'powder', P2O5: 'powder',
    CaCO3: 'powder', MgCO3: 'powder', Na2CO3: 'granule', NaHCO3: 'powder',
    NH4Cl: 'powder', 'Ca(OH)2': 'powder', 'Al(OH)3': 'powder',
    'Cu(OH)2': 'powder', 'Fe(OH)3': 'powder', 'Fe(OH)2': 'powder',
    KMnO4: 'crystal', I2: 'crystal', CuSO4: 'crystal', KNO3: 'crystal',
    KClO3: 'crystal', AgNO3: 'crystal', NaCl: 'granule', BaCl2: 'crystal',
    Al2S3: 'powder', Cu2S: 'powder', ZnS: 'powder', Ag2S: 'powder',
    CaC2: 'granule', CaSiO3: 'powder', Na2SiO3: 'powder', FeS: 'powder',
    AgCl: 'powder', BaSO4: 'powder', CaSO4: 'powder'
  };

  /* 主色：优先真实物质色；未列出按形态默认 */
  var COLOR = {
    S: '#E9D24A', Fe: '#6E7276', Al: '#C9CDD2', Cu: '#B0552B', CuO: '#1E1E20',
    Fe2O3: '#8C2F1A', CaCO3: '#F2F0E6', SiO2: '#E8E6DC', NH4Cl: '#F7F5EC',
    'Ca(OH)2': '#F2EFE3', CaO: '#EFEDE2', C: '#2A2A2C', Na: '#D8D2C0',
    Mg: '#D5D8DA', Zn: '#A9B3BA', Ag: '#D9D9D9', K: '#D8D2C2', Ca: '#D5D8DA',
    Al2O3: '#F1EFE4', MgO: '#F4F3EA', Na2O: '#E9E5D5', Na2O2: '#EFE0A0',
    Fe3O4: '#3A3A3A', Cr2O3: '#3E6B4A', MnO2: '#2F2F2F', P2O5: '#F4F2E8',
    KMnO4: '#6A3F86', I2: '#5A3A1E', CuSO4: '#3B82C4', KNO3: '#F7F5EA',
    KClO3: '#F7F5EA', AgNO3: '#F7F5EA', NaCl: '#F6F4EA', BaCl2: '#F7F5EA',
    Na2CO3: '#F4F2E6', NaHCO3: '#F2F0E4', 'Cu(OH)2': '#4A90C2',
    'Fe(OH)3': '#A0522D', 'Fe(OH)2': '#C9D6C6', 'Al(OH)3': '#F2F0E6',
    MgCO3: '#F2F0E4', Al2S3: '#4A4A44', Cu2S: '#2F2F2F', ZnS: '#F4F2E6',
    Ag2S: '#2A2A2A', CaC2: '#6B6B66', CaSiO3: '#F2EFE2', Na2SiO3: '#E8E6DC',
    P: '#8A3B2A', Si: '#7A7F84', Cr: '#B8B8B8', FeS: '#3D3D38',
    AgCl: '#F7F6EA', BaSO4: '#F7F6EA', CaSO4: '#F2F0E0'
  };

  var DEFAULT_COLOR = {
    powder: '#F1EFE4', granule: '#E6E3D5', metal: '#B9BDC1',
    crystal: '#E8E4F2', flake: '#4A4A4E', liquid: '#DDEFE9', gas: '#E8F0F4'
  };

  var PROFILE = {
    powder: { grain: 420, heap: 0.34, luster: 0.05 },
    granule: { grain: 60, heap: 0.32, luster: 0.10 },
    metal: { grain: 12, heap: 0.30, luster: 0.60 },
    crystal: { grain: 10, heap: 0.28, luster: 0.45 },
    flake: { grain: 30, heap: 0.22, luster: 0.30 },
    liquid: { grain: 0, heap: 0, luster: 0.20 },
    gas: { grain: 0, heap: 0, luster: 0.10 }
  };

  function lighten(hex, p) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var f = function (v) { return Math.min(255, Math.round(v + (255 - v) * p)); };
    return '#' + [f(r), f(g), f(b)].map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
  }
  function darken(hex, p) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var f = function (v) { return Math.max(0, Math.round(v * (1 - p))); };
    return '#' + [f(r), f(g), f(b)].map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
  }

  var cache = {};

  function get(f) {
    var key = String(f).replace('|conc', '');
    if (cache[key]) return cache[key];

    var state = GAS.indexOf(key) >= 0 ? 'g' : LIQUID.indexOf(key) >= 0 ? 'l' : 's';
    var form = FORM[key] || (state === 'g' ? 'gas' : state === 'l' ? 'liquid' : 'powder');
    var color = COLOR[key] || DEFAULT_COLOR[form];
    var prof = PROFILE[form] || PROFILE.powder;
    var name = (D && D.NAMES && D.NAMES[key]) || key;

    var rec = {
      f: key,
      n: name,
      state: state,
      form: form,
      color: color,
      color2: lighten(color, 0.18),
      color3: darken(color, 0.30),
      grain: prof.grain,
      heap: prof.heap,
      luster: prof.luster
    };
    cache[key] = rec;
    return rec;
  }

  var API = {
    get: get,
    formOf: function (f) { return get(f).form; },
    colorOf: function (f) { return get(f).color; },
    stateOf: function (f) { return get(f).state; },
    all: function () { return Object.keys(D && D.NAMES ? D.NAMES : {}); }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.Substances = API;
})(typeof window !== 'undefined' ? window : globalThis);
