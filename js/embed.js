/* 单页嵌入模式：?embed=1 时隐藏页头/页脚，收紧留白 */
(function () {
  'use strict';
  if (!/[?&]embed=1(?:&|$)/.test(location.search)) return;

  document.documentElement.classList.add('embed');
  var st = document.createElement('style');
  st.textContent = [
    'header,.back,footer{display:none!important}',
    '.wrap{padding:8px!important;max-width:none!important}',
    '.lab{margin-top:0!important}',
    '.stage-card{position:static!important;top:auto!important}',
    'body{min-height:0!important}',
    '@media (min-width:700px){.lab{grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr)!important;align-items:start!important}}',
    '@media (max-height:520px){#lab2,#dish{height:68vh!important}.wrap{padding:4px!important}.status{font-size:11.5px!important}}'
  ].join('');
  if (document.getElementById('lab2')) {
    st.textContent += [
      '.search,.cats,.shelf,.side .log-card,.side .hint{display:none!important}',
      '.wrap{padding:0!important;max-width:none!important;height:100%!important}',
      'html,body{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;overflow:hidden!important}',
      '.lab{grid-template-columns:1fr!important;margin:0!important}',
      '.stage-card{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;border-radius:0!important;height:100vh!important;display:block!important}',
      '.stage-card .status{display:none!important}',
      '.stage-card #lab2{width:100%!important;height:100%!important;display:block!important;flex:none!important;border-radius:0!important}',
      '.side{position:fixed;top:8px;right:8px;left:auto;bottom:auto;width:auto;height:auto;min-height:0;background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;z-index:60;display:block!important;overflow:visible!important}',
      '.side .toolbar{background:rgba(255,253,246,.95);border:1px solid #e2dbc9;border-radius:999px;padding:4px 6px;box-shadow:0 2px 8px rgba(0,0,0,.10);flex-wrap:wrap;max-width:calc(100vw - 20px);justify-content:flex-end}',
      '@media (max-width:560px){.side .toolbar{flex-wrap:nowrap!important;overflow-x:auto!important;justify-content:flex-start!important;border-radius:12px}}',
      '@media (pointer:coarse){.side .toolbar .ghost,.side .toolbar .heat-toggle{min-height:38px;padding:8px 12px}}'
    ].join('');
  }

  if (document.getElementById('beaker')) {
    st.textContent += [
      '.palettes,.side .log-card,.side .hint{display:none!important}',
      '.wrap{padding:0!important;max-width:none!important;height:100%!important}',
      'html,body{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;overflow:hidden!important}',
      '.lab{grid-template-columns:1fr!important;margin:0!important}',
      '.stage-card{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;border-radius:0!important;height:100vh!important;display:block!important}',
      '.stage-card .status{display:none!important}',
      '.stage-card #beaker{width:100%!important;height:100%!important;display:block!important;flex:none!important;border-radius:0!important}',
      '.side{position:fixed;top:8px;right:8px;left:auto;bottom:auto;width:auto;height:auto;min-height:0;background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;z-index:60;display:block!important;overflow:visible!important}',
      '.side .toolbar{background:rgba(255,253,246,.95);border:1px solid #e2dbc9;border-radius:999px;padding:4px 6px;box-shadow:0 2px 8px rgba(0,0,0,.10);flex-wrap:wrap;max-width:calc(100vw - 20px);justify-content:flex-end}',
      '@media (max-width:560px){.side .toolbar{flex-wrap:nowrap!important;overflow-x:auto!important;justify-content:flex-start!important;border-radius:12px}}',
      '@media (pointer:coarse){.side .toolbar .ghost,.side .toolbar .heat-toggle{min-height:38px;padding:8px 12px}}'
    ].join('');
  }
  document.head.appendChild(st);
})();
