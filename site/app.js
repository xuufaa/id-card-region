/* 身份证前六位地区码查询 —— 纯前端，无网络请求 */
(function () {
  'use strict';

  var DATA = window.REGION_DATA || [];

  /* ── 扁平索引：code -> 完整路径 ── */
  var byCode = Object.create(null);
  var all = [];                 // [{code, name, path, lv, prov}]
  DATA.forEach(function (p) {
    p.items.forEach(function (it) {
      var code = it[0], name = it[1];
      byCode[code] = name;
      var lv = code.slice(4) === '00' ? (code.slice(2) === '0000' ? 1 : 2) : 3;
      all.push({ code: code, name: name, path: name, lv: lv, prov: p.code, leaf: leafOf(name) });
    });
  });

  /* 取路径最后一段作为「叶子名」 */
  function leafOf(path) { var i = path.lastIndexOf('-'); return i < 0 ? path : path.slice(i + 1); }

  /* 去掉省级前缀，得到相对路径 */
  function relPath(path, provCode) {
    var pn = byCode[provCode];
    if (pn && path.indexOf(pn + '-') === 0) return path.slice(pn.length + 1);
    return path;
  }

  /* ── DOM ── */
  var $q = document.getElementById('q');
  var $clr = document.getElementById('clr');
  var $plist = document.getElementById('plist');
  var $phead = document.getElementById('phead');
  var $content = document.getElementById('content');
  var $resbar = document.getElementById('resbar');

  var state = { mode: 'browse', prov: DATA.length ? DATA[0].code : null, q: '' };

  /* ── 渲染省份侧栏 ── */
  function renderProvList() {
    var h = '';
    DATA.forEach(function (p) {
      var n = p.items.length;
      h += '<button class="pbtn' + (state.prov === p.code && state.mode === 'browse' ? ' on' : '') +
           '" data-code="' + p.code + '">' +
           '<span>' + esc(p.name) + '</span><span class="n">' + n + '</span></button>';
    });
    $plist.innerHTML = h;
  }

  /* ── 渲染浏览模式 ── */
  function renderBrowse() {
    var p = DATA.filter(function (x) { return x.code === state.prov; })[0];
    if (!p) return;
    $phead.innerHTML =
      '<h2>' + esc(p.name) + '</h2>' +
      '<span class="pre">' + p.code.slice(0, 2) + '</span>' +
      '<span class="cnt">' + p.items.length + ' 条</span>';
    $resbar.style.display = 'none';

    var rows = '';
    p.items.forEach(function (it) {
      var code = it[0], name = it[1];
      var lv = code.slice(4) === '00' ? (code.slice(2) === '0000' ? 1 : 2) : 3;
      var lvTxt = lv === 1 ? '省' : lv === 2 ? '市' : '区县';
      var rel = relPath(name, p.code);
      rows += '<tr>' +
        '<td class="code">' + code + '</td>' +
        '<td class="area"><span class="lv lv' + lv + '">' + lvTxt + '</span>' +
        (rel === p.name ? '<span class="dim">' + esc(p.name) + '</span>' : esc(rel)) +
        '</td></tr>';
    });
    $content.innerHTML = table(rows);
  }

  /* ── 渲染搜索结果 ── */
  function renderSearch() {
    var q = state.q.trim();
    if (!q) { renderBrowse(); return; }

    var ql = q.toLowerCase();
    var hits = all.filter(function (r) {
      return r.code.indexOf(ql) === 0 || r.code.indexOf(ql) > -1 ||
             r.path.toLowerCase().indexOf(ql) > -1;
    });

    /* 排序：代码前缀匹配 > 叶子名完全等于 > 叶子名以之开头 > 路径包含 */
    hits.sort(function (a, b) {
      var sa = score(a, ql), sb = score(b, ql);
      if (sa !== sb) return sb - sa;
      return a.code < b.code ? -1 : 1;
    });

    $phead.innerHTML = '<h2>搜索结果</h2>';
    if (!hits.length) {
      $resbar.style.display = 'none';
      $content.innerHTML =
        '<div class="empty"><div class="big">🔍</div>' +
        '<p>没有找到「' + esc(q) + '」相关的地区或代码</p>' +
        '<p style="margin-top:6px;font-size:12.5px">试试输入区县名（如「朝阳」）、城市名（如「杭州」）或 6 位代码</p></div>';
      return;
    }

    $resbar.style.display = 'flex';
    $resbar.innerHTML = '共 <b>' + hits.length + '</b> 条结果' +
      (hits.length > 300 ? '，仅显示前 300 条，请细化关键词' : '');

    var shown = hits.slice(0, 300);
    var rows = '';
    shown.forEach(function (r) {
      var lvTxt = r.lv === 1 ? '省' : r.lv === 2 ? '市' : '区县';
      rows += '<tr>' +
        '<td class="code">' + hl(r.code, ql) + '</td>' +
        '<td class="area"><span class="lv lv' + r.lv + '">' + lvTxt + '</span>' +
        hl(esc(r.path), ql) + '</td></tr>';
    });
    $content.innerHTML = table(rows);
  }

  function score(r, ql) {
    var leaf = r.leaf.toLowerCase();
    if (r.code === ql) return 100;
    if (r.code.indexOf(ql) === 0) return 90;
    if (leaf === ql) return 85;
    if (leaf.indexOf(ql) === 0) return 70;
    if (leaf.indexOf(ql) > -1) return 50;
    if (r.code.indexOf(ql) > -1) return 40;
    return 10;
  }

  function table(rows) {
    return '<div class="tbl-wrap"><table><thead><tr>' +
      '<th>代码</th><th>地区</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  /* 高亮（输入已转义的内容，避免二次转义问题：只对纯文本片段调用） */
  function hl(s, ql) {
    if (!ql) return s;
    var lower = s.toLowerCase();
    var out = '', i = 0, idx;
    while ((idx = lower.indexOf(ql, i)) > -1) {
      out += s.slice(i, idx) + '<mark>' + s.slice(idx, idx + ql.length) + '</mark>';
      i = idx + ql.length;
    }
    return out + s.slice(i);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── 渲染调度 ── */
  function render() {
    renderProvList();
    if (state.mode === 'search') renderSearch(); else renderBrowse();
  }

  /* ── 事件 ── */
  $plist.addEventListener('click', function (e) {
    var b = e.target.closest('.pbtn');
    if (!b) return;
    state.prov = b.getAttribute('data-code');
    state.mode = 'browse';
    state.q = '';
    $q.value = '';
    $clr.classList.remove('on');
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  var timer = null;
  $q.addEventListener('input', function () {
    clearTimeout(timer);
    var v = $q.value;
    $clr.classList.toggle('on', v.length > 0);
    timer = setTimeout(function () {
      state.q = v;
      state.mode = v.trim() ? 'search' : 'browse';
      render();
    }, 110);
  });

  $clr.addEventListener('click', function () {
    $q.value = '';
    $clr.classList.remove('on');
    state.q = '';
    state.mode = 'browse';
    render();
    $q.focus();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== $q) {
      e.preventDefault(); $q.focus(); $q.select();
    } else if (e.key === 'Escape') {
      if ($q.value) { $clr.click(); } else { $q.blur(); }
    }
  });

  render();
})();
