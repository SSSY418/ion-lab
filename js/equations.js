/* 化学方程式库 · 交互 */
(function () {
  'use strict';

  var D = window.EquationData;
  if (!D) return;

  var state = { q: '', cat: '全部' };
  var listEl = document.getElementById('list');
  var metaEl = document.getElementById('meta');
  var input = document.getElementById('q');
  var clearBtn = document.getElementById('clear');
  var chipsEl = document.getElementById('cats');

  function countByCat(cat) {
    if (cat === '全部') return D.DATA.length;
    return D.DATA.filter(function (e) { return e.cat === cat; }).length;
  }

  function buildChips() {
    var cats = ['全部'].concat(D.CATS);
    cats.forEach(function (cat) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.dataset.cat = cat;
      b.innerHTML = cat + '<span class="n">' + countByCat(cat) + '</span>';
      b.addEventListener('click', function () {
        state.cat = cat;
        paint();
      });
      chipsEl.appendChild(b);
    });
  }

  var TYPE_CLASS = {
    '化合': 't-combine',
    '分解': 't-decomp',
    '置换': 't-replace',
    '复分解': 't-meta',
    '氧化还原': 't-redox',
    '加成': 't-add',
    '酯化': 't-ester',
    '水解': 't-hydro'
  };

  function cardHTML(e) {
    var meta = '<span class="cat">' + e.cat + '</span>' +
      '<span class="type ' + (TYPE_CLASS[e.type] || 't-meta') + '">' + e.type + '</span>';
    if (e.cond) meta += '<span class="cond">' + e.cond + '</span>';
    return '<article class="eq-card">' +
      '<div class="meta">' + meta + '</div>' +
      '<p class="names">' + D.namesOf(e.eq) + '</p>' +
      '<p class="eq">' + e.eq + '</p>' +
      '<p class="phen">' + e.phen + '</p>' +
      '</article>';
  }

  function paint() {
    // 分类高亮
    Array.prototype.forEach.call(chipsEl.children, function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.cat === state.cat));
    });

    var raw = input.value.trim();
    var terms = raw ? raw.split(/\s+/).map(D.norm).filter(Boolean) : [];

    var items = D.DATA.filter(function (e) {
      if (state.cat !== '全部' && e.cat !== state.cat) return false;
      return !terms.length || D.match(e, terms);
    });

    items.sort(function (a, b) {
      return D.CATS.indexOf(a.cat) - D.CATS.indexOf(b.cat) || a.id - b.id;
    });

    if (raw || state.cat !== '全部') {
      metaEl.textContent = '共 ' + D.DATA.length + ' 条 · 当前 ' + items.length + ' 条';
    } else {
      metaEl.textContent = '共 ' + D.DATA.length + ' 条';
    }

    if (!items.length) {
      var sub = '换个说法试试：铁、Fe、盐酸、CO₂、沉淀。';
      if (raw && state.cat !== '全部') {
        sub = '当前限定在「' + state.cat + '」，点「全部」再搜试试。';
      }
      listEl.innerHTML = '<div class="empty"><p>没找到。</p><p class="sub">' + sub + '</p></div>';
    } else {
      listEl.innerHTML = items.map(cardHTML).join('');
    }

    clearBtn.hidden = !input.value;
  }

  input.addEventListener('input', paint);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { input.value = ''; paint(); }
  });
  clearBtn.addEventListener('click', function () {
    input.value = '';
    input.focus();
    paint();
  });

  buildChips();
  paint();
})();
