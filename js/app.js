/* 单页入口：溶液 / 离子 + 可伸缩方程式侧栏 */
(function () {
  'use strict';

  var D = window.EquationData;
  if (!D) return;

  var frames = {};
  var buttons = {};
  var active = 'solution';

  Array.prototype.forEach.call(document.querySelectorAll('.frame'), function (f) {
    frames[f.dataset.mode] = f;
  });
  Array.prototype.forEach.call(document.querySelectorAll('.mode'), function (b) {
    buttons[b.dataset.mode] = b;
    b.addEventListener('click', function () { activate(b.dataset.mode); });
  });

  function iframeOf(mode) {
    return frames[mode].querySelector('iframe');
  }

  function activate(mode) {
    if (!frames[mode]) return;
    active = mode;
    Object.keys(frames).forEach(function (k) {
      var on = k === mode;
      frames[k].hidden = !on;
      buttons[k].setAttribute('aria-pressed', String(on));
      if (on) {
        var ifr = iframeOf(k);
        if (!ifr.dataset.loaded) {
          ifr.src = ifr.dataset.src;
          ifr.dataset.loaded = '1';
        }
      }
    });
    if (location.hash !== '#' + mode) history.replaceState(null, '', '#' + mode);
    renderTray();
  }

  /* ---------- 方程式侧栏 ---------- */
  var eqList = document.getElementById('eqList');
  var eqDetail = document.getElementById('eqDetail');
  var eqCount = document.getElementById('eqCount');
  var search = document.getElementById('eqSearch');
  var catBox = document.getElementById('eqCats');

  var cat = '全部';
  var query = '';

  ['全部'].concat(D.CATS).forEach(function (name) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'cat';
    b.textContent = name;
    b.setAttribute('aria-pressed', String(name === cat));
    b.addEventListener('click', function () {
      cat = name;
      Array.prototype.forEach.call(catBox.children, function (x) {
        x.setAttribute('aria-pressed', String(x.textContent === name));
      });
      renderList();
    });
    catBox.appendChild(b);
  });

  function showDetail(e) {
    eqDetail.innerHTML =
      '<code>' + e.eq + '</code>' +
      '<div>' + D.namesOf(e.eq) + '</div>' +
      '<div><b>' + (e.cond || '常温') + '</b> · ' + e.phen + '</div>';
  }

  function renderList() {
    var q = query.toLowerCase();
    var list = D.DATA.filter(function (e) {
      if (cat !== '全部' && e.cat !== cat) return false;
      if (!q) return true;
      return (e.eq + e.phen + e.cond + D.namesOf(e.eq)).toLowerCase().indexOf(q) >= 0;
    });

    eqCount.textContent = list.length + ' 条';
    eqList.innerHTML = '';

    if (!list.length) {
      eqList.innerHTML = '<li class="eq-item"><small>没有匹配的方程式</small></li>';
      return;
    }

    list.slice(0, 120).forEach(function (e) {
      var li = document.createElement('li');
      li.className = 'eq-item';
      li.innerHTML = '<code>' + e.eq + '</code><small>' + (e.cond || '常温') + ' · ' + e.type + '</small>';
      li.addEventListener('click', function () {
        Array.prototype.forEach.call(eqList.children, function (x) { x.removeAttribute('aria-selected'); });
        li.setAttribute('aria-selected', 'true');
        showDetail(e);
      });
      eqList.appendChild(li);
    });

    showDetail(list[0]);
  }

  search.addEventListener('input', function (e) {
    query = e.target.value.trim();
    renderList();
  });

  renderList();

  /* ---------- 底部物质栏 ---------- */
  var TRAY = {
    '常用': ['Fe', 'Cu', 'HCl', 'H2SO4', 'NaOH', 'CuSO4', 'AgNO3', 'Na2CO3', 'CaCO3',
      'CO2', 'O2', 'H2O', 'H2O2', 'Na', 'Mg', 'Zn', 'CaO', 'CuO', 'Fe2O3',
      'NaCl', 'BaCl2', 'CH3COOH', 'C2H5OH', 'KMnO4'],
    '金属': ['Ag', 'Al', 'Ca', 'Cr', 'Cu', 'Fe', 'K', 'Mg', 'Na', 'Zn'],
    '非金属': ['C', 'S', 'P', 'Si', 'H2', 'O2', 'N2', 'Cl2', 'Br2', 'I2', 'NH3', 'SiF4'],
    '氧化物': ['Al2O3', 'CaO', 'CO', 'CO2', 'CuO', 'Fe2O3', 'Fe3O4', 'MgO', 'MnO2',
      'Na2O', 'Na2O2', 'NO', 'NO2', 'P2O5', 'SiO2', 'SO2', 'SO3'],
    '酸': ['H2SO4', 'H2SO4|conc', 'HCl', 'HNO3', 'HNO3|conc', 'H2CO3', 'H2SO3',
      'H2S', 'HClO', 'HF', 'H2SiO3', 'CH3COOH'],
    '碱': ['NaOH', 'KOH', 'Ca(OH)2', 'Ba(OH)2', 'Mg(OH)2', 'Cu(OH)2', 'Fe(OH)2', 'Fe(OH)3'],
    '有机物': ['CH4', 'C2H4', 'C2H2', 'C2H5OH', 'CH3CHO', 'CH3COOC2H5', 'CH3COONa', 'CH2BrCH2Br']
  };
  var listed = {};
  Object.keys(TRAY).forEach(function (k) {
    if (k === '常用') return;
    TRAY[k].forEach(function (f) { listed[f] = 1; });
  });
  TRAY['盐'] = Object.keys(D.NAMES).filter(function (f) { return !listed[f]; });

  var I = window.IonLab;
  var ION_TRAY = {
    '阳离子': I ? I.CATIONS : [],
    '阴离子': I ? I.ANIONS : []
  };

  var trayCats = document.getElementById('trayCats');
  var trayChips = document.getElementById('trayChips');
  var trayCatSol = '常用';
  var trayCatIon = '阳离子';

  function NAME(f) {
    var base = f.replace('|conc', '');
    return (f.indexOf('|conc') > 0 ? '浓' : '') + (D.NAMES[base] || base);
  }

  function pretty(f) {
    var base = f.replace('|conc', '');
    var s = base.replace(/([A-Za-z)])(\d+)/g, function (m, a, d) {
      return a + d.split('').map(function (c) { return '₀₁₂₃₄₅₆₇₈₉'[+c]; }).join('');
    });
    return (f.indexOf('|conc') > 0 ? '浓' : '') + s;
  }

  function trayChip(f) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.title = '投入 ' + NAME(f);
    b.innerHTML = '<span class="f">' + pretty(f) + '</span><span class="n">' + NAME(f) + '</span>';
    b.addEventListener('click', function () { postAdd(f); });
    return b;
  }

  function ionChip(ion) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.title = '投入 ' + ion.name;
    b.innerHTML = '<span class="f">' + ion.label + '</span><span class="n">' + ion.name + '</span>';
    b.addEventListener('click', function () { postIon(ion.id); });
    return b;
  }

  function renderTray() {
    var isIon = active === 'ion';
    var cats = isIon
      ? ['阳离子', '阴离子']
      : ['常用', '金属', '非金属', '氧化物', '酸', '碱', '盐', '有机物'];
    var cat = isIon ? trayCatIon : trayCatSol;

    trayCats.innerHTML = '';
    cats.forEach(function (name) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tray-cat';
      b.textContent = name;
      b.setAttribute('aria-pressed', String(name === cat));
      b.addEventListener('click', function () {
        if (isIon) trayCatIon = name; else trayCatSol = name;
        renderTray();
      });
      trayCats.appendChild(b);
    });

    trayChips.innerHTML = '';

    if (isIon) {
      (ION_TRAY[cat] || []).forEach(function (ion) {
        trayChips.appendChild(ionChip(ion));
      });
      return;
    }

    var list = (TRAY[cat] || []).slice().sort(function (a, b) {
      return NAME(a).localeCompare(NAME(b), 'zh-Hans-CN');
    });
    list.forEach(function (f) { trayChips.appendChild(trayChip(f)); });
  }

  renderTray();

  var addQueue = [];
  var solutionIframe = iframeOf('solution');

  solutionIframe.addEventListener('load', function () {
    var q = addQueue.splice(0);
    q.forEach(function (f) {
      try { solutionIframe.contentWindow.postMessage({ type: 'lab:add', f: f }, '*'); } catch (e) {}
    });
  });

  function postAdd(f) {
    activate('solution');
    if (!solutionIframe.dataset.loaded) {
      solutionIframe.src = solutionIframe.dataset.src;
      solutionIframe.dataset.loaded = '1';
      addQueue.push(f);
      return;
    }
    try { solutionIframe.contentWindow.postMessage({ type: 'lab:add', f: f }, '*'); } catch (e) {}
  }

  var ionQueue = [];
  var ionIframe = iframeOf('ion');

  ionIframe.addEventListener('load', function () {
    var q = ionQueue.splice(0);
    q.forEach(function (id) {
      try { ionIframe.contentWindow.postMessage({ type: 'beaker:add', id: id }, '*'); } catch (e) {}
    });
  });

  function postIon(id) {
    activate('ion');
    if (!ionIframe.dataset.loaded) {
      ionIframe.src = ionIframe.dataset.src;
      ionIframe.dataset.loaded = '1';
      ionQueue.push(id);
      return;
    }
    try { ionIframe.contentWindow.postMessage({ type: 'beaker:add', id: id }, '*'); } catch (e) {}
  }

  var logList = document.getElementById('logList');
  var logClear = document.getElementById('logClear');

  function clearLog() {
    logList.innerHTML = '<li class="log-item empty">还没发生反应</li>';
  }
  logClear.addEventListener('click', clearLog);

  function prependLog(d) {
    var empty = logList.querySelector('.empty');
    if (empty) empty.remove();
    var li = document.createElement('li');
    li.className = 'log-item';
    li.innerHTML = '<code>' + d.eq + '</code><small>' + (d.cond || '常温') + ' · ' + (d.phen || '') + '</small>';
    logList.insertBefore(li, logList.firstChild);
    while (logList.children.length > 12) logList.removeChild(logList.lastChild);
  }

  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.type === 'lab:ack') window.__lastAck = d.f;
    if (d.type === 'beaker:ack') window.__lastIonAck = d.id;
    if (d.type === 'lab:log') prependLog(d);
    if (d.type === 'lab:reset') clearLog();
  });

  /* ---------- 手机覆盖式面板 ---------- */
  var openLog = document.getElementById('openLog');
  var openEq = document.getElementById('openEq');
  var logSide = document.getElementById('logSide');
  var eqSide = document.getElementById('side');

  function closePanels() {
    logSide.classList.remove('open');
    eqSide.classList.remove('open');
  }
  if (openLog) openLog.addEventListener('click', function () {
    logSide.classList.add('open');
    eqSide.classList.remove('open');
  });
  if (openEq) openEq.addEventListener('click', function () {
    eqSide.classList.add('open');
    logSide.classList.remove('open');
  });
  if (document.getElementById('logClose')) {
    document.getElementById('logClose').addEventListener('click', closePanels);
  }
  if (document.getElementById('eqClose')) {
    document.getElementById('eqClose').addEventListener('click', closePanels);
  }

  /* ---------- 左右栏展开 / 收起 ---------- */
  var shell = document.getElementById('shell');
  var rightToggle = document.getElementById('sideToggle');
  var leftToggle = document.getElementById('leftToggle');
  var rightCollapsed = false;
  var leftCollapsed = false;

  try { rightCollapsed = localStorage.getItem('ionlab.rightCollapsed') === '1'; } catch (e) {}
  try { leftCollapsed = localStorage.getItem('ionlab.leftCollapsed') === '1'; } catch (e) {}

  function applyCollapsed() {
    shell.classList.toggle('right-collapsed', rightCollapsed);
    shell.classList.toggle('left-collapsed', leftCollapsed);

    rightToggle.setAttribute('aria-expanded', String(!rightCollapsed));
    rightToggle.title = rightCollapsed ? '展开方程式栏' : '收起方程式栏';

    leftToggle.setAttribute('aria-expanded', String(!leftCollapsed));
    leftToggle.title = leftCollapsed ? '展开反应记录' : '收起反应记录';
  }

  applyCollapsed();

  rightToggle.addEventListener('click', function () {
    rightCollapsed = !rightCollapsed;
    applyCollapsed();
    try { localStorage.setItem('ionlab.rightCollapsed', rightCollapsed ? '1' : '0'); } catch (e) {}
  });

  leftToggle.addEventListener('click', function () {
    leftCollapsed = !leftCollapsed;
    applyCollapsed();
    try { localStorage.setItem('ionlab.leftCollapsed', leftCollapsed ? '1' : '0'); } catch (e) {}
  });

  /* ---------- 竖屏遮罩：手机必须横屏 ---------- */
  var gate = document.getElementById('rotateGate');
  var gateBtn = document.getElementById('gateBtn');
  var gateHint = document.getElementById('gateHint');

  function isTouch() {
    return ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  }
  function isPortrait() {
    return window.matchMedia('(orientation: portrait)').matches;
  }
  function updateGate() {
    if (!gate) return;
    gate.hidden = !(isTouch() && isPortrait());
  }

  updateGate();
  window.addEventListener('resize', updateGate);
  window.addEventListener('orientationchange', updateGate);

  function goLandscape() {
    var el = document.documentElement;
    var p = el.requestFullscreen ? el.requestFullscreen() : Promise.resolve();
    Promise.resolve(p).then(function () {
      if (screen.orientation && screen.orientation.lock) {
        return screen.orientation.lock('landscape');
      }
    }).catch(function () {
      if (gateHint) gateHint.textContent = '这个浏览器不支持自动横屏，请手动把手机横过来。';
    });
  }

  if (gateBtn) gateBtn.addEventListener('click', goLandscape);

  if (isTouch() && isPortrait()) {
    document.addEventListener('pointerdown', function once() {
      document.removeEventListener('pointerdown', once);
      goLandscape();
    }, { once: true });
  }

  /* ---------- 启动 ---------- */
  var start = (location.hash || '').replace('#', '');
  activate(frames[start] ? start : 'solution');
})();
