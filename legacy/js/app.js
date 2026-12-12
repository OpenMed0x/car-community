/* =========================================================
   汽车之家 · 交互与渲染
   ========================================================= */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var page = document.body.dataset.page || 'home';

  /* ---------------- 基础工具 ---------------- */
  function shade(hex, p) {
    var n = parseInt(hex.slice(1), 16);
    var r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (p >= 0) { r += (255 - r) * p; g += (255 - g) * p; b += (255 - b) * p; }
    else { r *= (1 + p); g *= (1 + p); b *= (1 + p); }
    return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function priceText(v) {
    var s = (Math.round(v * 100) / 100).toFixed(2);
    return s.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
  }
  function money(v) { return priceText(v) + '万'; }
  function stars(score) {
    var full = Math.round(score);
    return '★★★★★'.slice(0, full) + '☆☆☆☆☆'.slice(0, 5 - full);
  }
  function hash(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) { h = (h * 31 + str.charCodeAt(i)) % 9973; }
    return h;
  }
  function toast(msg) {
    var el = $('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#5ee08b" stroke-width="2.5" stroke-linecap="round"><path d="M20 6L9 17l-5-5"/></svg>' + esc(msg);
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  /* ---------------- 车辆插画 ---------------- */
  var CAR_PATHS = {
    sedan: {
      body: 'M46 126C46 118 52 114 62 112L96 107C118 82 148 70 186 70C226 70 252 82 274 106L322 112C340 115 352 120 352 130V136C352 141 348 144 342 144H56C50 144 46 141 46 136Z',
      win: 'M106 103C124 84 150 77 186 77C218 77 242 86 260 104Z',
      wheels: [[116, 144, 21], [298, 144, 21]]
    },
    suv: {
      body: 'M42 124C42 114 50 108 62 106L88 102C104 76 128 64 168 62H250C286 64 306 78 320 100L344 104C356 107 362 113 362 122V130C362 136 357 139 350 139H54C47 139 42 136 42 130Z',
      win: 'M98 99C110 80 132 71 168 70H248C278 72 294 84 306 99Z',
      wheels: [[112, 139, 22], [300, 139, 22]]
    },
    mpv: {
      body: 'M40 126C40 112 48 104 62 102L84 98C96 70 114 58 146 56H262C300 56 322 72 332 98L348 102C358 105 364 112 364 122V130C364 136 359 139 352 139H50C44 139 40 136 40 130Z',
      win: 'M94 95C104 76 120 66 148 65H262C292 66 308 78 318 95Z',
      wheels: [[108, 139, 21], [300, 139, 21]]
    },
    coupe: {
      body: 'M40 130C40 121 48 116 60 114L96 109C122 91 154 83 192 83C232 83 262 95 284 111L330 114C346 116 354 121 354 129V134C354 139 349 142 342 142H52C46 142 40 139 40 134Z',
      win: 'M108 105C130 92 158 87 192 87C222 87 248 97 266 109Z',
      wheels: [[114, 142, 20], [294, 142, 20]]
    }
  };
  var uid = 0;
  function carSVG(body, opts) {
    opts = opts || {};
    var p = CAR_PATHS[body] || CAR_PATHS.sedan;
    var id = 'cg' + (++uid);
    var w = p.wheels;
    var svg = '<svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ffffff" stop-opacity="' + (opts.ghost ? 0.96 : 1) + '"/>' +
      '<stop offset="1" stop-color="#dbe1ea" stop-opacity="' + (opts.ghost ? 0.82 : 1) + '"/>' +
      '</linearGradient></defs>' +
      '<ellipse cx="202" cy="152" rx="152" ry="9" fill="#0b1220" opacity="0.22"/>' +
      '<path d="' + p.body + '" fill="url(#' + id + ')"/>' +
      '<path d="' + p.win + '" fill="#243044" opacity="0.42"/>' +
      '<path d="' + p.body + '" fill="none" stroke="#ffffff" stroke-opacity="0.5" stroke-width="1.2"/>';
    w.forEach(function (t, i) {
      svg += '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="' + t[2] + '" fill="#1b1f27"/>' +
        '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="' + Math.round(t[2] * 0.44) + '" fill="#aab3c1"/>' +
        (i === 0 ? '<path d="M' + (t[0] - 42) + ' ' + (t[1] - 22) + 'h16" stroke="#ffffff" stroke-opacity="0.55" stroke-width="3" stroke-linecap="round"/>' : '');
    });
    svg += '<circle cx="' + (body === 'coupe' ? 344 : 336) + '" cy="' + (body === 'mpv' ? 116 : 118) + '" r="4" fill="#fff8d6" opacity="0.9"/>';
    svg += '</svg>';
    return svg;
  }
  function modelArt(m) { return carSVG(m.body, { ghost: true }); }
  function mediaStyle(color, deg) {
    var glow = shade(color, -0.42);
    var mid = shade(color, -0.72);
    var deep = shade(color, -0.86);
    return 'background:radial-gradient(circle at 50% 116%,' + glow + ' 0%,transparent 58%),' +
      'linear-gradient(' + (deg || 150) + 'deg,' + mid + ' 0%,' + deep + ' 62%,#0a0c0f 100%)';
  }

  /* ---------------- 收藏 / 对比 ---------------- */
  var store = {
    get: function (k, def) {
      try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; }
    },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var favs = store.get('ah_favs', []);
  var cmp = store.get('ah_cmp', []);

  function isFav(id) { return favs.indexOf(id) !== -1; }
  function toggleFav(id) {
    var i = favs.indexOf(id);
    if (i === -1) { favs.push(id); toast('已加入我的关注'); } else { favs.splice(i, 1); toast('已取消关注'); }
    store.set('ah_favs', favs);
    $$('.fav[data-id="' + id + '"]').forEach(function (b) {
      b.classList.toggle('on', isFav(id));
      b.setAttribute('title', isFav(id) ? '取消关注' : '关注');
    });
  }

  function renderCompareBar() {
    var bar = $('#compareBar');
    if (!bar) return;
    var slots = $('#cmpSlots');
    var html = '';
    for (var i = 0; i < 3; i++) {
      var m = AH.getModel(cmp[i]);
      if (m) {
        html += '<div class="slot filled"><b>' + esc(m.name) + '</b><button data-rm="' + m.id + '" aria-label="移除">×</button></div>';
      } else {
        html += '<div class="slot">添加车型 ' + (i + 1) + '</div>';
      }
    }
    slots.innerHTML = html;
    var ready = cmp.length >= 2;
    var btn = $('#cmpGo');
    btn.disabled = !ready;
    btn.style.opacity = ready ? '1' : '.45';
    btn.style.cursor = ready ? 'pointer' : 'not-allowed';
    bar.classList.toggle('show', cmp.length > 0);
  }
  function toggleCompare(id) {
    var i = cmp.indexOf(id);
    if (i !== -1) { cmp.splice(i, 1); }
    else {
      if (cmp.length >= 3) { toast('最多同时对比 3 款车型'); return; }
      cmp.push(id); toast('已加入对比');
    }
    store.set('ah_cmp', cmp);
    renderCompareBar();
    $$('[data-cmp]').forEach(function (b) {
      b.classList.toggle('on', cmp.indexOf(b.dataset.cmp) !== -1);
      b.textContent = cmp.indexOf(b.dataset.cmp) !== -1 ? '已加对比' : '加入对比';
    });
  }
  function openCompare() {
    if (cmp.length < 2) return;
    var rows = [
      ['指导价', function (m) { return money(m.priceMin) + ' - ' + money(m.priceMax); }],
      ['级别', function (m) { return m.level; }],
      ['能源类型', function (m) { return m.energy; }],
      ['用户评分', function (m) { return m.score.toFixed(1) + ' 分'; }],
      ['月销量', function (m) { return m.sales.toLocaleString() + ' 辆'; }],
      ['车身尺寸', function (m) { var s = specsFor(m); return s.size; }],
      ['轴距', function (m) { return specsFor(m).wheelbase + ' mm'; }],
      ['座位数', function (m) { return specsFor(m).seats + ' 座'; }],
      ['零百加速', function (m) { return specsFor(m).accel + ' s'; }],
      ['综合能耗', function (m) { return specsFor(m).consume; }]
    ];
    var head = '<tr><th>对比项</th>' + cmp.map(function (id) {
      var m = AH.getModel(id);
      return '<th class="cmp-head">' + esc(m.name) + '<i>' + esc(AH.getBrand(m.brand).name) + '</i></th>';
    }).join('') + '</tr>';
    var body = rows.map(function (r) {
      return '<tr><td>' + r[0] + '</td>' + cmp.map(function (id) { return '<td>' + r[1](AH.getModel(id)) + '</td>'; }).join('') + '</tr>';
    }).join('');
    $('#cmpTable').innerHTML = '<thead>' + head + '</thead><tbody>' + body + '</tbody>';
    $('#cmpMask').classList.add('show');
  }

  /* ---------------- 参数生成 ---------------- */
  function specsFor(m) {
    var h = hash(m.id);
    var base = { '轿车': [4880, 1860, 1470, 2870, 5], 'SUV': [4780, 1900, 1710, 2830, 5], 'MPV': [5150, 1970, 1830, 3050, 7], '跑车': [4520, 1850, 1300, 2450, 4] }[m.level] || [4700, 1880, 1550, 2800, 5];
    var len = base[0] + (h % 90) - 40, wid = base[1] + (h % 40) - 20, hei = base[2] + (h % 50) - 20;
    var wb = base[3] + (h % 60) - 30, seats = base[4];
    var ev = (m.energy === '纯电' || m.energy === '插混' || m.energy === '增程' || m.energy === '混动');
    var accel = (m.level === '跑车' ? 3.2 : m.energy === '纯电' ? 4.9 : 7.8) + (h % 20) / 10;
    var consume = m.energy === '纯电' ? (11 + (h % 6)) + ' kWh/100km'
      : m.energy === '插混' || m.energy === '增程' ? (4.2 + (h % 18) / 10).toFixed(1) + ' L/100km（亏电）'
      : m.energy === '混动' ? (5.1 + (h % 12) / 10).toFixed(1) + ' L/100km'
      : (6.8 + (h % 30) / 10).toFixed(1) + ' L/100km';
    return {
      size: len + '×' + wid + '×' + hei + ' mm',
      wheelbase: wb, seats: seats, accel: accel.toFixed(1), consume: consume,
      weight: (1450 + (h % 520)) + ' kg',
      trunk: (380 + (h % 220)) + ' L',
      range: ev ? (450 + (h % 5) * 70) + ' km' : '—',
      charge: ev ? (m.energy === '纯电' ? '快充 30 分钟 30%-80%' : '支持直流快充') : '—',
      warranty: '整车 3 年或 10 万公里'
    };
  }

  /* ---------------- 组件：车型卡 ---------------- */
  function carCard(m, listView) {
    var b = AH.getBrand(m.brand);
    var fav = isFav(m.id) ? ' on' : '';
    return '<article class="car-card">' +
      '<div class="car-media-wrap">' +
      '<a class="car-media" href="car.html?id=' + m.id + '" style="' + mediaStyle(m.color, 150) + '">' +
      '<span class="glow"></span>' +
      (m.hot >= 96 ? '<span class="tag-hot">热门</span>' : '') +
      '<span class="tag-energy">' + esc(m.energy) + '</span>' +
      modelArt(m) +
      '</a>' +
      '<button class="fav' + fav + '" data-id="' + m.id + '" title="' + (fav ? '取消关注' : '关注') + '" aria-label="关注">' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="' + (fav ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 000-7.8z"/></svg>' +
      '</button></div>' +
      '<div class="body">' +
      '<a href="car.html?id=' + m.id + '"><h3 class="car-title">' + esc(m.name) + '<em>' + esc(b.name) + '</em></h3></a>' +
      '<div class="car-tags">' + m.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="car-bot">' +
      '<div class="car-price">' + priceText(m.priceMin) + '<small>万起</small><span class="ori">顶配 ' + money(m.priceMax) + '</span></div>' +
      '<div class="car-score"><b>' + m.score.toFixed(1) + '<i>分</i></b>' + m.sales.toLocaleString() + ' 辆/月</div>' +
      '</div>' +
      '<div class="row-acts">' +
      '<button class="btn btn-ghost btn-sm" data-cmp="' + m.id + '">' + (cmp.indexOf(m.id) !== -1 ? '已加对比' : '加入对比') + '</button>' +
      '<a class="btn btn-primary btn-sm" href="car.html?id=' + m.id + '">查看报价</a>' +
      '</div>' +
      '</div>' +
      '</article>';
  }

  /* ---------------- 头部 / 页脚 ---------------- */
  var NAV = [
    { key: 'home', label: '首页', href: 'index.html' },
    { key: 'cars', label: '车型库', href: 'cars.html' },
    { key: 'classic', label: '古董车', href: 'classic.html' },
    { key: 'supercar', label: '超跑', href: 'supercar.html' },
    { key: 'used', label: '二手车', href: 'used.html' },
    { key: 'community', label: '技术社区', href: 'community.html' },
    { key: 'news', label: '资讯', href: 'news.html' },
    { key: 'tools', label: '购车工具', href: 'tools.html' }
  ];
  function renderHeader() {
    var host = $('#siteHeader');
    if (!host) return;
    host.innerHTML =
      '<div class="topbar"><div class="wrap">' +
      '<div class="topbar-left">' +
      '<span class="city"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>北京</span>' +
      '<a href="research.html" class="hide-s">技术档案</a><a href="news.html" class="hide-s">行业数据</a>' +
      '<a href="tools.html?tab=loan" class="hide-s">购车计算器</a>' +
      '</div>' +
      '<div class="topbar-right">' +
      '<span class="hot-tag">双 12 购车节</span>' +
      '<a href="javascript:;" data-login>登录 / 注册</a><a href="javascript:;" data-myfav>我的关注</a>' +
      '</div></div></div>' +
      '<header class="header"><div class="wrap header-main">' +
      '<a class="logo" href="index.html"><span class="logo-mark">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h18l-1.6-4.2A2 2 0 0017.5 7.5h-11A2 2 0 004.6 8.8L3 13z"/><path d="M3 13v4h2.5m13.5 0H6"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>' +
      '</span><span class="logo-text"><b>汽车之家</b><span>Autohome Club</span></span></a>' +
      '<nav class="nav">' + NAV.map(function (n) {
        var navKey = page === 'legend'
          ? (new URLSearchParams(location.search).get('type') === 'super' ? 'supercar' : 'classic')
          : (page === 'used-detail' ? 'used' : (page === 'topic' || page === 'research') ? 'community' : page);
        var on = (n.key === navKey) || (page === 'car' && n.key === 'cars') || (page === 'article' && n.key === 'news');
        return '<a href="' + n.href + '" class="' + (on ? 'active' : '') + '">' + n.label + '</a>';
      }).join('') + '</nav>' +
      '<form class="search" id="searchForm" role="search">' +
      '<input id="searchInput" type="search" placeholder="搜索车型、品牌，如：汉 DM-i" autocomplete="off" aria-label="搜索车型">' +
      '<button type="submit" aria-label="搜索"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg></button>' +
      '</form>' +
      '<div class="header-actions"><a class="btn btn-ghost" href="javascript:;" data-myfav>我的关注</a>' +
      '<a class="btn btn-primary" href="cars.html">免费找车</a></div>' +
      '</div></header>';

    $('#searchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var q = $('#searchInput').value.trim();
      location.href = 'cars.html' + (q ? '?q=' + encodeURIComponent(q) : '');
    });
    $$('[data-login]').forEach(function (a) {
      a.addEventListener('click', function () { toast('演示站点：账号体系暂未接入'); });
    });
    $$('[data-myfav]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (!favs.length) { toast('还没有关注的车型，去车型库逛逛吧'); return; }
        location.href = 'cars.html?fav=1';
      });
    });
  }

  function renderFooter() {
    var host = $('#siteFooter');
    if (!host) return;
    host.innerHTML =
      '<footer class="footer"><div class="wrap">' +
      '<div class="footer-cols">' +
      '<div><div class="brand-line"><span class="logo-mark" style="width:32px;height:32px;border-radius:9px">' +
      '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h18l-1.6-4.2A2 2 0 0017.5 7.5h-11A2 2 0 004.6 8.8L3 13z"/><path d="M3 13v4h2.5m13.5 0H6"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg></span><b>汽车之家</b></div>' +
      '<p class="desc">全球跑车与古董车技术社区：读技术档案、聊结构工艺、看藏品，也提供在售车型与认证二手车信息。本站为演示项目，数据均为示例内容。</p></div>' +
      '<div><h5>选车</h5><a href="cars.html">车型大全</a><a href="cars.html?level=SUV">SUV 专区</a><a href="cars.html?energy=纯电">新能源</a><a href="cars.html?sort=price-asc">10 万以下</a></div>' +
      '<div><h5>典藏 / 社区</h5><a href="classic.html">全球古董车</a><a href="supercar.html">超跑天梯榜</a><a href="community.html">技术社区</a><a href="used.html">二手车市场</a></div>' +
      '<div><h5>内容</h5><a href="news.html">最新资讯</a><a href="news.html?cat=导购">购车导购</a><a href="news.html?cat=技术">技术解析</a><a href="news.html?cat=用车">用车养车</a></div>' +
      '<div><h5>服务</h5><a href="javascript:;" data-login>在线询价</a><a href="javascript:;" data-login>预约试驾</a><a href="tools.html">购车工具箱</a><a href="tools.html?tab=value">二手车估值</a></div>' +
      '</div>' +
      '<div class="footer-bottom"><span>© 2026 汽车之家演示站 · 仅供学习与产品演示使用</span><span>京 ICP 备 00000000 号 · 数据示例</span></div>' +
      '</div></footer>';
    $$('[data-login]', host).forEach(function (a) {
      a.addEventListener('click', function () { toast('演示站点：该功能暂未接入'); });
    });
  }

  /* ---------------- 首页 ---------------- */
  function initHome() {
    var slides = [
      {
        tag: 'COLLECTOR SERIES · 全球典藏', title: '机械的黄金年代<br>永不落幕',
        desc: '从战前铝制车身到限量 hypercar，读懂汽车工业最璀璨的那一页。技术档案与修复记录，都在这里。',
        href: 'classic.html', cta: '进入典藏馆', art: 'coupe', cls: '', mark: '1938',
        meta: [['14', '典藏古董车'], ['1938', '最早年份'], ['$7000万', '拍卖参考价']]
      },
      {
        tag: 'HYPERCAR · 超跑天梯', title: '速度的形状<br>由工程师书写',
        desc: '限量 hypercar 的性能档案与零百加速天梯，把马力、重量与空气动力学拆开讲清楚。',
        href: 'supercar.html', cta: '查看超跑榜', art: 'coupe', cls: 's2', mark: 'V12',
        meta: [['1.8s', '最快零百'], ['1280', '最大功率 hp'], ['14', '在榜车型']]
      },
      {
        tag: 'TECH COMMUNITY · 发烧友聚集地', title: '把热爱变成<br>可以讨论的知识',
        desc: '发动机、底盘、材料与修复工艺。和全球跑车与古董车技术发烧友，把每一处细节聊透。',
        href: 'community.html', cta: '进入技术社区', art: 'coupe', cls: 's4', mark: 'TECH',
        meta: [['16', '技术话题'], ['10', '专题档案'], ['20+', '活跃研究者']]
      },
      {
        tag: 'CERTIFIED · 二手车精选', title: '好车不该<br>被里程定义',
        desc: '车况报告、较新车折扣与官方认证车源，让每一次接手都有据可依。',
        href: 'used.html', cta: '挑选二手车', art: 'suv', cls: 's3', mark: 'USED',
        meta: [['18', '在售车源'], ['13', '官方认证'], ['9.5', '最高车况分']]
      }
    ];
    var slider = $('#slider');
    slider.innerHTML = slides.map(function (s, i) {
      var meta = s.meta || [];
      return '<div class="slide ' + s.cls + (i === 0 ? ' active' : '') + '" data-i="' + i + '" data-mark="' + (s.mark || '') + '">' +
        '<span class="s-tag">' + s.tag + '</span>' +
        '<h1>' + s.title + '</h1><p>' + s.desc + '</p>' +
        '<div class="s-meta">' + meta.map(function (x) {
          return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>';
        }).join('') + '</div>' +
        '<div class="s-cta"><a class="btn btn-primary" href="' + s.href + '">' + s.cta + '</a>' +
        '<a class="btn btn-line" href="cars.html">在售车型库</a></div>' +
        '<div class="slide-art">' + carSVG(s.art || 'coupe', { ghost: true }) + '</div>' +
        '</div>';
    }).join('') +
      '<div class="slider-dots">' + slides.map(function (_, i) {
        return '<button data-dot="' + i + '" class="' + (i === 0 ? 'on' : '') + '" aria-label="第 ' + (i + 1) + ' 张"></button>';
      }).join('') + '</div>';

    var idx = 0, timer;
    function go(i) {
      idx = (i + slides.length) % slides.length;
      $$('.slide', slider).forEach(function (el, k) { el.classList.toggle('active', k === idx); });
      $$('.slider-dots button', slider).forEach(function (el, k) { el.classList.toggle('on', k === idx); });
    }
    function auto() { clearInterval(timer); timer = setInterval(function () { go(idx + 1); }, 5200); }
    $$('.slider-dots button', slider).forEach(function (b) {
      b.addEventListener('click', function () { go(+b.dataset.dot); auto(); });
    });
    slider.addEventListener('mouseenter', function () { clearInterval(timer); });
    slider.addEventListener('mouseleave', auto);
    auto();

    /* 快速找车 */
    var pick = { price: 0, level: '', energy: '' };
    var priceBands = AH.priceBands.slice(0, 5);
    $('#findPrice').innerHTML = priceBands.map(function (p, i) {
      return '<button class="chip' + (i === 0 ? ' on' : '') + '" data-p="' + i + '">' + p.label + '</button>';
    }).join('');
    if (priceBands[0]) pick.price = 0;
    $('#findLevel').innerHTML = ['不限', '轿车', 'SUV', 'MPV'].map(function (l, i) {
      return '<button class="chip' + (i === 0 ? ' on' : '') + '" data-l="' + (i === 0 ? '' : l) + '">' + l + '</button>';
    }).join('');
    $('#findEnergy').innerHTML = ['不限', '纯电', '插混', '增程', '燃油'].map(function (e, i) {
      return '<button class="chip' + (i === 0 ? ' on' : '') + '" data-e="' + (i === 0 ? '' : e) + '">' + e + '</button>';
    }).join('');
    $$('#findPrice .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#findPrice .chip').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); pick.price = +b.dataset.p;
      });
    });
    $$('#findLevel .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#findLevel .chip').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); pick.level = b.dataset.l;
      });
    });
    $$('#findEnergy .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#findEnergy .chip').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); pick.energy = b.dataset.e;
      });
    });
    $('#findGo').addEventListener('click', function () {
      var p = AH.priceBands[pick.price];
      var qs = [];
      if (p) qs.push('min=' + p.min + '&max=' + p.max + '&band=' + encodeURIComponent(p.label));
      if (pick.level) qs.push('level=' + encodeURIComponent(pick.level));
      if (pick.energy) qs.push('energy=' + encodeURIComponent(pick.energy));
      location.href = 'cars.html' + (qs.length ? '?' + qs.join('&') : '');
    });

    /* 销量榜 */
    var top = AH.models.slice().sort(function (a, b) { return b.sales - a.sales; }).slice(0, 5);
    $('#rankList').innerHTML = top.map(function (m, i) {
      return '<a class="rank-item" href="car.html?id=' + m.id + '"><span class="rank-no">' + (i + 1) + '</span>' +
        '<span class="rank-name">' + esc(m.name) + '<em>' + esc(AH.getBrand(m.brand).name) + '</em></span>' +
        '<span class="rank-price">' + priceText(m.priceMin) + '万</span></a>';
    }).join('');

    /* 品牌墙 */
    $('#brandWall').innerHTML = AH.brands.slice(0, 12).map(function (b) {
      return '<a class="brand-cell" href="cars.html?brand=' + b.id + '">' +
        '<span class="brand-badge" style="background:' + b.color + '">' + esc(b.initial) + '</span>' +
        '<span><b>' + esc(b.name) + '</b><span>' + b.country + ' · ' + AH.brandModels(b.id).length + ' 款在售</span></span>' +
        '<span class="arrow">→</span></a>';
    }).join('');

    /* 热门车型 tabs */
    var shown = 8;
    function renderHot(filter) {
      var list = AH.models.filter(function (m) {
        if (!filter) return true;
        if (filter === '新能源') return ['纯电', '插混', '增程'].indexOf(m.energy) !== -1;
        return m.level === filter;
      }).sort(function (a, b) { return b.hot - a.hot; }).slice(0, shown);
      $('#hotCars').innerHTML = list.map(function (m) { return carCard(m); }).join('');
      $('#hotCars').classList.remove('list-view');
    }
    renderHot('');
    $$('#hotTabs .tab').forEach(function (t) {
      t.addEventListener('click', function () {
        $$('#hotTabs .tab').forEach(function (x) { x.classList.remove('on'); });
        t.classList.add('on');
        renderHot(t.dataset.f);
      });
    });

    /* 新能源专区 */
    var evs = AH.models.filter(function (m) { return ['纯电', '插混', '增程'].indexOf(m.energy) !== -1; })
      .sort(function (a, b) { return b.sales - a.sales; }).slice(0, 6);
    $('#evList').innerHTML = evs.map(function (m, i) {
      return '<a class="ev-item" href="car.html?id=' + m.id + '"><span class="rank-no">' + (i + 1) + '</span>' +
        '<span class="nm">' + esc(m.name) + '<i>' + esc(m.energy) + ' · ' + m.level + '</i></span>' +
        '<span class="pr">' + priceText(m.priceMin) + '万</span></a>';
    }).join('');

    /* 资讯 */
    var n0 = AH.news[0];
    $('#newsHero').outerHTML = '<a class="news-hero" href="article.html?id=' + n0.id + '" style="background:' + n0.cover + '">' +
      '<span class="cat">' + n0.cat + '</span><h3>' + esc(n0.title) + '</h3><p>' + esc(n0.summary) + '</p>' +
      '<div class="meta">' + n0.date + ' · ' + esc(n0.author) + ' · ' + (n0.read / 10000).toFixed(1) + ' 万阅读</div></a>';
    $('#newsList').innerHTML = AH.news.slice(1, 5).map(function (n) {
      return '<a class="news-row" href="article.html?id=' + n.id + '"><div class="txt"><h4>' + esc(n.title) + '</h4>' +
        '<div class="meta"><span>' + n.cat + '</span><span>' + n.date + '</span><span>' + (n.read / 10000).toFixed(1) + ' 万阅读</span></div></div>' +
        '<div class="thumb" style="background:' + n.cover + '">' + n.cat + '</div></a>';
    }).join('');

    /* 口碑 */
    $('#reviewGrid').innerHTML = AH.reviews.slice(0, 3).map(function (r) {
      var m = AH.getModel(r.model);
      return '<article class="review-card card">' +
        '<div class="review-top"><span class="avatar" style="background:' + r.avatar + '">' + r.user.slice(0, 1) + '</span>' +
        '<div><b>' + esc(r.user) + '</b><span>' + r.date + '</span></div>' +
        '<div class="stars" style="margin-left:auto">' + stars(r.score) + '</div></div>' +
        '<h4>' + esc(r.title) + '</h4><p>' + esc(r.content) + '</p>' +
        '<div class="review-foot"><a class="m" href="car.html?id=' + m.id + '">' + esc(m.full) + ' →</a><span>' + r.likes + ' 人觉得有用</span></div>' +
        '</article>';
    }).join('');
  }

  /* =========================================================
     全球典藏 / 二手车：卡片与列表
     ========================================================= */
  function legendCard(x, isSuper) {
    var kv = isSuper
      ? '<span>' + x.power + ' <em>hp</em></span><span>' + x.accel.toFixed(1) + ' <em>s</em></span><span>' + x.top + ' <em>km/h</em></span>'
      : '<span>' + x.year + ' <em>年</em></span><span>' + x.engine + '</span><span>' + x.produced + ' <em>台</em></span>';
    var price = isSuper
      ? '<div class="price">' + priceText(x.price) + '<small>万元</small><span>国内参考价</span></div>'
      : '<div class="price">' + x.valueUsd.toLocaleString() + '<small>万美元</small><span>拍卖参考价</span></div>';
    return '<article class="legend-card' + (isSuper ? ' super' : '') + '">' +
      '<a class="media" href="legend.html?type=' + (isSuper ? 'super' : 'classic') + '&id=' + x.id + '" style="' + mediaStyle(x.color, 150) + '">' +
      '<span class="era">' + (isSuper ? x.year + ' 年' : x.era) + '</span>' +
      '<span class="origin">' + x.country + '</span>' + carSVG(x.body, { ghost: true }) + '</a>' +
      '<div class="body">' +
      '<span class="maker">' + esc(x.brand) + '</span>' +
      '<a href="legend.html?type=' + (isSuper ? 'super' : 'classic') + '&id=' + x.id + '"><h3>' + esc(x.name) + '</h3></a>' +
      '<div class="kv">' + kv + '</div>' +
      '<div class="tags">' + x.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="foot">' + price + '<a class="go" href="legend.html?type=' + (isSuper ? 'super' : 'classic') + '&id=' + x.id + '">查看详情 →</a></div>' +
      '</div></article>';
  }

  function usedCard(u) {
    var m = AH.getModel(u.modelId) || AH.models[0];
    var save = Math.max(1, Math.round((1 - u.price / u.newPrice) * 100));
    return '<article class="used-card">' +
      '<a class="media" href="used-detail.html?id=' + u.id + '" style="' + mediaStyle(m.color, 150) + '">' +
      '<span class="grade">' + u.grade + '</span>' +
      '<span class="cert">' + (u.certified ? '官方认证' : '支持检测') + '</span>' +
      carSVG(m.body, { ghost: true }) + '</a>' +
      '<div class="info">' +
      '<a href="used-detail.html?id=' + u.id + '"><h3>' + esc(u.title) + '</h3></a>' +
      '<div class="meta"><span>' + u.year + ' 年</span><span class="i">|</span><span>' + u.mileage.toFixed(1) + ' 万公里</span><span class="i">|</span><span>' + esc(u.city) + '</span></div>' +
      '<div class="badges">' + u.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="deal"><div><div class="price">' + priceText(u.price) + '<small>万</small></div>' +
      '<div class="dealer">' + esc(u.dealer) + '</div></div>' +
      '<span class="save">较新车省 ' + save + '%</span></div>' +
      '</div></article>';
  }

  function initDiscovery() {
    var c = AH.getClassic('c2'), s = AH.getSuper('s1');
    if ($('#discoveryCards')) {
      $('#discoveryCards').innerHTML =
        '<a class="discovery-card classic" href="classic.html">' +
        '<span class="tag">CLASSIC COLLECTION</span><h3>全球古董车典藏</h3>' +
        '<p>14 台传奇名车，跨越 1930 至 1970 年代。看拍卖天价背后的机械与美学。</p>' +
        '<span class="btn">进入古董车展厅 →</span>' +
        '<span class="art">' + carSVG(c.body, { ghost: true }) + '</span></a>' +
        '<a class="discovery-card supercar" href="supercar.html">' +
        '<span class="tag">HYPERCAR RANKING</span><h3>全球超跑天梯榜</h3>' +
        '<p>从 911 GT3 RS 到 Chiron，按加速、功率与价格三维排序对比。</p>' +
        '<span class="btn">查看性能天梯 →</span>' +
        '<span class="art">' + carSVG(s.body, { ghost: true }) + '</span></a>';
    }
    if ($('#usedPreview')) {
      $('#usedPreview').innerHTML = AH.usedCars.slice(0, 4).map(usedCard).join('');
    }
  }

  function initLegendList(isSuper) {
    var data = isSuper ? AH.supercars : AH.classics;
    var qs = new URLSearchParams(location.search);
    var state = {
      country: qs.get('country') || '',
      era: qs.get('era') || '',
      energy: qs.get('energy') || '',
      sort: qs.get('sort') || (isSuper ? 'accel' : 'value-desc')
    };
    var heroItem = isSuper ? AH.getSuper('s1') : AH.getClassic('c2');

    if ($('#lgHeroTitle')) $('#lgHeroTitle').textContent = isSuper ? '全球超跑 · 性能天梯' : '全球古董车 · 典藏展厅';
    if ($('#lgHeroDesc')) $('#lgHeroDesc').textContent = isSuper
      ? '14 台当代 hypercar，从自然吸气 V12 到四电机纯电，用数据看清性能金字塔的顶端。'
      : '14 台改写汽车史的传奇车型，从战前手工铝制车身到 1960 年代的赛道神话。';
    if ($('#lgHeroArt')) $('#lgHeroArt').innerHTML = carSVG(heroItem.body, { ghost: true });
    if ($('#lgStats')) {
      $('#lgStats').innerHTML = isSuper
        ? '<div><b>' + data.length + '</b><span>收录车型</span></div><div><b>1.97s</b><span>最快零百加速</span></div><div><b>480km/h</b><span>理论最高极速</span></div>'
        : '<div><b>' + data.length + '</b><span>典藏名车</span></div><div><b>1938</b><span>最早年份</span></div><div><b>7000 万美元</b><span>最高拍卖参考价</span></div>';
    }

    if ($('#fCountries')) {
      var countries = data.map(function (x) { return x.country; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      $('#fCountries').innerHTML = '<button class="chip' + (!state.country ? ' on' : '') + '" data-country="">全部</button>' +
        countries.map(function (c) {
          return '<button class="chip' + (state.country === c ? ' on' : '') + '" data-country="' + c + '">' + c + '</button>';
        }).join('');
      $$('#fCountries .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          state.country = b.dataset.country;
          $$('#fCountries .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          render();
        });
      });
    }
    if ($('#fEras') && !isSuper) {
      $('#fEras').innerHTML = '<button class="chip' + (!state.era ? ' on' : '') + '" data-era="">全部年代</button>' +
        AH.classicEras.map(function (e) {
          return '<button class="chip' + (state.era === e ? ' on' : '') + '" data-era="' + e + '">' + e + '</button>';
        }).join('');
      $$('#fEras .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          state.era = b.dataset.era;
          $$('#fEras .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          render();
        });
      });
    }
    if ($('#fEnergies') && isSuper) {
      var energies = data.map(function (x) { return x.energy; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      $('#fEnergies').innerHTML = '<button class="chip' + (!state.energy ? ' on' : '') + '" data-energy="">全部动力</button>' +
        energies.map(function (e) {
          return '<button class="chip' + (state.energy === e ? ' on' : '') + '" data-energy="' + e + '">' + e + '</button>';
        }).join('');
      $$('#fEnergies .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          state.energy = b.dataset.energy;
          $$('#fEnergies .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          render();
        });
      });
    }
    var sortDefs = isSuper
      ? [{ k: 'accel', l: '加速最快' }, { k: 'power', l: '功率最高' }, { k: 'price-asc', l: '价格低到高' }, { k: 'price-desc', l: '价格高到低' }, { k: 'year', l: '最新款' }]
      : [{ k: 'value-desc', l: '价值最高' }, { k: 'value-asc', l: '价值最低' }, { k: 'year', l: '年代最近' }, { k: 'rarity', l: '产量最少' }];
    if ($('#lgSorts')) {
      $('#lgSorts').innerHTML = sortDefs.map(function (s) {
        return '<button class="sort-btn' + (state.sort === s.k ? ' on' : '') + '" data-sort="' + s.k + '">' + s.l + '</button>';
      }).join('');
      $$('#lgSorts .sort-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          state.sort = b.dataset.sort;
          $$('#lgSorts .sort-btn').forEach(function (x) { x.classList.toggle('on', x === b); });
          render();
        });
      });
    }
    if ($('#lgReset')) {
      $('#lgReset').addEventListener('click', function () {
        state.country = ''; state.era = ''; state.energy = '';
        state.sort = isSuper ? 'accel' : 'value-desc';
        $$('.filter-bar .chip').forEach(function (x, i) { x.classList.toggle('on', i === 0); });
        $$('#lgSorts .sort-btn').forEach(function (x) { x.classList.toggle('on', x.dataset.sort === state.sort); });
        render();
      });
    }

    function render() {
      var list = data.filter(function (x) {
        if (state.country && x.country !== state.country) return false;
        if (!isSuper && state.era && x.era !== state.era) return false;
        if (isSuper && state.energy && x.energy !== state.energy) return false;
        return true;
      });
      var sorters = {
        accel: function (a, b) { return a.accel - b.accel; },
        power: function (a, b) { return b.power - a.power; },
        'price-asc': function (a, b) { return a.price - b.price; },
        'price-desc': function (a, b) { return b.price - a.price; },
        'value-desc': function (a, b) { return b.valueUsd - a.valueUsd; },
        'value-asc': function (a, b) { return a.valueUsd - b.valueUsd; },
        year: function (a, b) { return b.year - a.year; },
        rarity: function (a, b) { return a.produced - b.produced; }
      };
      list.sort(sorters[state.sort] || sorters.year);
      if ($('#lgCount')) $('#lgCount').textContent = '共 ' + list.length + ' 台藏品';
      if ($('#legendGrid')) {
        $('#legendGrid').innerHTML = list.length
          ? list.map(function (x) { return legendCard(x, isSuper); }).join('')
          : '<div class="empty" style="grid-column:1/-1"><b>没有符合条件的藏品</b><p>换个产地或年代试试</p></div>';
      }
    }

    if (isSuper && $('#superRank')) {
      var rank = AH.supercars.slice().sort(function (a, b) { return a.accel - b.accel; }).slice(0, 6);
      $('#superRank').innerHTML = '<thead><tr><th>排名</th><th>车型</th><th>零百加速</th><th>最大功率</th><th>极速</th><th>动力</th><th>参考价</th></tr></thead><tbody>' +
        rank.map(function (x, i) {
          return '<tr><td class="pos">' + (i + 1) + '</td>' +
            '<td class="nm"><a href="legend.html?type=super&id=' + x.id + '">' + esc(x.name) + '</a><i>' + esc(x.maker) + ' · ' + x.year + '</i></td>' +
            '<td class="best">' + x.accel.toFixed(2) + ' s</td><td>' + x.power + ' hp</td><td>' + x.top + ' km/h</td>' +
            '<td>' + x.energy + '</td><td>' + priceText(x.price) + ' 万</td></tr>';
        }).join('') + '</tbody>';
    }
    render();
  }

  function initLegendDetail() {
    var qs = new URLSearchParams(location.search);
    var isSuper = qs.get('type') === 'super';
    var id = qs.get('id') || (isSuper ? 's1' : 'c2');
    var x = isSuper ? (AH.getSuper(id) || AH.supercars[0]) : (AH.getClassic(id) || AH.classics[0]);
    document.title = x.name + ' - ' + (isSuper ? '全球超跑' : '全球古董车') + ' - 汽车之家';
    var angles = [150, 200, 120, 260, 170, 310];
    var gallery = angles.map(function (a) { return mediaStyle(x.color, a); });

    if ($('#lgArt')) {
      $('#lgArt').innerHTML = carSVG(x.body, { ghost: true });
      $('#lgArt').setAttribute('style', gallery[0]);
    }
    if ($('#lgThumbs')) {
      $('#lgThumbs').innerHTML = angles.map(function (a, i) {
        return '<button class="' + (i === 0 ? 'on' : '') + '" data-g="' + i + '" style="' + mediaStyle(x.color, a) + '">' + carSVG(x.body, { ghost: true }) + '</button>';
      }).join('');
      $$('#lgThumbs button').forEach(function (b) {
        b.addEventListener('click', function () {
          $$('#lgThumbs button').forEach(function (t) { t.classList.remove('on'); });
          b.classList.add('on');
          $('#lgArt').setAttribute('style', gallery[+b.dataset.g]);
        });
      });
    }
    if ($('#lgTitle')) $('#lgTitle').textContent = x.name;
    if ($('#lgSub')) {
      $('#lgSub').innerHTML = '<span>' + esc(x.maker) + '</span><span>' + x.year + ' 年</span><span>' + esc(x.country) + '</span>' +
        x.tags.map(function (t) { return '<span class="pill" style="background:#fff2f0;color:#d81e06">' + esc(t) + '</span>'; }).join('');
    }
    var price = isSuper ? priceText(x.price) + '<small>万元人民币</small>' : x.valueUsd.toLocaleString() + '<small>万美元</small>';
    if ($('#lgPrice')) $('#lgPrice').innerHTML = price;
    if ($('#lgPriceNote')) $('#lgPriceNote').textContent = isSuper
      ? '国内参考价 · 实际成交价因选装与市场波动差异较大'
      : '公开拍卖 / 私人交易参考价 · 实际价格视车况与历史档案而定';
    if ($('#lgSpecs')) {
      var specs = isSuper
        ? [[x.power, '最大功率 hp'], [x.accel.toFixed(2), '零百加速 s'], [x.top, '极速 km/h'], [x.limited ? x.limited.toLocaleString() : '不限', '限量台数'], [x.year, '发布年份']]
        : [[x.year, '生产年份'], [x.engine, '发动机'], [x.power, '最大功率'], [x.produced.toLocaleString(), '总产量'], [x.valueUsd.toLocaleString(), '参考价 万美元']];
      $('#lgSpecs').innerHTML = specs.map(function (p) {
        return '<div><b>' + esc(String(p[0])) + '</b><span>' + esc(p[1]) + '</span></div>';
      }).join('');
    }
    if ($('#lgStory')) {
      var opening = x.story || (x.maker + ' 于 ' + x.year + ' 年推出 ' + x.name + '，以' + x.tags.join('、') + '为核心标签，' +
        (x.limited ? '全球限量 ' + x.limited.toLocaleString() + ' 台，' : '') + '是品牌技术实力与工程美学的集中体现。');
      $('#lgStory').innerHTML = '<p>' + esc(opening) + '</p><p>' +
        (isSuper
          ? '这台车代表了 ' + x.maker + ' 在 ' + x.year + ' 年的技术顶峰：' + x.tags.join('、') + '。在 hypercar 的世界里，参数只是门票，真正决定价值的往往是限量数量、品牌传承与赛道成绩。'
          : '在古董车市场，车辆的历史档案、原始零件完整度与赛事履历，往往比行驶里程更能决定最终成交价。这台 ' + x.year + ' 年的 ' + x.maker + ' 正是这类收藏级藏品。') +
        '</p>';
    }
    if ($('#lgSpecTable')) {
      var rows = isSuper
        ? [['品牌', x.maker], ['产地', x.country], ['发布年份', x.year + ' 年'], ['动力形式', x.energy], ['最大功率', x.power + ' hp'], ['0-100km/h', x.accel.toFixed(2) + ' s'], ['最高车速', x.top + ' km/h'], ['限量数量', x.limited ? x.limited.toLocaleString() + ' 台' : '不限量']]
        : [['品牌', x.maker], ['产地', x.country], ['生产年份', x.year + ' 年'], ['年代', x.era], ['发动机', x.engine], ['最大功率', x.power], ['总产量', x.produced.toLocaleString() + ' 台'], ['拍卖参考价', x.valueUsd.toLocaleString() + ' 万美元']];
      $('#lgSpecTable').innerHTML = rows.map(function (r) {
        return '<tr><th>' + r[0] + '</th><td>' + esc(String(r[1])) + '</td></tr>';
      }).join('');
    }
    if ($('#lgSimilar')) {
      var pool = isSuper ? AH.supercars : AH.classics;
      var sim = pool.filter(function (y) { return y.id !== x.id && (y.country === x.country || y.era === x.era); }).slice(0, 3);
      if (sim.length < 3) sim = pool.filter(function (y) { return y.id !== x.id; }).slice(0, 3);
      $('#lgSimilar').innerHTML = sim.map(function (y) { return legendCard(y, isSuper); }).join('');
    }
    if ($('#lgFav')) {
      $('#lgFav').addEventListener('click', function () {
        var i = favs.indexOf(x.id);
        if (i === -1) { favs.push(x.id); toast('已加入关注'); } else { favs.splice(i, 1); toast('已取消关注'); }
        store.set('ah_favs', favs);
        $('#lgFav').textContent = favs.indexOf(x.id) !== -1 ? '已关注' : '加入关注';
      });
      $('#lgFav').textContent = favs.indexOf(x.id) !== -1 ? '已关注' : '加入关注';
    }
    if ($('#lgConsult')) $('#lgConsult').addEventListener('click', function () {
      toast(isSuper ? '演示站点：询价通道尚未接入' : '演示站点：拍卖咨询服务尚未接入');
    });
  }

  /* ---------------- 车型库 ---------------- */
  function initCars() {
    var qs = new URLSearchParams(location.search);
    var state = {
      brands: (qs.get('brand') || '').split(',').filter(Boolean),
      levels: (qs.get('level') || '').split(',').filter(Boolean),
      energies: (qs.get('energy') || '').split(',').filter(Boolean),
      min: qs.has('min') ? +qs.get('min') : null,
      max: qs.has('max') ? +qs.get('max') : null,
      band: qs.get('band') || '',
      q: qs.get('q') || '',
      sort: qs.get('sort') || 'hot',
      view: 'grid',
      favOnly: qs.get('fav') === '1'
    };
    /* 品牌筛选 */
    $('#fBrands').innerHTML = AH.brands.map(function (b) {
      return '<button class="chip' + (state.brands.indexOf(b.id) !== -1 ? ' on' : '') + '" data-brand="' + b.id + '">' + esc(b.name) + '</button>';
    }).join('');
    $('#fLevels').innerHTML = AH.levels.map(function (l) {
      return '<button class="chip' + (state.levels.indexOf(l) !== -1 ? ' on' : '') + '" data-level="' + l + '">' + l + '</button>';
    }).join('');
    $('#fEnergies').innerHTML = AH.energies.map(function (e) {
      return '<button class="chip' + (state.energies.indexOf(e) !== -1 ? ' on' : '') + '" data-energy="' + e + '">' + e + '</button>';
    }).join('');
    $('#fPrices').innerHTML = AH.priceBands.map(function (p) {
      return '<button class="chip' + (state.band === p.label ? ' on' : '') + '" data-band="' + p.label + '">' + p.label + '</button>';
    }).join('');

    function toggleIn(arr, v) { var i = arr.indexOf(v); if (i === -1) arr.push(v); else arr.splice(i, 1); }

    $$('#fBrands .chip').forEach(function (b) {
      b.addEventListener('click', function () { toggleIn(state.brands, b.dataset.brand); b.classList.toggle('on'); state.favOnly = false; render(); });
    });
    $$('#fLevels .chip').forEach(function (b) {
      b.addEventListener('click', function () { toggleIn(state.levels, b.dataset.level); b.classList.toggle('on'); render(); });
    });
    $$('#fEnergies .chip').forEach(function (b) {
      b.addEventListener('click', function () { toggleIn(state.energies, b.dataset.energy); b.classList.toggle('on'); render(); });
    });
    $$('#fPrices .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        var on = b.classList.contains('on');
        $$('#fPrices .chip').forEach(function (x) { x.classList.remove('on'); });
        if (on) { state.band = ''; state.min = null; state.max = null; }
        else {
          b.classList.add('on'); state.band = b.dataset.band;
          var p = AH.priceBands.filter(function (x) { return x.label === state.band; })[0];
          state.min = p.min; state.max = p.max;
        }
        render();
      });
    });
    $('#applyPrice').addEventListener('click', function () {
      var a = parseFloat($('#pMin').value), b = parseFloat($('#pMax').value);
      state.min = isNaN(a) ? null : a; state.max = isNaN(b) ? null : b; state.band = '';
      $$('#fPrices .chip').forEach(function (x) { x.classList.remove('on'); });
      render();
    });
    $('#resetFilters').addEventListener('click', function () {
      state.brands = []; state.levels = []; state.energies = []; state.min = null; state.max = null;
      state.band = ''; state.q = ''; state.favOnly = false;
      $('#pMin').value = ''; $('#pMax').value = '';
      $$('#fBrands .chip, #fLevels .chip, #fEnergies .chip, #fPrices .chip').forEach(function (x) { x.classList.remove('on'); });
      $('#searchInput') && ($('#searchInput').value = '');
      render();
    });

    /* 排序 */
    var sorts = [
      { k: 'hot', label: '综合推荐' },
      { k: 'price-asc', label: '价格低到高' },
      { k: 'price-desc', label: '价格高到低' },
      { k: 'sales', label: '销量优先' },
      { k: 'score', label: '口碑评分' }
    ];
    $('#sorts').innerHTML = sorts.map(function (s) {
      return '<button class="sort-btn' + (state.sort === s.k ? ' on' : '') + '" data-sort="' + s.k + '">' + s.label + '</button>';
    }).join('');
    $$('#sorts .sort-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.sort = b.dataset.sort;
        $$('#sorts .sort-btn').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        render();
      });
    });
    $$('.view-toggle button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.view = b.dataset.view;
        $$('.view-toggle button').forEach(function (x) { x.classList.toggle('on', x === b); });
        render();
      });
    });

    /* 从口碑入口进来时提示 */
    if (qs.get('view') === 'review') {
      toast('已为你展示全部在售车型，可切换口碑评分排序');
    }

    function render() {
      var list = AH.models.filter(function (m) {
        if (state.brands.length && state.brands.indexOf(m.brand) === -1) return false;
        if (state.levels.length && state.levels.indexOf(m.level) === -1) return false;
        if (state.energies.length && state.energies.indexOf(m.energy) === -1) return false;
        if (state.min !== null && m.priceMax < state.min) return false;
        if (state.max !== null && m.priceMin > state.max) return false;
        if (state.q) {
          var hay = (m.full + ' ' + AH.getBrand(m.brand).name + ' ' + m.tags.join(' ')).toLowerCase();
          if (hay.indexOf(state.q.toLowerCase()) === -1) return false;
        }
        if (state.favOnly && !isFav(m.id)) return false;
        return true;
      });
      var sorters = {
        hot: function (a, b) { return b.hot - a.hot; },
        'price-asc': function (a, b) { return a.priceMin - b.priceMin; },
        'price-desc': function (a, b) { return b.priceMax - a.priceMax; },
        sales: function (a, b) { return b.sales - a.sales; },
        score: function (a, b) { return b.score - a.score; }
      };
      list.sort(sorters[state.sort] || sorters.hot);

      $('#resCount').innerHTML = '共找到 <b>' + list.length + '</b> 款车型' +
        (state.q ? '，关键词「' + esc(state.q) + '」' : '') +
        (state.favOnly ? '（我的关注）' : '');

      var grid = $('#carResults');
      grid.className = 'car-grid' + (state.view === 'list' ? ' list-view' : '');
      if (!list.length) {
        grid.innerHTML = '<div class="empty" style="grid-column:1/-1">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>' +
          '<b>没有符合条件的车型</b><p>试着放宽价格区间或取消部分筛选条件</p></div>';
      } else {
        grid.innerHTML = list.map(function (m) { return carCard(m, state.view === 'list'); }).join('');
        if (state.view === 'list') grid.classList.add('list-view');
      }
      var active = [];
      state.brands.forEach(function (id) { active.push(AH.getBrand(id).name); });
      state.levels.forEach(function (l) { active.push(l); });
      state.energies.forEach(function (e) { active.push(e); });
      if (state.band) active.push(state.band);
      $('#activeTags').innerHTML = active.map(function (t) {
        return '<span class="chip on" style="cursor:default">' + esc(t) + '</span>';
      }).join('');
      renderCompareBar();
    }

    $('#cmpGo').addEventListener('click', openCompare);
    $('#cmpClose').addEventListener('click', function () {
      cmp = []; store.set('ah_cmp', cmp); renderCompareBar();
      $$('[data-cmp]').forEach(function (b) { b.classList.remove('on'); b.textContent = '加入对比'; });
    });
    $('#cmpMask').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('show'); });

    render();
  }

  /* ---------------- 车型详情 ---------------- */
  function initCar() {
    var id = new URLSearchParams(location.search).get('id') || AH.models[0].id;
    var m = AH.getModel(id) || AH.models[0];
    var b = AH.getBrand(m.brand);
    document.title = m.full + ' 报价_参数配置_口碑 - 汽车之家';

    var angles = [150, 200, 120, 260, 170];
    var gal = angles.map(function (a) { return mediaStyle(m.color, a); });
    $('#mainArt').innerHTML = modelArt(m);
    $('#mainArt').setAttribute('style', gal[0]);
    $('#gBadge').textContent = m.year + ' 款 · ' + m.energy + ' · ' + m.level;
    $('#gCount').textContent = '1 / 5';
    $('#thumbs').innerHTML = angles.map(function (a, i) {
      return '<button class="' + (i === 0 ? 'on' : '') + '" data-g="' + i + '" style="' + mediaStyle(m.color, a) + '">' + carSVG(m.body, { ghost: true }) + '</button>';
    }).join('');
    $$('#thumbs button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('#thumbs button').forEach(function (x) { x.classList.remove('on'); });
        btn.classList.add('on');
        var i = +btn.dataset.g;
        $('#mainArt').setAttribute('style', gal[i]);
        $('#gCount').textContent = (i + 1) + ' / 5';
      });
    });

    $('#dTitle').innerHTML = esc(m.name) + '<span class="en">' + esc(b.name) + ' · ' + m.year + ' 款</span>';
    $('#dPills').innerHTML = [m.level, m.energy, '在售', '月销 ' + m.sales.toLocaleString() + ' 辆'].map(function (t) {
      return '<span class="pill">' + esc(t) + '</span>';
    }).join('') + m.tags.map(function (t) { return '<span class="pill" style="background:#fff2f0;color:#d81e06">' + esc(t) + '</span>'; }).join('');

    $('#dPrice').innerHTML = priceText(m.priceMin) + '<small>万起</small>';
    $('#dPriceNote').textContent = '官方指导价 ' + money(m.priceMin) + ' - ' + money(m.priceMax) + ' · 经销商报价以当地为准';
    $('#dScore').innerHTML = m.score.toFixed(1);
    var dims = [['空间', 4.6], ['动力', 4.5], ['油耗/能耗', 4.4], ['内饰', 4.3], ['性价比', 4.6]];
    var dimsHTML = dims.map(function (d) {
      var v = Math.min(5, d[1] + (m.score - 4.5) * 0.6);
      return '<div class="score-line"><span>' + d[0] + '</span><span class="bar"><i style="width:' + (v / 5 * 100) + '%"></i></span><em>' + v.toFixed(1) + '</em></div>';
    }).join('');
    $('#dDims').innerHTML = dimsHTML;
    $('#dDims2').innerHTML = dimsHTML;
    $('#dScore2').textContent = m.score.toFixed(1);
    $('#stickyName').textContent = m.full;
    $('#stickyPrice').textContent = priceText(m.priceMin) + ' 万起';

    /* 版本表 */
    var trims = AH.trimNames.map(function (t, i) {
      var p = Math.min(m.priceMax, m.priceMin + t.diff);
      return { name: m.year + ' 款 ' + t.suffix, price: p, drive: t.drive, power: t.power, range: m.energy === '纯电' ? (480 + i * 90) + ' km' : m.energy === '燃油' ? '—' : (110 + i * 40) + ' km（纯电）' };
    });
    $('#trimBody').innerHTML = trims.map(function (t) {
      return '<tr><td class="trim-name">' + esc(t.name) + '</td><td class="price">' + money(t.price) + '</td>' +
        '<td>' + t.drive + '</td><td>' + t.power + '</td><td>' + t.range + '</td>' +
        '<td><a class="btn btn-ghost btn-sm" href="javascript:;" data-inquiry>询底价</a></td></tr>';
    }).join('');

    /* 参数配置 */
    var s = specsFor(m);
    var specs = [
      ['厂商', b.name + '（' + b.country + '）'], ['级别', m.level], ['能源类型', m.energy],
      ['上市时间', m.year + ' 年'], ['长×宽×高', s.size], ['轴距', s.wheelbase + ' mm'],
      ['座位数', s.seats + ' 座'], ['整备质量', s.weight], ['行李厢容积', s.trunk],
      ['0-100km/h 加速', s.accel + ' s'], ['综合能耗', s.consume], ['纯电续航', s.range],
      ['充电', s.charge], ['质保', s.warranty], ['驱动方式', '前置前驱 / 四驱可选']
    ];
    $('#specBody').innerHTML = specs.map(function (r) {
      return '<tr><th>' + r[0] + '</th><td>' + esc(r[1]) + '</td></tr>';
    }).join('');

    /* 口碑 */
    var rs = AH.reviews.filter(function (r) { return r.model === m.id; });
    if (!rs.length) rs = AH.reviews.slice(0, 2);
    $('#reviewCount').textContent = '共 ' + (rs.length + 126) + ' 条真实评价';
    $('#reviewList').innerHTML = rs.map(function (r) {
      return '<div class="review-item"><div class="top">' +
        '<span class="avatar" style="background:' + r.avatar + ';width:30px;height:30px;font-size:11px">' + r.user.slice(0, 1) + '</span>' +
        '<div><b style="font-size:13px">' + esc(r.user) + '</b><span style="display:block;font-size:11px;color:#9aa1ac">' + r.date + '</span></div>' +
        '<span class="stars">' + stars(r.score) + '</span></div>' +
        '<h5>' + esc(r.title) + '</h5><p>' + esc(r.content) + '</p>' +
        '<div class="foot">' + r.tags.map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('') +
        '<span style="margin-left:auto">' + r.likes + ' 人觉得有用</span></div></div>';
    }).join('');

    /* 竞品 */
    var rivals = AH.models.filter(function (x) { return x.id !== m.id && (x.level === m.level || Math.abs(x.priceMin - m.priceMin) < 8); })
      .sort(function (a, b2) { return Math.abs(a.priceMin - m.priceMin) - Math.abs(b2.priceMin - m.priceMin); }).slice(0, 4);
    $('#rivals').innerHTML = rivals.map(function (x) {
      return '<a class="rival-item" href="car.html?id=' + x.id + '"><span class="rival-thumb" style="' + mediaStyle(x.color, 150) + '">' + carSVG(x.body, { ghost: true }) + '</span>' +
        '<span class="nm">' + esc(x.name) + '<i>' + esc(AH.getBrand(x.brand).name) + ' · ' + x.level + '</i></span>' +
        '<span class="pr">' + priceText(x.priceMin) + '万</span></a>';
    }).join('');

    /* 询价表单 */
    $$('[data-inquiry]').forEach(function (el) {
      el.addEventListener('click', function () {
        var f = $('#inquiry'), top = f.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top: top, behavior: 'smooth' });
        setTimeout(function () { $('#iqName') && $('#iqName').focus(); }, 400);
      });
    });
    $('#inquiryForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!$('#iqName').value.trim() || !$('#iqPhone').value.trim()) { toast('请填写称呼与手机号'); return; }
      toast('询价已提交，当地 3 家经销商将联系你');
      $('#inquiryForm').reset();
    });
    $('#testDrive').addEventListener('click', function () {
      toast('已为你预约 ' + m.name + ' 试驾（演示）');
    });
    $('#favBig').addEventListener('click', function () {
      toggleFav(m.id);
      var on = isFav(m.id);
      $('#favBig').querySelector('svg').setAttribute('fill', on ? 'currentColor' : 'none');
      $('#favBig').style.color = on ? '#d81e06' : '';
      $('#stickyFav').textContent = on ? '已关注' : '关注';
    });
    if (isFav(m.id)) {
      $('#favBig').querySelector('svg').setAttribute('fill', 'currentColor');
      $('#favBig').style.color = '#d81e06';
      $('#stickyFav').textContent = '已关注';
    }
    $('#stickyFav').addEventListener('click', function () {
      toggleFav(m.id);
      $('#stickyFav').textContent = isFav(m.id) ? '已关注' : '关注';
    });
    $('#cmpBig').addEventListener('click', function () {
      if (cmp.length >= 3 && cmp.indexOf(m.id) === -1) { toast('最多同时对比 3 款车型'); return; }
      if (cmp.indexOf(m.id) === -1) { cmp.push(m.id); store.set('ah_cmp', cmp); toast('已加入对比，去车型库查看'); }
      else { toast('已在对比列表中'); }
    });

    /* 吸底条 */
    var bar = $('#stickyBar');
    function onScroll() {
      var y = window.scrollY;
      bar.classList.toggle('show', y > 520);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if ('IntersectionObserver' in window) {
      var anchor = $('.price-box');
      if (anchor) {
        new IntersectionObserver(function (entries) {
          var e = entries[0];
          bar.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0);
        }, { threshold: 0 }).observe(anchor);
      }
    }
  }

  /* ---------------- 资讯列表 ---------------- */
  function initNews() {
    var qs = new URLSearchParams(location.search);
    var cat = qs.get('cat') || '全部';
    var cats = ['全部'].concat(AH.news.map(function (n) { return n.cat; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
    $('#newsCats').innerHTML = cats.map(function (c) {
      return '<button class="tab' + (c === cat ? ' on' : '') + '" data-cat="' + c + '">' + c + '</button>';
    }).join('');
    function render(c) {
      var list = AH.news.filter(function (n) { return c === '全部' || n.cat === c; });
      $('#newsCards').innerHTML = list.map(function (n) {
        return '<a class="news-card" href="article.html?id=' + n.id + '">' +
          '<div class="cover" style="background:' + n.cover + '"><span class="cover-word">' + n.cat + '</span><span class="cat">' + n.cat + '</span></div>' +
          '<div class="body"><h3>' + esc(n.title) + '</h3><p>' + esc(n.summary) + '</p>' +
          '<div class="meta"><span>' + n.date + '</span><span>' + (n.read / 10000).toFixed(1) + ' 万阅读</span><span>' + esc(n.author.split('·').pop().trim()) + '</span></div></div></a>';
      }).join('');
      $('#newsCount').textContent = '共 ' + list.length + ' 篇';
    }
    $$('#newsCats .tab').forEach(function (t) {
      t.addEventListener('click', function () {
        $$('#newsCats .tab').forEach(function (x) { x.classList.remove('on'); });
        t.classList.add('on'); render(t.dataset.cat);
      });
    });
    render(cat);

    var hot = AH.news.slice().sort(function (a, b) { return b.read - a.read; }).slice(0, 6);
    $('#hotNews').innerHTML = hot.map(function (n, i) {
      return '<li><span>' + (i + 1) + '</span><a href="article.html?id=' + n.id + '">' + esc(n.title) + '</a></li>';
    }).join('');

    var rank = AH.models.slice().sort(function (a, b) { return b.sales - a.sales; }).slice(0, 5);
    $('#hotCarsSide').innerHTML = rank.map(function (m, i) {
      return '<a class="rank-item" href="car.html?id=' + m.id + '"><span class="rank-no">' + (i + 1) + '</span>' +
        '<span class="rank-name">' + esc(m.name) + '</span><span class="rank-price">' + priceText(m.priceMin) + '万</span></a>';
    }).join('');
  }

  /* ---------------- 文章页 ---------------- */
  function initArticle() {
    var id = new URLSearchParams(location.search).get('id') || AH.news[0].id;
    var n = AH.news.filter(function (x) { return x.id === id; })[0] || AH.news[0];
    document.title = n.title + ' - 汽车之家';
    var related = AH.news.filter(function (x) { return x.id !== n.id; }).slice(0, 3);

    var body = n.body.map(function (p, i) {
      if (i === 1) {
        return '<p>' + esc(p) + '</p><div class="fig" style="background:' + n.cover + '"><b>' + esc(n.fig.v) + '</b><span>' + esc(n.fig.l) + '</span></div>';
      }
      return '<p>' + esc(p) + '</p>';
    }).join('');

    var tagList = ['新能源', '行业观察', '购车指南'];
    if (tagList.indexOf(n.cat) === -1) tagList.push(n.cat);

    $('#articleHost').innerHTML =
      '<div class="crumbs"><a href="index.html">首页</a><span>/</span><a href="news.html">资讯</a><span>/</span><span>' + n.cat + '</span></div>' +
      '<article class="article">' +
      '<span class="cat" style="font-size:12px;color:#d81e06;background:#fff2f0;padding:3px 10px;border-radius:5px">' + n.cat + '</span>' +
      '<h1 style="margin-top:14px">' + esc(n.title) + '</h1>' +
      '<div class="meta"><span>' + n.date + '</span><span>' + esc(n.author) + '</span><span>' + (n.read / 10000).toFixed(1) + ' 万阅读</span><span>评论 ' + (n.read % 300 + 12) + '</span></div>' +
      '<p class="lead">' + esc(n.summary) + '</p>' +
      body +
      '<div class="tags">' + tagList.map(function (t) { return '<a href="news.html?cat=' + encodeURIComponent(t) + '">#' + esc(t) + '</a>'; }).join('') + '</div>' +
      '<div style="margin-top:28px;padding-top:18px;border-top:1px solid #f1f3f6;font-size:12px;color:#9aa1ac">免责声明：本文为演示内容，数据与观点均为示例，不构成任何投资或购买建议。</div>' +
      '</article>' +
      '<div class="section-head" style="margin:30px 0 14px"><h2 style="font-size:19px">相关阅读</h2><a class="more" href="news.html">全部资讯 →</a></div>' +
      '<div class="news-list" style="padding:2px 18px">' + related.map(function (r) {
        return '<a class="news-row" href="article.html?id=' + r.id + '"><div class="txt"><h4>' + esc(r.title) + '</h4>' +
          '<div class="meta"><span>' + r.cat + '</span><span>' + r.date + '</span><span>' + (r.read / 10000).toFixed(1) + ' 万阅读</span></div></div>' +
          '<div class="thumb" style="background:' + r.cover + '">' + r.cat + '</div></a>';
      }).join('') + '</div>';

    var hot = AH.news.slice().sort(function (a, b) { return b.read - a.read; }).slice(0, 6);
    $('#hotNews').innerHTML = hot.map(function (x, i) {
      return '<li><span>' + (i + 1) + '</span><a href="article.html?id=' + x.id + '">' + esc(x.title) + '</a></li>';
    }).join('');
    var rank = AH.models.slice().sort(function (a, b) { return b.sales - a.sales; }).slice(0, 5);
    $('#hotCarsSide').innerHTML = rank.map(function (m, i) {
      return '<a class="rank-item" href="car.html?id=' + m.id + '"><span class="rank-no">' + (i + 1) + '</span>' +
        '<span class="rank-name">' + esc(m.name) + '</span><span class="rank-price">' + priceText(m.priceMin) + '万</span></a>';
    }).join('');
  }

  /* =========================================================
     二手车市场
     ========================================================= */
  function initUsed() {
    var qs = new URLSearchParams(location.search);
    var state = {
      brand: qs.get('brand') || '',
      band: qs.get('band') || '',
      year: qs.get('year') || '',
      mileage: qs.get('mileage') || '',
      city: qs.get('city') || '',
      grade: qs.get('grade') || '',
      certified: qs.get('certified') === '1',
      sort: qs.get('sort') || 'price-asc'
    };
    var bands = [
      { l: '10 万以下', min: 0, max: 10 }, { l: '10-20 万', min: 10, max: 20 },
      { l: '20-30 万', min: 20, max: 30 }, { l: '30-50 万', min: 30, max: 50 },
      { l: '50 万以上', min: 50, max: 9999 }
    ];
    var brands = AH.usedCars.map(function (u) { return AH.getModel(u.modelId).brand; })
      .filter(function (v, i, a) { return a.indexOf(v) === i; });
    var cities = AH.usedCars.map(function (u) { return u.city; })
      .filter(function (v, i, a) { return a.indexOf(v) === i; });

    function chips(host, values, key, defaultLabel) {
      if (!$(host)) return;
      var html = '<button class="chip' + (!state[key] ? ' on' : '') + '" data-v="">' + defaultLabel + '</button>';
      values.forEach(function (v) {
        html += '<button class="chip' + (state[key] === v.v ? ' on' : '') + '" data-v="' + v.v + '">' + v.l + '</button>';
      });
      $(host).innerHTML = html;
      $$(host + ' .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          state[key] = b.dataset.v;
          $$(host + ' .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          render();
        });
      });
    }
    chips('#ufBrands', brands.map(function (b) { return { v: b, l: AH.getBrand(b).name }; }), 'brand', '全部品牌');
    chips('#ufPrices', bands.map(function (b, i) { return { v: String(i), l: b.l }; }), 'band', '不限价格');
    chips('#ufYears', [{ v: '2024', l: '2024 年' }, { v: '2023', l: '2023 年' }, { v: '2022', l: '2022 年' }, { v: 'old', l: '2021 年及以前' }], 'year', '不限年份');
    chips('#ufMileage', [{ v: 'low', l: '3 万公里以下' }, { v: 'mid', l: '3-5 万公里' }, { v: 'high', l: '5 万公里以上' }], 'mileage', '不限里程');
    chips('#ufCities', cities.map(function (c) { return { v: c, l: c }; }), 'city', '全国');
    chips('#ufGrades', AH.usedGrades.map(function (g) { return { v: g, l: g }; }), 'grade', '全部车况');

    if ($('#ufCert')) {
      $('#ufCert').classList.toggle('on', state.certified);
      $('#ufCert').addEventListener('click', function () {
        state.certified = !state.certified;
        $('#ufCert').classList.toggle('on', state.certified);
        render();
      });
    }
    if ($('#ufReset')) {
      $('#ufReset').addEventListener('click', function () {
        state = { brand: '', band: '', year: '', mileage: '', city: '', grade: '', certified: false, sort: 'price-asc' };
        $$('.filters .chip').forEach(function (x, i) { x.classList.toggle('on', i === 0); });
        if ($('#ufCert')) $('#ufCert').classList.remove('on');
        $$('#usedSorts .sort-btn').forEach(function (x) { x.classList.toggle('on', x.dataset.sort === 'price-asc'); });
        render();
      });
    }
    var sorts = [
      { k: 'price-asc', l: '价格低到高' }, { k: 'price-desc', l: '价格高到低' },
      { k: 'year', l: '年份新' }, { k: 'mileage', l: '里程少' }, { k: 'save', l: '折扣大' }
    ];
    if ($('#usedSorts')) {
      $('#usedSorts').innerHTML = sorts.map(function (s) {
        return '<button class="sort-btn' + (state.sort === s.k ? ' on' : '') + '" data-sort="' + s.k + '">' + s.l + '</button>';
      }).join('');
      $$('#usedSorts .sort-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          state.sort = b.dataset.sort;
          $$('#usedSorts .sort-btn').forEach(function (x) { x.classList.toggle('on', x === b); });
          render();
        });
      });
    }
    if ($('#usedCount')) $('#usedCount').textContent = '';

    function render() {
      var band = state.band === '' ? null : bands[+state.band];
      var list = AH.usedCars.filter(function (u) {
        var m = AH.getModel(u.modelId);
        if (state.brand && m.brand !== state.brand) return false;
        if (band && (u.price < band.min || u.price >= band.max)) return false;
        if (state.year === 'old' ? u.year >= 2021 : (state.year && u.year !== +state.year)) return false;
        if (state.mileage === 'low' && u.mileage >= 3) return false;
        if (state.mileage === 'mid' && (u.mileage < 3 || u.mileage > 5)) return false;
        if (state.mileage === 'high' && u.mileage < 5) return false;
        if (state.city && u.city !== state.city) return false;
        if (state.grade && u.grade !== state.grade) return false;
        if (state.certified && !u.certified) return false;
        return true;
      });
      var sorters = {
        'price-asc': function (a, b) { return a.price - b.price; },
        'price-desc': function (a, b) { return b.price - a.price; },
        year: function (a, b) { return b.year - a.year || a.mileage - b.mileage; },
        mileage: function (a, b) { return a.mileage - b.mileage; },
        save: function (a, b) { return (1 - b.price / b.newPrice) - (1 - a.price / a.newPrice); }
      };
      list.sort(sorters[state.sort] || sorters['price-asc']);
      if ($('#usedCount')) $('#usedCount').innerHTML = '共找到 <b>' + list.length + '</b> 台车源';
      if ($('#usedResults')) {
        $('#usedResults').innerHTML = list.length
          ? list.map(usedCard).join('')
          : '<div class="empty" style="grid-column:1/-1"><b>没有符合条件的车源</b><p>试试放宽价格或里程条件</p></div>';
      }
    }
    render();
  }

  function initUsedDetail() {
    var id = new URLSearchParams(location.search).get('id') || AH.usedCars[0].id;
    var u = AH.getUsed(id) || AH.usedCars[0];
    var m = AH.getModel(u.modelId) || AH.models[0];
    var sp = specsFor(m);
    document.title = u.title + ' 二手车 - 汽车之家';
    var save = Math.round((1 - u.price / u.newPrice) * 100);

    var angles = [150, 200, 120, 260, 170, 310];
    if ($('#udArt')) {
      $('#udArt').innerHTML = carSVG(m.body, { ghost: true });
      $('#udArt').setAttribute('style', mediaStyle(m.color, 150));
    }
    if ($('#udThumbs')) {
      $('#udThumbs').innerHTML = angles.map(function (a, i) {
        return '<button class="' + (i === 0 ? 'on' : '') + '" data-g="' + i + '" style="' + mediaStyle(m.color, a) + '">' + carSVG(m.body, { ghost: true }) + '</button>';
      }).join('');
      $$('#udThumbs button').forEach(function (b) {
        b.addEventListener('click', function () {
          $$('#udThumbs button').forEach(function (t) { t.classList.remove('on'); });
          b.classList.add('on');
          $('#udArt').setAttribute('style', mediaStyle(m.color, +b.dataset.g));
        });
      });
    }
    if ($('#udTitle')) $('#udTitle').textContent = u.title;
    if ($('#udGrade')) $('#udGrade').textContent = (u.certified ? '官方认证 · ' : '') + u.grade;
    if ($('#udMeta')) $('#udMeta').innerHTML = '<span>' + u.year + ' 年上牌</span><span>' + u.mileage.toFixed(1) + ' 万公里</span><span>' + esc(u.city) + '</span>';
    if ($('#udPrice')) $('#udPrice').innerHTML = priceText(u.price) + '<small>万</small>';
    if ($('#udSave')) $('#udSave').innerHTML = '新车指导价 ' + money(u.newPrice) + ' · <b style="color:#0a8f5b">较新车省 ' + save + '%</b>';
    if ($('#udDealer')) $('#udDealer').textContent = u.dealer;
    if ($('#udFacts')) {
      $('#udFacts').innerHTML = [[u.year + ' 年', '上牌时间'], [u.mileage.toFixed(1) + ' 万公里', '行驶里程'], [u.city, '车辆所在地'], [u.certified ? '官方认证' : '支持检测', '车源类型']]
        .map(function (p) { return '<div><b>' + esc(String(p[0])) + '</b><span>' + p[1] + '</span></div>'; }).join('');
    }
    if ($('#udCondition')) {
      var map = {
        '准新车': { scores: [9.5, 9.6, 9.5], descs: ['原厂漆面为主，无明显剐蹭', '内饰接近新车状态', '三电 / 动力系统状态良好'] },
        '精品': { scores: [9.0, 8.8, 9.1], descs: ['少量补漆，无结构性损伤', '内饰整洁，正常磨损', '发动机与变速箱工况良好'] },
        '良好': { scores: [8.2, 8.0, 8.4], descs: ['有使用痕迹，局部补漆', '内饰有正常磨损', '机械状态正常，支持第三方检测'] }
      };
      var c = map[u.grade];
      var names = ['外观', '内饰', '机械'];
      $('#udCondition').innerHTML = names.map(function (n, i) {
        return '<div class="condition-item"><b>' + n + ' ' + c.scores[i].toFixed(1) + '</b>' +
          '<div class="bar"><i style="width:' + (c.scores[i] * 10) + '%"></i></div><span>' + esc(c.descs[i]) + '</span></div>';
      }).join('');
    }
    if ($('#udSpecs')) {
      var rows = [['车型', m.full], ['级别', m.level], ['能源类型', m.energy], ['车身尺寸', sp.size], ['轴距', sp.wheelbase + ' mm'], ['综合能耗', sp.consume], ['质保', sp.warranty]];
      $('#udSpecs').innerHTML = rows.map(function (r) {
        return '<tr><th>' + r[0] + '</th><td>' + esc(String(r[1])) + '</td></tr>';
      }).join('');
    }
    if ($('#udSimilar')) {
      var sim = AH.usedCars.filter(function (x) {
        return x.id !== u.id && (AH.getModel(x.modelId).brand === m.brand || Math.abs(x.price - u.price) < 4);
      }).slice(0, 4);
      if (sim.length < 4) sim = AH.usedCars.filter(function (x) { return x.id !== u.id; }).slice(0, 4);
      $('#udSimilar').innerHTML = sim.map(usedCard).join('');
    }
    if ($('#udForm')) {
      $('#udForm').addEventListener('submit', function (e) {
        e.preventDefault();
        if (!$('#udName').value.trim() || !$('#udPhone').value.trim()) { toast('请填写称呼与手机号'); return; }
        toast('预约看车已提交，经销商会尽快联系你');
        $('#udForm').reset();
      });
    }
    if ($('#udTel')) $('#udTel').addEventListener('click', function () { toast('演示站点：已隐藏经销商真实电话'); });
  }

  /* ---------------- 购车工具箱 ---------------- */
  function initTools() {
    var qs = new URLSearchParams(location.search);
    var NOW = new Date().getFullYear();
    function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
    function yuan(v) { return (v * 10000).toLocaleString('zh-CN', { maximumFractionDigits: 2 }); }

    /* 页签 */
    var tabs = $$('#toolTabs button');
    function setTab(key) {
      tabs.forEach(function (b) { b.classList.toggle('on', b.dataset.tab === key); });
      $$('.tool-panel').forEach(function (p) { p.classList.toggle('hide', p.dataset.panel !== key); });
    }
    tabs.forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.tab); }); });
    var tab0 = qs.get('tab');
    if (tab0 && ['value', 'loan', 'vin', 'retention'].indexOf(tab0) >= 0) setTab(tab0);

    /* 折旧模型系数 */
    var BRAND_F = {
      porsche: 1.07, toyota: 1.06, honda: 1.05, benz: 1.02, bmw: 1.01,
      audi: .99, tesla: .98, byd: .96, vw: .97, nissan: .95, gwm: .93,
      aito: .92, li: .92, geely: .92, changan: .92, nio: .90, xpeng: .90, wuling: .90
    };
    function brandF(id) { return BRAND_F[id] || 1; }
    function energyF(e) { return e === '纯电' ? .94 : e === '插混' ? .98 : 1; }
    function gradeF(g) { return g === '准新车' ? 1.07 : g === '良好' ? .90 : 1; }
    function cityF(c) { return ['北京', '上海', '广州', '深圳'].indexOf(c) >= 0 ? 1.02 : 1; }
    function ageF(age) { return Math.max(.32, .88 - .088 * age); }

    /* ---------- 二手车估值 ---------- */
    var vm = $('#valModel'), vy = $('#valYear');
    vm.innerHTML = AH.models.map(function (m) {
      return '<option value="' + m.id + '">' + esc(m.full) + '</option>';
    }).join('');
    var years = [];
    for (var y = NOW; y >= NOW - 10; y--) years.push(y);
    vy.innerHTML = years.map(function (v) { return '<option value="' + v + '">' + v + ' 年</option>'; }).join('');
    vm.value = AH.getModel(qs.get('model')) ? qs.get('model') : 'han-dmi';
    vy.value = clamp(Number(qs.get('year')) || NOW - 2, NOW - 10, NOW);
    if (Number(qs.get('mileage')) > 0) $('#valMileage').value = qs.get('mileage');
    if (AH.usedGrades.indexOf(qs.get('grade')) >= 0) $('#valGrade').value = qs.get('grade');
    if (qs.get('city')) $('#valCity').value = qs.get('city');

    function runValuation() {
      var m = AH.getModel(vm.value);
      var year = Number(vy.value);
      var mile = Number($('#valMileage').value);
      var grade = $('#valGrade').value;
      var city = $('#valCity').value;
      if (!m) { toast('请选择车型'); return; }
      if (!isFinite(mile) || mile < 0 || mile > 30) { toast('行驶里程需在 0 到 30 万公里之间'); return; }
      var age = Math.max(0, NOW - year);
      var af = ageF(age);
      var mf = clamp(1 - (mile - age * 1.5) * .018, .72, 1.12);
      var gf = gradeF(grade), bf = brandF(m.brand), cf = cityF(city);
      var mid = m.priceMin * af * mf * gf * bf * cf;
      var low = mid * .94, high = mid * 1.06;
      var lines = [
        ['新车指导价', 100, money(m.priceMin)],
        ['车龄 ' + age + ' 年', af * 100, (af * 100).toFixed(0) + '%'],
        ['里程 ' + mile + ' 万公里', mf * 100, (mf * 100).toFixed(0) + '%'],
        ['车况 ' + grade, gf * 100, (gf * 100).toFixed(0) + '%'],
        ['品牌系数', bf * 100, (bf * 100).toFixed(0) + '%'],
        ['城市系数', cf * 100, (cf * 100).toFixed(0) + '%']
      ];
      $('#valResult').innerHTML =
        '<div class="val-top"><div><div class="lab" style="font-size:12px;color:var(--ink-3)">预估成交价</div>' +
        '<div class="val-price">' + mid.toFixed(1) + '<small>万元</small></div></div>' +
        '<div class="val-range">合理区间 <b>' + low.toFixed(1) + ' ~ ' + high.toFixed(1) + ' 万</b></div></div>' +
        '<div class="val-title" style="margin-top:16px">' + esc(m.full) + '</div>' +
        '<div class="val-lines">' + lines.map(function (l) {
          return '<div class="val-line"><span>' + l[0] + '</span><span class="bar"><i style="width:' +
            clamp(l[1], 0, 100) + '%"></i></span><em>' + l[2] + '</em></div>';
        }).join('') + '</div>' +
        '<div class="val-note">估值按新车指导价逐年折旧，并按里程、车况、品牌与城市修正；不含事故、改装与稀有配置溢价。</div>';

      var near = AH.usedCars.filter(function (u) { return u.modelId === m.id; });
      AH.usedCars.forEach(function (u) {
        if (near.length >= 3 || u.modelId === m.id || near.indexOf(u) >= 0) return;
        if (AH.getModel(u.modelId).brand === m.brand && Math.abs(u.price - mid) / mid <= .4) near.push(u);
      });
      AH.usedCars.forEach(function (u) {
        if (near.length >= 3 || near.indexOf(u) >= 0 || Math.abs(u.price - mid) > 3) return;
        near.push(u);
      });
      if (!near.length) near = AH.usedCars.slice(0, 3);
      $('#valComparePanel').style.display = '';
      $('#valCompare').innerHTML = near.slice(0, 3).map(function (u) {
        var diff = Math.round((u.price - mid) / mid * 100);
        return '<a class="val-cmp" href="used-detail.html?id=' + u.id + '">' +
          '<h5>' + esc(u.title) + '</h5><div class="p">' + money(u.price) + '</div>' +
          '<div class="m">' + u.year + ' 年 · ' + u.mileage + ' 万公里 · ' + u.city + '</div>' +
          '<div class="diff">较估值 ' + (diff >= 0 ? '+' : '') + diff + '%</div></a>';
      }).join('');
    }
    $('#valCalc').addEventListener('click', runValuation);
    runValuation();

    /* ---------- 车贷计算 ---------- */
    var method = 'equal', loanRows = [], loanInfo = null;
    $('#loanMethods').addEventListener('click', function (e) {
      var b = e.target.closest('[data-method]');
      if (!b) return;
      method = b.dataset.method;
      $$('#loanMethods .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
      if (loanInfo) runLoan();
    });
    function runLoan() {
      var price = Number($('#loanPrice').value);
      var down = Number($('#loanDown').value);
      var rate = Number($('#loanRate').value);
      var n = Number($('#loanTerm').value);
      if (!isFinite(price) || price <= 0) { toast('请输入正确的车价'); return; }
      if (!isFinite(down) || down < 0 || down >= 100) { toast('首付比例需在 0% 到 99% 之间'); return; }
      if (!isFinite(rate) || rate < 0) { toast('请输入正确的年利率'); return; }
      var P = price * (1 - down / 100);
      if (P <= 0) { toast('贷款金额不能为 0'); return; }
      var r = rate / 100 / 12;
      var firstPay = 0, fixedPay = 0, decrement = 0, remain = P;
      loanRows = [];
      if (method === 'equal') {
        fixedPay = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
        for (var i = 1; i <= n; i++) {
          var interest = remain * r;
          var principal = i === n ? remain : fixedPay - interest;
          var pay = principal + interest;
          remain = Math.max(0, remain - principal);
          loanRows.push([i, principal, interest, pay, remain]);
        }
        firstPay = fixedPay;
      } else {
        var pp = P / n;
        decrement = pp * r;
        for (var j = 1; j <= n; j++) {
          var it = remain * r;
          var py = pp + it;
          remain = Math.max(0, remain - pp);
          loanRows.push([j, pp, it, py, remain]);
        }
        firstPay = loanRows[0][3];
      }
      var totalInterest = loanRows.reduce(function (s, row) { return s + row[2]; }, 0);
      loanInfo = { price: price, down: price * down / 100, P: P, n: n, r: r };
      $('#loanResult').innerHTML =
        '<div class="loan-hero"><div><div class="lab">月供' + (method === 'principal' ? '（首月）' : '') + '</div>' +
        '<div class="big">' + yuan(firstPay) + '<small> 元</small></div>' +
        '<div class="lab">' + (method === 'principal' ? '每月递减约 ' + yuan(decrement) + ' 元' : '每月还款金额固定') + '</div></div>' +
        '<div><div class="lab">贷款金额</div><div class="big" style="color:var(--ink)">' + P.toFixed(2) + '<small> 万元</small></div>' +
        '<div class="lab">' + n + ' 期 · 年利率 ' + rate.toFixed(2) + '%</div></div></div>' +
        '<div class="loan-stats">' +
        '<div class="loan-stat"><b>' + (price * down / 100).toFixed(2) + ' 万</b><span>首付金额</span></div>' +
        '<div class="loan-stat"><b>' + totalInterest.toFixed(2) + ' 万</b><span>支付利息</span></div>' +
        '<div class="loan-stat"><b>' + (price + totalInterest).toFixed(2) + ' 万</b><span>总支出（含首付）</span></div></div>' +
        '<div class="loan-note">试算不含手续费、保险费、保证金与提前还款费用，实际月供以贷款合同为准。</div>';
      $('#scheduleMeta').textContent = '共 ' + n + ' 期 · 当前显示前 12 期';
      $('#scheduleToggle').style.display = n <= 12 ? 'none' : '';
      $('#scheduleToggle').textContent = '展开全部期数';
      $('#scheduleToggle').dataset.expanded = '';
      $('#loanSchedulePanel').style.display = '';
      renderSchedule(false);
    }
    function renderSchedule(all) {
      var rows = all ? loanRows : loanRows.slice(0, 12);
      $('#loanSchedule').innerHTML =
        '<thead><tr><th>期数</th><th>本金</th><th>利息</th><th>月供</th><th>剩余本金</th></tr></thead><tbody>' +
        rows.map(function (row) {
          return '<tr><td>' + row[0] + '</td><td>' + yuan(row[1]) + '</td><td>' + yuan(row[2]) +
            '</td><td>' + yuan(row[3]) + '</td><td>' + row[4].toFixed(2) + ' 万</td></tr>';
        }).join('') + '</tbody>';
      $('#scheduleMeta').textContent = '共 ' + loanRows.length + ' 期 · ' + (all ? '已展开全部' : '当前显示前 12 期');
    }
    $('#loanCalc').addEventListener('click', runLoan);
    $('#scheduleToggle').addEventListener('click', function () {
      var expanded = this.dataset.expanded === '1';
      this.dataset.expanded = expanded ? '' : '1';
      this.textContent = expanded ? '展开全部期数' : '收起';
      renderSchedule(!expanded);
    });
    runLoan();

    /* ---------- VIN 解析 ---------- */
    var VIN_W = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
    var VIN_V = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9, S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9 };
    var VIN_YEARS = 'ABCDEFGHJKLMNPRSTVWXY123456789';
    var WMI = {
      LSV: '上汽大众', LFV: '一汽-大众', LS5: '上汽通用', LZW: '上汽通用五菱',
      LHG: '广汽本田', LHQ: '东风本田', LFM: '一汽丰田', LVG: '广汽丰田',
      LBV: '华晨宝马', LE4: '北京奔驰', LGW: '长城汽车', L6T: '吉利汽车',
      LGB: '东风日产', LNP: '奇瑞汽车', LJ8: '江淮汽车',
      '1HG': '本田（北美）', '5YJ': '特斯拉', WAU: '奥迪', WBA: '宝马',
      WDB: '梅赛德斯-奔驰', WP1: '保时捷', WVW: '大众（德国）',
      ZFF: '法拉利', ZHW: '兰博基尼', SAL: '路虎'
    };
    function vinCheck(v) {
      var sum = 0;
      for (var i = 0; i < 17; i++) {
        var c = v.charAt(i);
        var val = c >= '0' && c <= '9' ? Number(c) : VIN_V[c];
        if (val === undefined) return null;
        sum += val * VIN_W[i];
      }
      var m = sum % 11;
      return m === 10 ? 'X' : String(m);
    }
    function vinYear(code) {
      var i = VIN_YEARS.indexOf(code);
      if (i < 0) return null;
      var y = 2010 + i;
      while (y > NOW + 1) y -= 30;
      return y;
    }
    function runVin() {
      var v = $('#vinInput').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (v.length !== 17) { toast('车架号需为 17 位字母或数字'); return; }
      if (/[IOQ]/.test(v)) { toast('车架号不能包含字母 I、O、Q'); return; }
      var expect = vinCheck(v);
      if (expect === null) { toast('车架号包含无效字符'); return; }
      var ok = v.charAt(8) === expect;
      var maker = WMI[v.slice(0, 3)] || '未收录 · 需查询官方 WMI 库';
      var year = vinYear(v.charAt(9));
      var plant = v.charAt(10);
      $('#vinResult').innerHTML =
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">' +
        '<span class="vin-status ' + (ok ? 'ok' : 'bad') + '">' + (ok ? '校验通过' : '校验位不正确') + '</span>' +
        '<span style="font-size:12px;color:var(--ink-3)">' + (ok ? '第 9 位校验码与车架号一致' : '第 9 位应为 <b>' + expect + '</b>') + '</span></div>' +
        '<div class="vin-code">' + esc(v) + '</div>' +
        '<div class="vin-summary">' +
        '<div class="vin-item"><span>制造厂商（WMI）</span><b style="font-size:14px">' + esc(maker) + '</b></div>' +
        '<div class="vin-item"><span>车型年份（第 10 位 ' + esc(v.charAt(9)) + '）</span><b>' + (year ? year + ' 年' : '无法识别') + '</b></div>' +
        '<div class="vin-item"><span>装配工厂（第 11 位）</span><b>' + esc(plant) + '</b></div>' +
        '<div class="vin-item"><span>生产序列号</span><b>' + esc(v.slice(11)) + '</b></div></div>' +
        '<div class="val-note">年份按 30 年循环规则推算，可能与实际出厂日期相差一年；厂商对照表仅覆盖常见品牌。</div>';
      var labels = ['WMI', 'WMI', 'WMI', '车辆特征', '车辆特征', '车辆特征', '车辆特征', '车辆特征', '校验位', '年份码', '工厂码', '序列号', '序列号', '序列号', '序列号', '序列号', '序列号'];
      $('#vinDetailPanel').style.display = '';
      $('#vinCells').innerHTML = v.split('').map(function (c, i) {
        return '<div class="vin-cell' + (i === 8 ? ' hl' : '') + '"><b>' + c + '</b><span>' + (i + 1) + ' · ' + labels[i] + '</span></div>';
      }).join('');
    }
    $('#vinParse').addEventListener('click', runVin);
    $('#vinDemo').addEventListener('click', function () {
      var base = 'LSVAA4188M2000001';
      $('#vinInput').value = base.slice(0, 8) + vinCheck(base) + base.slice(9);
      toast('已填入示例车架号，校验位已自动计算');
    });

    /* ---------- 保值率排行 ---------- */
    function retention(m) {
      var base = ageF(3) * brandF(m.brand) * energyF(m.energy) * (m.level === 'SUV' ? 1.02 : 1);
      var vals = [];
      AH.usedCars.forEach(function (u) {
        if (u.modelId !== m.id) return;
        var a = NOW - u.year;
        if (a < 2 || a > 5) return;
        var yearly = Math.pow(clamp(u.price / u.newPrice, .2, 1.2), 1 / a);
        vals.push(Math.pow(yearly, 3));
      });
      if (vals.length) {
        var avg = vals.reduce(function (s, x) { return s + x; }, 0) / vals.length;
        base = base * .7 + clamp(avg, .3, .9) * .3;
      }
      return clamp(base, .3, .9);
    }
    var retList = AH.models.map(function (m) { return { m: m, rate: retention(m) }; })
      .sort(function (a, b) { return b.rate - a.rate; }).slice(0, 12);
    $('#retList').innerHTML = retList.map(function (x, i) {
      var b = AH.getBrand ? AH.getBrand(x.m.brand) : null;
      var bname = b ? b.name : '';
      return '<div class="ret-row" data-model="' + x.m.id + '">' +
        '<span class="ret-rank">' + (i + 1) + '</span>' +
        '<div class="ret-name">' + esc(x.m.name) + '<small>' + esc(bname) + '</small></div>' +
        '<div class="ret-bar"><i style="width:' + (x.rate / .9 * 100).toFixed(1) + '%"></i></div>' +
        '<span class="ret-val">' + (x.rate * 100).toFixed(0) + '%</span></div>';
    }).join('');
    $('#retList').addEventListener('click', function (e) {
      var row = e.target.closest('[data-model]');
      if (!row) return;
      location.href = 'tools.html?tab=value&model=' + row.dataset.model + '&year=' + (NOW - 3) + '&mileage=4.5';
    });
  }

  /* ---------------- 技术社区 ---------------- */
  var PALETTE = ['#25489b', '#b12b28', '#0a6c74', '#5b3cc4', '#8a6d3b', '#0166b5', '#c8102e'];
  function communityPosts() {
    var arr = store.get('ah_community_posts', []);
    return Array.isArray(arr) ? arr : [];
  }
  function communityReplies() {
    var arr = store.get('ah_community_replies', []);
    return Array.isArray(arr) ? arr : [];
  }
  function likedTopics() {
    var arr = store.get('ah_community_likes', []);
    return Array.isArray(arr) ? arr : [];
  }
  function nowStamp() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' +
      String(d.getMinutes()).padStart(2, '0');
  }
  function allTopics() { return communityPosts().concat(AH.topics); }
  function topicReplyCount(t) {
    return (t.replies || 0) + communityReplies().filter(function (r) { return r.topicId === t.id; }).length;
  }
  function topicLikeCount(t) {
    return (t.likes || 0) + (likedTopics().indexOf(t.id) >= 0 ? 1 : 0);
  }
  function topicCard(t) {
    var rc = topicReplyCount(t), lc = topicLikeCount(t);
    var badges = (t.sticky ? '<span class="badge-sticky">置顶</span>' : '') +
      (t.featured ? '<span class="badge-featured">精华</span>' : '');
    return '<a class="topic-item" href="topic.html?id=' + t.id + '">' +
      '<span class="topic-avatar" style="background:' + (t.color || '#25489b') + '">' + esc(String(t.author).charAt(0)) + '</span>' +
      '<div class="topic-body"><h3>' + badges + '<span class="topic-cat">' + esc(t.cat) + '</span>' + esc(t.title) + '</h3>' +
      '<div class="topic-summary">' + esc(t.summary || '') + '</div>' +
      '<div class="topic-meta"><span>' + esc(t.author) + '</span><span>' + esc(t.date) + '</span><span>' +
      Number(t.views || 0).toLocaleString() + ' 浏览</span></div></div>' +
      '<div class="topic-stat"><b>' + rc + '</b>回复<b>' + lc + '</b>点赞</div></a>';
  }

  function initCommunity() {
    var qs = new URLSearchParams(location.search);
    var cat = qs.get('cat') || '全部';
    var sort = 'latest', keyword = '';
    var cats = ['全部'].concat(AH.topicCats);

    $('#cmCats').innerHTML = cats.map(function (c) {
      return '<button class="chip' + (c === cat ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
    $('#cmSorts').innerHTML = [['latest', '最新'], ['hot', '热门'], ['featured', '精华']].map(function (s) {
      return '<button class="' + (s[0] === sort ? 'on' : '') + '" data-sort="' + s[0] + '">' + s[1] + '</button>';
    }).join('');
    $('#poCat').innerHTML = AH.topicCats.map(function (c) {
      return '<option>' + esc(c) + '</option>';
    }).join('');

    function render() {
      var list = allTopics().filter(function (t) {
        if (cat !== '全部' && t.cat !== cat) return false;
        if (keyword && (t.title + t.summary + t.author).toLowerCase().indexOf(keyword.toLowerCase()) < 0) return false;
        return true;
      });
      if (sort === 'featured') {
        list = list.filter(function (t) { return t.featured; });
      }
      list.sort(function (a, b) {
        if (sort === 'hot') {
          return (Number(b.views || 0) + topicLikeCount(b) * 30 + topicReplyCount(b) * 12) -
            (Number(a.views || 0) + topicLikeCount(a) * 30 + topicReplyCount(a) * 12);
        }
        if (sort === 'featured') return topicLikeCount(b) - topicLikeCount(a);
        return String(b.date).localeCompare(String(a.date));
      });
      if (sort === 'latest') {
        list.sort(function (a, b) {
          var pa = a.user ? 2 : (a.sticky ? 1 : 0);
          var pb = b.user ? 2 : (b.sticky ? 1 : 0);
          return pb - pa;
        });
      }
      $('#cmCount').textContent = '共 ' + list.length + ' 个话题' + (keyword ? ' · 关键词「' + keyword + '」' : '');
      $('#cmTopics').innerHTML = list.length
        ? list.map(topicCard).join('')
        : '<div class="panel"><div class="result-empty"><p>没有符合条件的话题，换个分类或关键词试试</p></div></div>';
    }

    $('#cmCats').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]');
      if (!b) return;
      cat = b.dataset.cat;
      $$('#cmCats .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
      render();
    });
    $('#cmSorts').addEventListener('click', function (e) {
      var b = e.target.closest('[data-sort]');
      if (!b) return;
      sort = b.dataset.sort;
      $$('#cmSorts button').forEach(function (x) { x.classList.toggle('on', x === b); });
      render();
    });
    $('#cmSearch').addEventListener('input', function () { keyword = this.value.trim(); render(); });

    var all = allTopics();
    var replyTotal = AH.replies.length + communityReplies().length;
    var researcherCount = {};
    all.forEach(function (t) { researcherCount[t.author] = (researcherCount[t.author] || 0) + 2; });
    AH.replies.concat(communityReplies()).forEach(function (r) { researcherCount[r.author] = (researcherCount[r.author] || 0) + 1; });
    $('#cmStats').innerHTML = '<div class="stat-grid">' +
      '<div><b>' + all.length + '</b><span>讨论话题</span></div>' +
      '<div><b>' + replyTotal + '</b><span>技术回复</span></div>' +
      '<div><b>' + Object.keys(researcherCount).length + '</b><span>研究者</span></div>' +
      '<div><b>' + AH.researches.length + '</b><span>技术档案</span></div></div>';
    $('#cmHot').innerHTML = AH.topics.slice().sort(function (a, b) { return b.views - a.views; }).slice(0, 6)
      .map(function (t, i) {
        return '<a href="topic.html?id=' + t.id + '"><span class="num">' + (i + 1) + '</span><span>' +
          esc(t.title) + '</span><span>' + (t.views / 10000).toFixed(1) + ' 万</span></a>';
      }).join('');
    var active = Object.keys(researcherCount).map(function (name) { return { name: name, n: researcherCount[name] }; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
    $('#cmActive').innerHTML = active.map(function (x, i) {
      return '<div class="comm-rank"><a href="javascript:;" data-author="' + esc(x.name) + '">' +
        '<span class="dot" style="background:' + PALETTE[i % PALETTE.length] + '"></span>' +
        '<span class="who">' + esc(x.name) + '</span><span>' + x.n + ' 次参与</span></a></div>';
    }).join('');
    $('#cmActive').addEventListener('click', function (e) {
      var a = e.target.closest('[data-author]');
      if (!a) return;
      keyword = a.dataset.author;
      $('#cmSearch').value = keyword;
      render();
    });

    $('#cmPostBtn').addEventListener('click', function () { $('#cmPostMask').classList.add('show'); });
    $('#cmPostMask').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('show'); });
    $('#cmPostForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var title = $('#poTitle').value.trim();
      var body = $('#poBody').value.trim();
      var author = $('#poAuthor').value.trim();
      if (!title || !body) { toast('请填写标题和正文'); return; }
      var summary = $('#poSummary').value.trim() || body.slice(0, 64) + (body.length > 64 ? '…' : '');
      var posts = communityPosts();
      posts.unshift({
        id: 'my' + Date.now(), cat: $('#poCat').value, title: title, author: author || '匿名车友',
        color: PALETTE[posts.length % PALETTE.length], date: nowStamp(), views: 1, likes: 0, replies: 0,
        summary: summary, body: body.split(/\n+/).filter(Boolean), tags: [], user: true
      });
      store.set('ah_community_posts', posts);
      this.reset();
      $('#cmPostMask').classList.remove('show');
      cat = '全部'; keyword = ''; sort = 'latest';
      $('#cmSearch').value = '';
      $$('#cmCats .chip').forEach(function (x) { x.classList.toggle('on', x.dataset.cat === '全部'); });
      $$('#cmSorts button').forEach(function (x) { x.classList.toggle('on', x.dataset.sort === 'latest'); });
      render();
      toast('话题已发布，保存在当前浏览器');
    });
    render();
  }

  function initTopic() {
    var id = new URLSearchParams(location.search).get('id');
    var t = allTopics().filter(function (x) { return x.id === id; })[0];
    if (!t) {
      $('#tpPost').innerHTML = '<div class="panel-body"><div class="result-empty"><p>话题不存在或已被删除</p>' +
        '<a class="btn btn-ghost" href="community.html">返回讨论广场</a></div></div>';
      $('#tpReplies').innerHTML = '';
      return;
    }
    var refHtml = '';
    if (t.refId) {
      var href = AH.getClassic(t.refId) ? 'legend.html?type=classic&id=' + t.refId
        : AH.getSuper(t.refId) ? 'legend.html?type=super&id=' + t.refId
          : AH.getUsed(t.refId) ? 'used-detail.html?id=' + t.refId : '';
      if (href) {
        var refName = AH.getLegend(t.refId) ? AH.getLegend(t.refId).name
          : AH.getUsed(t.refId) ? AH.getUsed(t.refId).title : '相关车型';
        refHtml = '<a class="tp-ref" href="' + href + '">查看相关藏品：' + esc(refName) + ' →</a>';
      }
    }
    $('#tpPost').innerHTML = '<div class="panel-body">' +
      '<div class="tp-cat">' + esc(t.cat) + '</div><h1 class="tp-title">' + esc(t.title) + '</h1>' +
      '<div class="tp-meta"><span class="who">' + esc(t.author) + '</span><span>' + esc(t.date) + '</span>' +
      '<span>' + Number(t.views || 0).toLocaleString() + ' 浏览</span></div>' +
      '<div class="tp-body">' + (t.body || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
      ((t.tags && t.tags.length) ? '<div class="tp-tags">' + t.tags.map(function (tag) {
        return '<a href="community.html?cat=' + encodeURIComponent(tag) + '">#' + esc(tag) + '</a>';
      }).join('') + '</div>' : '') + refHtml +
      '<div class="tp-actions"><button class="btn btn-ghost like-btn" id="tpLike"></button>' +
      '<a class="btn btn-ghost" href="community.html">返回广场</a></div></div>';
    function renderLike() {
      var on = likedTopics().indexOf(t.id) >= 0;
      var btn = $('#tpLike');
      btn.classList.toggle('on', on);
      btn.textContent = (on ? '♥ 已认可 ' : '♡ 有帮助 ') + topicLikeCount(t);
    }
    $('#tpLike').addEventListener('click', function () {
      var likes = likedTopics();
      var i = likes.indexOf(t.id);
      if (i >= 0) { likes.splice(i, 1); toast('已取消认可'); } else { likes.push(t.id); toast('已标记为有帮助'); }
      store.set('ah_community_likes', likes);
      renderLike();
    });
    renderLike();

    function renderReplies() {
      var list = AH.getReplies(t.id).concat(communityReplies().filter(function (r) { return r.topicId === t.id; }));
      $('#tpReplyCount').textContent = '· ' + topicReplyCount(t) + ' 条';
      $('#tpReplies').innerHTML = list.length ? list.map(function (r, i) {
        return '<div class="reply-item"><span class="reply-avatar" style="background:' + (r.color || '#25489b') + '">' +
          esc(String(r.author).charAt(0)) + '</span><div><div class="reply-head">' + esc(r.author) +
          '<span class="floor">' + (i + 1) + ' 楼</span><span class="date">' + esc(r.date) + '</span></div>' +
          '<div class="reply-content">' + esc(r.content) + '</div>' +
          '<button class="reply-like" data-rid="' + esc(r.id) + '">♡ 赞同 ' + (r.likes || 0) + '</button></div></div>';
      }).join('') : '<div class="result-empty"><p>还没有回复，来发表第一条看法</p></div>';
    }
    renderReplies();
    var likedR = store.get('ah_community_reply_likes', []);
    if (!Array.isArray(likedR)) likedR = [];
    $('#tpReplies').addEventListener('click', function (e) {
      var b = e.target.closest('[data-rid]');
      if (!b) return;
      var rid = b.dataset.rid, i = likedR.indexOf(rid), on = i >= 0;
      if (on) likedR.splice(i, 1); else likedR.push(rid);
      store.set('ah_community_reply_likes', likedR);
      var base = 0;
      AH.replies.concat(communityReplies()).forEach(function (r) { if (r.id === rid) base = r.likes || 0; });
      b.classList.toggle('on', on);
      b.textContent = (on ? '♡ 赞同 ' : '♥ 已赞同 ') + (base + (on ? 0 : 1));
    });
    $('#tpReplyForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var content = $('#rpContent').value.trim();
      if (!content) { toast('请填写回复内容'); return; }
      var replies = communityReplies();
      replies.push({
        id: 'myr' + Date.now(), topicId: t.id, author: $('#rpName').value.trim() || '匿名车友',
        color: PALETTE[replies.length % PALETTE.length], date: nowStamp(), content: content, likes: 0
      });
      store.set('ah_community_replies', replies);
      $('#rpContent').value = '';
      renderReplies();
      toast('回复已发表');
    });

    var rel = AH.topics.filter(function (x) { return x.id !== t.id && (x.cat === t.cat || x.featured); }).slice(0, 6);
    $('#tpRelated').innerHTML = rel.map(function (x) {
      return '<a href="topic.html?id=' + x.id + '"><span class="num">·</span><span>' + esc(x.title) + '</span></a>';
    }).join('');
    $('#tpStats').innerHTML = '<div class="stat-grid">' +
      '<div><b>' + Number(t.views || 0).toLocaleString() + '</b><span>浏览</span></div>' +
      '<div><b>' + topicLikeCount(t) + '</b><span>认可</span></div>' +
      '<div><b>' + topicReplyCount(t) + '</b><span>回复</span></div>' +
      '<div><b>' + esc(String(t.date).slice(0, 4)) + '</b><span>发布年份</span></div></div>';
  }

  function initResearch() {
    var qs = new URLSearchParams(location.search);
    function uniq(arr) { return arr.filter(function (x, i) { return arr.indexOf(x) === i; }); }
    var types = ['全部'].concat(uniq(AH.researches.map(function (r) { return r.type; })));
    var eras = ['全部'].concat(uniq(AH.researches.map(function (r) { return r.era; })));
    var countries = ['全部'].concat(uniq(AH.researches.map(function (r) { return r.country; })));
    var state = {
      type: types.indexOf(qs.get('type')) >= 0 ? qs.get('type') : '全部',
      era: eras.indexOf(qs.get('era')) >= 0 ? qs.get('era') : '全部',
      country: countries.indexOf(qs.get('country')) >= 0 ? qs.get('country') : '全部'
    };
    var keyword = '';
    function chips(host, list, key) {
      $(host).innerHTML = list.map(function (v) {
        return '<button class="chip' + (v === state[key] ? ' on' : '') + '" data-val="' + esc(v) + '">' + esc(v) + '</button>';
      }).join('');
      $(host).addEventListener('click', function (e) {
        var b = e.target.closest('[data-val]');
        if (!b) return;
        state[key] = b.dataset.val;
        $$(host + ' .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
        render();
      });
    }
    chips('#rsTypes', types, 'type');
    chips('#rsEras', eras, 'era');
    chips('#rsCountries', countries, 'country');

    function render() {
      var list = AH.researches.filter(function (r) {
        if (state.type !== '全部' && r.type !== state.type) return false;
        if (state.era !== '全部' && r.era !== state.era) return false;
        if (state.country !== '全部' && r.country !== state.country) return false;
        if (keyword && (r.title + r.summary + r.points.join('')).toLowerCase().indexOf(keyword.toLowerCase()) < 0) return false;
        return true;
      });
      $('#rsCount').textContent = '共 ' + list.length + ' 篇专题';
      $('#rsGrid').innerHTML = list.length ? list.map(function (r) {
        return '<article class="research-card" data-res="' + r.id + '">' +
          '<div class="research-cover" style="background:' + r.cover + '"><span>' + esc(r.type) + '</span>' +
          '<b class="cover-era">' + esc(r.era) + '</b></div>' +
          '<div class="body"><h4>' + esc(r.title) + '</h4><p>' + esc(r.summary) + '</p>' +
          '<div class="research-meta"><span>' + esc(r.era) + ' · ' + esc(r.country) + '</span><span>' +
          (r.read / 10000).toFixed(1) + ' 万阅读</span></div></div></article>';
      }).join('') : '<div class="panel" style="grid-column:1/-1"><div class="result-empty"><p>没有符合条件的专题，试试重置筛选</p></div></div>';
    }
    $('#rsSearch').addEventListener('input', function () { keyword = this.value.trim(); render(); });
    $('#rsGrid').addEventListener('click', function (e) {
      var card = e.target.closest('[data-res]');
      if (!card) return;
      var r = AH.getResearch(card.dataset.res);
      $('#rsTitle').textContent = r.title;
      $('#rsDetail').innerHTML =
        '<div class="rs-meta-line">' + esc(r.type) + ' · ' + esc(r.era) + ' · ' + esc(r.country) +
        ' · ' + esc(r.author) + ' · ' + esc(r.date) + '</div>' +
        '<div class="research-cover" style="background:' + r.cover + ';height:130px;border-radius:10px"></div>' +
        '<div class="rs-body"><p>' + esc(r.summary) + '</p></div>' +
        '<ul class="rs-points">' + r.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
        '<div class="rs-body">' + r.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>';
      $('#rsMask').classList.add('show');
    });
    $('#rsMask').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('show'); });
    render();
  }

  /* ---------------- 启动 ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    renderHeader();
    renderFooter();

    if (page === 'home') { initHome(); initDiscovery(); }
    if (page === 'cars') initCars();
    if (page === 'car') initCar();
    if (page === 'news') initNews();
    if (page === 'article') initArticle();
    if (page === 'classic') initLegendList(false);
    if (page === 'supercar') initLegendList(true);
    if (page === 'legend') initLegendDetail();
    if (page === 'used') initUsed();
    if (page === 'used-detail') initUsedDetail();
    if (page === 'tools') initTools();
    if (page === 'community') initCommunity();
    if (page === 'topic') initTopic();
    if (page === 'research') initResearch();

    /* 全局事件委托：收藏 / 对比 / 弹窗关闭 */
    document.addEventListener('click', function (e) {
      var closeBtn = e.target.closest('[data-close]');
      if (closeBtn) {
        var mk = closeBtn.closest('.modal-mask');
        if (mk) mk.classList.remove('show');
        return;
      }
      var fav = e.target.closest('.fav');
      if (fav) { e.preventDefault(); toggleFav(fav.dataset.id); return; }
      var cmpb = e.target.closest('[data-cmp]');
      if (cmpb) { e.preventDefault(); toggleCompare(cmpb.dataset.cmp); return; }
      var rm = e.target.closest('[data-rm]');
      if (rm) { e.preventDefault(); toggleCompare(rm.dataset.rm); }
    });

    if (page === 'home' || page === 'car') {
      var mask = $('#cmpMask');
      if (mask) {
        $('#cmpGo') && $('#cmpGo').addEventListener('click', openCompare);
        mask.addEventListener('click', function (e) { if (e.target === this) this.classList.remove('show'); });
      }
      renderCompareBar();
    }
  });
})();
