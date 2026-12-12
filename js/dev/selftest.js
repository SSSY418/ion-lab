/* 一期自检：node js/dev/selftest.js
 * 校验方程式数量、干态规则覆盖（固-固 ≥20 / 固-气 ≥8 / 固-液 ≥3 / 分解 ≥9）。
 */
'use strict';

const path = require('path');
const D = require(path.join(__dirname, '..', 'equations-data.js'));
const R = require(path.join(__dirname, '..', 'core', 'rule-engine.js'));

let fails = 0;
function check(name, ok, detail) {
  if (!ok) { fails++; console.log('FAIL', name, detail || ''); }
  else console.log('ok  ', name);
}

check('方程式 ≥145 条', D.DATA.length >= 145, '当前 ' + D.DATA.length);

const pairs = [
  ['Fe', 'S'], ['Al', 'S'], ['Cu', 'S'], ['Zn', 'S'], ['Ag', 'S'],
  ['Al', 'Fe2O3'], ['Al', 'CuO'], ['Al', 'Cr2O3'], ['Al', 'Fe3O4'], ['Al', 'MnO2'],
  ['C', 'CuO'], ['C', 'Fe2O3'], ['C', 'Fe3O4'], ['CaO', 'SiO2'], ['CaCO3', 'SiO2'],
  ['SiO2', 'Na2CO3'], ['NH4Cl', 'Ca(OH)2'], ['NH4Cl', 'NaOH'], ['Mg', 'SiO2'], ['CaO', 'C']
];

let pairOk = 0;
pairs.forEach(function (p) {
  if (R.pairRule(p[0], p[1])) pairOk++;
  else console.log('     缺固-固:', p[0], '+', p[1]);
});
check('固-固组合 ≥20 对', pairOk >= 20, '当前 ' + pairOk);

const gasTests = [
  ['Mg', 'O2'], ['Fe', 'O2'], ['Cu', 'O2'], ['Na', 'O2'], ['Al', 'O2'],
  ['C', 'O2'], ['S', 'O2'], ['P', 'O2'], ['Mg', 'CO2'], ['Cu', 'Cl2']
];
let gasOk = 0;
gasTests.forEach(function (t) {
  var ok = R.rules.some(function (r) {
    return r.need.gas === t[1] && r.reactants.some(function (x) { return x.f === t[0]; });
  });
  if (ok) gasOk++;
  else console.log('     缺固-气:', t[0], '+', t[1]);
});
check('固-气组合 ≥8 对', gasOk >= 8, '当前 ' + gasOk);

const waterTests = ['CaO', 'CaC2', 'Na2O2'];
let waterOk = 0;
waterTests.forEach(function (f) {
  var ok = R.rules.some(function (r) {
    return r.need.water && r.reactants.some(function (x) { return x.f === f; });
  });
  if (ok) waterOk++;
  else console.log('     缺固-液:', f, '+ H2O');
});
check('固-液组合 ≥3 对', waterOk >= 3, '当前 ' + waterOk);

const singleTests = ['CaCO3', 'MgCO3', 'NaHCO3', 'NH4Cl', 'Cu(OH)2', 'Fe(OH)3', 'Al(OH)3', 'KMnO4', 'KClO3'];
let singleOk = 0;
singleTests.forEach(function (f) {
  var ok = R.rules.some(function (r) {
    return r.reactants.length === 1 && r.reactants[0].f === f;
  });
  if (ok) singleOk++;
  else console.log('     缺分解:', f);
});
check('加热分解 ≥9 条', singleOk >= 9, '当前 ' + singleOk);

check('规则总数 ≥40', R.rules.length >= 40, '当前 ' + R.rules.length);

console.log(fails ? ('自检失败: ' + fails + ' 项') : '自检通过');
process.exit(fails ? 1 : 0);
