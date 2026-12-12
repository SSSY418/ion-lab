/* 方程式配平自检：node js/dev/balance.js
 * 退出码 0 = 全部通过；非 0 = 有未配平/解析失败/词表外条件。
 */
'use strict';

const path = require('path');
const D = require(path.join(__dirname, '..', 'equations-data.js'));

const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const toDigits = s => s.replace(/[₀-₉]/g, c => String(SUBS.indexOf(c)));

function parseFormula(f) {
  let i = 0;
  function num() {
    let n = '';
    while (i < f.length && /\d/.test(f[i])) { n += f[i]; i++; }
    return n ? parseInt(n, 10) : 1;
  }
  function group() {
    const atoms = {};
    while (i < f.length) {
      const ch = f[i];
      if (ch === '(') {
        i++;
        const inner = group();
        if (f[i] !== ')') throw new Error('缺少右括号: ' + f);
        i++;
        const n = num();
        for (const k in inner) atoms[k] = (atoms[k] || 0) + inner[k] * n;
      } else if (ch === ')') {
        return atoms;
      } else if (/[A-Z]/.test(ch)) {
        let el = ch; i++;
        while (i < f.length && /[a-z]/.test(f[i])) { el += f[i]; i++; }
        const n = num();
        atoms[el] = (atoms[el] || 0) + n;
      } else {
        throw new Error('无法解析字符 "' + ch + '" 于 ' + f);
      }
    }
    return atoms;
  }
  const r = group();
  if (i !== f.length) throw new Error('未消费完: ' + f);
  return r;
}

function sideAtoms(side) {
  const total = {};
  for (let term of side.split('+')) {
    term = term.trim();
    if (!term) continue;
    const t = toDigits(term)
      .replace(/\((浓|稀|g|固|液|气)\)/g, '')
      .replace(/[↑↓\s]/g, '');
    const m = t.match(/^(\d*)(.*)$/);
    const coeff = m[1] ? parseInt(m[1], 10) : 1;
    const formula = m[2];
    if (!formula) throw new Error('空物质: ' + term);
    const atoms = parseFormula(formula);
    for (const k in atoms) total[k] = (total[k] || 0) + atoms[k] * coeff;
  }
  return total;
}

const COND_WORDS = /常温|点燃|加热|高温|通电|催化|MnO₂|浓硫酸|过量|少量|高压/;

const issues = [];
const seen = new Set();

for (const e of D.DATA) {
  const eq = e.eq.replace(/⇌/g, '=');
  const parts = eq.split('=');
  if (parts.length !== 2) { issues.push(`等号异常: ${e.eq}`); continue; }
  if (seen.has(e.eq)) issues.push('重复: ' + e.eq);
  seen.add(e.eq);
  if (!e.phen) issues.push('缺现象: ' + e.eq);
  if (e.cond && !COND_WORDS.test(e.cond)) issues.push('条件词表外: ' + e.eq + ' | ' + e.cond);
  try {
    const L = sideAtoms(parts[0]);
    const R = sideAtoms(parts[1]);
    const keys = new Set([...Object.keys(L), ...Object.keys(R)]);
    const diffs = [];
    for (const k of keys) if ((L[k] || 0) !== (R[k] || 0)) diffs.push(`${k}: ${L[k] || 0}≠${R[k] || 0}`);
    if (diffs.length) issues.push(`未配平: ${e.eq}\n    ${diffs.join(', ')}`);
  } catch (err) {
    issues.push(`解析失败: ${e.eq}\n    ${err.message}`);
  }
}

const total = D.DATA.length;
console.log('方程式总数:', total, '| 需要 ≥145:', total >= 145 ? 'ok' : '不足');
if (issues.length) {
  console.log('问题', issues.length, '条:');
  issues.forEach(x => console.log(' -', x));
  process.exit(1);
}
console.log('配平/现象/条件检查: 全部通过');
