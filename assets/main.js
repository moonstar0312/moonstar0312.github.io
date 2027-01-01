(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ── Theme toggle ─────────────────────── */
  var themeBtns = $$('.theme-toggle');
  var applyTheme = function (theme, persist) {
    var t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', t === 'dark' ? '#111317' : '#ffffff');
    themeBtns.forEach(function (btn) {
      var ico = btn.querySelector('.theme-toggle-icon');
      if (ico) ico.textContent = t === 'dark' ? '☀️' : '🌙';
      btn.setAttribute('aria-label', t === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
      btn.setAttribute('title', t === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
    });
    if (persist) {
      try { localStorage.setItem('soda-theme', t); } catch (e) {}
    }
  };
  applyTheme(document.documentElement.getAttribute('data-theme') || 'light', false);
  themeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      applyTheme(cur === 'dark' ? 'light' : 'dark', true);
    });
  });

  /* ── Mobile drawer ────────────────────── */
  var sidebar = $('#sidebar');
  var sideOverlay = $('#side-overlay');
  var menuBtn = $('#menu-btn');
  var sideClose = $('#side-close');
  var openDrawer = function () {
    if (!sidebar) return;
    document.body.classList.add('drawer-open');
    if (sideOverlay) sideOverlay.hidden = false;
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
  };
  var closeDrawer = function () {
    document.body.classList.remove('drawer-open');
    if (sideOverlay) sideOverlay.hidden = true;
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  };
  if (menuBtn) menuBtn.addEventListener('click', openDrawer);
  if (sideClose) sideClose.addEventListener('click', closeDrawer);
  if (sideOverlay) sideOverlay.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && document.body.classList.contains('drawer-open')) closeDrawer();
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1023 && document.body.classList.contains('drawer-open')) closeDrawer();
  });

  /* ── Icon helpers ─────────────────────── */
  var ARROW_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>';
  var attachScrollHint = function (wrap, bar, hint) {
    if (!wrap || !bar || !hint) return function () {};
    var sync = function () {
      var canScroll = bar.scrollWidth > bar.clientWidth + 4;
      var atEnd = bar.scrollLeft + bar.clientWidth >= bar.scrollWidth - 4;
      var show = canScroll && !atEnd;
      wrap.classList.toggle('has-more-right', show);
      hint.hidden = !show;
    };
    bar.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    hint.addEventListener('click', function () {
      bar.scrollBy({ left: 160, behavior: 'smooth' });
    });
    sync();
    return sync;
  };

  /* ── Sidebar: food accordion ──────────── */
  var foodAcc = $('#food-acc');
  var foodSub = $('#food-sub');
  var setFoodSub = function (open) {
    if (!foodAcc || !foodSub) return;
    foodSub.hidden = !open;
    foodAcc.setAttribute('aria-expanded', open ? 'true' : 'false');
    foodAcc.textContent = open ? '∨' : '›';
  };
  if (foodAcc && foodSub) {
    foodAcc.addEventListener('click', function () {
      setFoodSub(foodSub.hidden);
    });
  }

  /* ── Sidebar: kids accordion ──────────── */
  var kidsAcc = $('#kids-acc');
  var kidsSub = $('#kids-sub');
  var setKidsSub = function (open) {
    if (!kidsAcc || !kidsSub) return;
    kidsSub.hidden = !open;
    kidsAcc.setAttribute('aria-expanded', open ? 'true' : 'false');
    kidsAcc.textContent = open ? '∨' : '›';
  };
  if (kidsAcc && kidsSub) {
    kidsAcc.addEventListener('click', function () {
      setKidsSub(kidsSub.hidden);
    });
  }

  /* ── Sidebar: food province (시·도) accordion ── */
  $$('.side-prov-acc').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var list = document.getElementById(btn.getAttribute('aria-controls'));
      if (!list) return;
      var open = list.hidden;
      list.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? '∨' : '›';
    });
  });

  /* ── Index list: filters + pagination ─── */
  var isHome = document.body.classList.contains('is-home');
  var isGroup = document.body.classList.contains('is-group');
  var isFoodGroup = document.body.classList.contains('is-group-food');
  var isKidsGroup = document.body.classList.contains('is-group-kids');
  var groupScopeEl = $('[data-group-scope]');
  var CAT_NAMES = { savings: '생활 절약·지원금', car: '차량관리', kids: '육아정보', food: '맛집공유', health: '운동·건강' };
  var KIDS_SUBS = ['놀 곳·체험', '구경·관람', '겨울 스포츠'];
  var PER = 15;
  var state = {
    cat: isHome ? 'all' : (groupScopeEl ? groupScopeEl.getAttribute('data-group-scope') : 'all'),
    sido: null,
    sigungu: null,
    sub: null,
    page: 1
  };

  var rowsRoot = $('#idx-rows');
  var rows = rowsRoot ? $$('.idx-row', rowsRoot) : [];
  var pagerEl = $('#pager');
  var pagerCountEl = $('#pager-count');
  var filterBtns = $$('.filter-btn[data-filter]');
  var filterBarWrap = $('#filter-bar-wrap');
  var filterBar = $('#filter-bar');
  var filterHint = $('#filter-scroll-hint');
  var regionFilters = $('#region-filters');
  var kidsFilters = $('#kids-filters');
  var kidsWrap = $('#kids-bar-wrap');
  var kidsBar = $('#kids-bar');
  var kidsHint = $('#kids-hint');
  var sidoWrap = $('#food-sido-wrap');
  var sidoBar = $('#food-sido-bar');
  var sidoHint = $('#food-sido-hint');
  var sigunguWrap = $('#food-sigungu-wrap');
  var sigunguBar = $('#food-sigungu-bar');
  var sigunguHint = $('#food-sigungu-hint');

  var syncFbHint = attachScrollHint(filterBarWrap, filterBar, filterHint);
  var syncSidoHint = attachScrollHint(sidoWrap, sidoBar, sidoHint);
  var syncSigunguHint = attachScrollHint(sigunguWrap, sigunguBar, sigunguHint);
  var syncKidsHint = attachScrollHint(kidsWrap, kidsBar, kidsHint);

  /* Food region data from rows */
  var foodRows = rows.filter(function (r) { return r.hasAttribute('data-sido'); });
  var sidoCounts = {};
  var sigunguMap = {};
  foodRows.forEach(function (r) {
    var sido = r.getAttribute('data-sido') || '';
    var sigungu = r.getAttribute('data-sigungu') || '';
    if (!sido) return;
    sidoCounts[sido] = (sidoCounts[sido] || 0) + 1;
    if (sigungu) {
      if (!sigunguMap[sido]) sigunguMap[sido] = {};
      sigunguMap[sido][sigungu] = (sigunguMap[sido][sigungu] || 0) + 1;
    }
  });
  var SIDO_ORDER = ['서울', '서울특별시', '인천', '인천광역시', '경기', '경기도', '강원', '강원특별자치도', '충북', '충청북도', '충남', '충청남도', '세종', '세종특별자치시', '대전', '대전광역시', '전북', '전북특별자치도', '광주', '광주광역시', '전남', '전라남도', '경북', '경상북도', '대구', '대구광역시', '울산', '울산광역시', '경남', '경상남도', '부산', '부산광역시', '제주', '제주특별자치도'];
  var sidoNames = Object.keys(sidoCounts).sort(function (a, b) {
    var ia = SIDO_ORDER.indexOf(a);
    var ib = SIDO_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b, 'ko');
  });

  var makeSubBtn = function (label, active, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sub-filter-btn' + (active ? ' is-active' : '');
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  };

  /* Kids sub-category data from rows */
  var kidsRows = rows.filter(function (r) { return r.getAttribute('data-group') === 'kids'; });
  var kidsCounts = {};
  kidsRows.forEach(function (r) {
    var sub = r.getAttribute('data-sub') || '';
    if (sub) kidsCounts[sub] = (kidsCounts[sub] || 0) + 1;
  });
  var renderKids = function () {
    if (!kidsBar) return;
    kidsBar.innerHTML = '';
    kidsBar.appendChild(makeSubBtn('전체 (' + kidsRows.length + ')', state.sub === null, function () {
      state.sub = null; state.page = 1;
      applyList(false); renderKids();
    }));
    KIDS_SUBS.forEach(function (name) {
      kidsBar.appendChild(makeSubBtn(name + ' (' + (kidsCounts[name] || 0) + ')', state.sub === name, function () {
        state.sub = name; state.page = 1;
        applyList(false); renderKids();
      }));
    });
    setTimeout(syncKidsHint, 0);
  };
  var showKidsUI = function (on) {
    if (!kidsFilters) return;
    kidsFilters.hidden = !on;
    if (!on) return;
    renderKids();
  };

  var renderSido = function () {
    if (!sidoBar) return;
    sidoBar.innerHTML = '';
    sidoBar.appendChild(makeSubBtn('전체 (' + foodRows.length + ')', state.sido === null, function () {
      state.sido = null; state.sigungu = null; state.page = 1;
      applyList(false); renderSido(); renderSigungu(true);
    }));
    sidoNames.forEach(function (name) {
      sidoBar.appendChild(makeSubBtn(name + ' (' + sidoCounts[name] + ')', state.sido === name, function () {
        state.sido = name; state.sigungu = null; state.page = 1;
        applyList(false); renderSido(); renderSigungu();
      }));
    });
    setTimeout(syncSidoHint, 0);
  };

  var renderSigungu = function (forceHidden) {
    if (!sigunguBar) return;
    sigunguBar.innerHTML = '';
    if (forceHidden || !state.sido) {
      if (sigunguWrap) sigunguWrap.hidden = true;
      sigunguBar.hidden = true;
      return;
    }
    var list = sigunguMap[state.sido] || {};
    var names = Object.keys(list).sort(function (a, b) { return a.localeCompare(b, 'ko'); });
    var total = sidoCounts[state.sido];
    sigunguBar.appendChild(makeSubBtn('전체 (' + total + ')', state.sigungu === null, function () {
      state.sigungu = null; state.page = 1;
      applyList(false); renderSigungu();
    }));
    names.forEach(function (name) {
      sigunguBar.appendChild(makeSubBtn(name + ' (' + list[name] + ')', state.sigungu === name, function () {
        state.sigungu = name; state.page = 1;
        applyList(false); renderSigungu();
      }));
    });
    if (sigunguWrap) sigunguWrap.hidden = false;
    sigunguBar.hidden = false;
    setTimeout(syncSigunguHint, 0);
  };

  var refreshRegion = function () {
    if (!sidoBar) return;
    renderSido();
    renderSigungu(!state.sido);
  };

  var showRegionUI = function (on) {
    if (regionFilters) regionFilters.hidden = !on;
    if (!sidoBar) return;
    if (sidoWrap) sidoWrap.hidden = !on;
    sidoBar.hidden = !on;
    if (!on) {
      if (sigunguWrap) sigunguWrap.hidden = true;
      sigunguBar.hidden = true;
      return;
    }
    refreshRegion();
  };

  var filterLabel = function () {
    var label = state.cat === 'all' ? '전체' : (CAT_NAMES[state.cat] || state.cat);
    if (state.cat === 'food' && state.sido) {
      label += ' · ' + state.sido + (state.sigungu ? ' ' + state.sigungu : '');
    }
    if (state.cat === 'kids' && state.sub) {
      label += ' · ' + state.sub;
    }
    return label;
  };

  var rowMatches = function (r) {
    var g = r.getAttribute('data-group');
    if (state.cat !== 'all' && g !== state.cat) return false;
    if (state.cat === 'food' && state.sido) {
      if (r.getAttribute('data-sido') !== state.sido) return false;
      if (state.sigungu && r.getAttribute('data-sigungu') !== state.sigungu) return false;
    }
    if (state.cat === 'kids' && state.sub) {
      if (r.getAttribute('data-sub') !== state.sub) return false;
    }
    return true;
  };

  var buildPages = function (totalPages, page) {
    var pages = [];
    if (totalPages <= 7) {
      for (var p = 1; p <= totalPages; p++) pages.push(p);
      return pages;
    }
    if (page <= 4) {
      // 1 2 3 4 5 … N
      return [1, 2, 3, 4, 5, '…', totalPages];
    }
    if (page >= totalPages - 3) {
      // 1 … N-4 N-3 N-2 N-1 N
      return [1, '…', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    // 1 … p-1 p p+1 … N
    return [1, '…', page - 1, page, page + 1, '…', totalPages];
  };

  var renderPager = function (totalPages) {
    if (!pagerEl) return;
    pagerEl.innerHTML = '';
    if (totalPages <= 1) return;
    var addBtn = function (label, targetPage, opts) {
      opts = opts || {};
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (opts.cls) b.className = opts.cls;
      if (opts.aria) b.setAttribute('aria-label', opts.aria);
      if (opts.cur) b.setAttribute('aria-current', 'page');
      if (opts.disabled) b.disabled = true;
      if (!opts.disabled && !opts.cur && !opts.gap) {
        b.addEventListener('click', function () {
          state.page = targetPage;
          applyList(true);
        });
      }
      pagerEl.appendChild(b);
    };
    addBtn('‹', state.page - 1, { cls: 'arrow prev', aria: '이전 페이지', disabled: state.page <= 1 });
    buildPages(totalPages, state.page).forEach(function (p) {
      if (p === '…') { addBtn('…', 0, { cls: 'gap', gap: true }); return; }
      addBtn(String(p), p, { cls: p === state.page ? 'cur' : '', cur: p === state.page, aria: p + ' 페이지' });
    });
    addBtn('›', state.page + 1, { cls: 'arrow next', aria: '다음 페이지', disabled: state.page >= totalPages });
  };

  var syncTabs = function () {
    filterBtns.forEach(function (b) {
      var on = b.getAttribute('data-filter') === state.cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };

  var syncSidebar = function () {
    $$('.side-nav a[data-side]').forEach(function (a) {
      a.classList.toggle('on', a.getAttribute('data-side') === state.cat);
    });
    $$('.side-sub a[data-region-link]').forEach(function (a) {
      var on = state.cat === 'food' && a.getAttribute('data-sido') === state.sido && a.getAttribute('data-sigungu') === state.sigungu;
      a.classList.toggle('is-current', on);
    });
    $$('.side-sub a[data-kids-link]').forEach(function (a) {
      var sub = a.getAttribute('data-sub') || null;
      var on = state.cat === 'kids' && sub === (state.sub || null);
      a.classList.toggle('is-current', on);
    });
    if (state.cat === 'kids' && kidsSub && kidsSub.hidden) setKidsSub(true);
    $$('.side-prov').forEach(function (li) {
      var cur = li.querySelector('a[data-region-link].is-current');
      if (!cur) return;
      var list = li.querySelector('.side-sub-nested');
      var btn = li.querySelector('.side-prov-acc');
      if (list && list.hidden) {
        list.hidden = false;
        if (btn) { btn.setAttribute('aria-expanded', 'true'); btn.textContent = '∨'; }
      }
    });
  };

  var applyList = function (scrollToTop) {
    if (!rows.length) return;
    var list = rows.filter(rowMatches);
    var total = list.length;
    var totalPages = Math.max(1, Math.ceil(total / PER));
    if (state.page > totalPages) state.page = totalPages;
    if (state.page < 1) state.page = 1;

    rows.forEach(function (r) { r.hidden = true; });
    var from = (state.page - 1) * PER;
    var to = Math.min(total, from + PER);
    for (var i = from; i < to; i++) list[i].hidden = false;

    renderPager(totalPages);
    if (pagerCountEl) pagerCountEl.textContent = total + ' posts';
    syncTabs();
    syncSidebar();
    if (scrollToTop) {
      var top = $('#idx');
      if (top) {
        var y = top.getBoundingClientRect().top;
        if (y < 0) top.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  var setCategory = function (cat) {
    state.cat = cat;
    state.page = 1;
    if (cat !== 'food') {
      state.sido = null;
      state.sigungu = null;
    }
    if (cat !== 'kids') {
      state.sub = null;
    }
    if (isHome) {
      showRegionUI(cat === 'food');
      showKidsUI(cat === 'kids');
    }
    if (cat === 'food' && foodSub && foodSub.hidden) setFoodSub(true);
    if (cat === 'kids' && kidsSub && kidsSub.hidden) setKidsSub(true);
    applyList(false);
  };

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setCategory(btn.getAttribute('data-filter'));
    });
  });

  /* Sidebar navigation */
  $$('.side-nav a[data-side]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      if (!isHome) return; // group / post pages: navigate normally
      ev.preventDefault();
      setCategory(a.getAttribute('data-side'));
      closeDrawer();
      var top = $('#idx');
      if (top && window.scrollY > top.offsetTop) window.scrollTo({ top: Math.max(0, top.offsetTop - 8), behavior: 'smooth' });
    });
  });
  $$('.side-sub a[data-region-link]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      if (!(isHome || isFoodGroup)) return; // other group pages: navigate to /food/?sido=...
      ev.preventDefault();
      state.cat = 'food';
      state.sido = a.getAttribute('data-sido');
      state.sigungu = a.getAttribute('data-sigungu');
      state.page = 1;
      if (isHome) showRegionUI(true);
      refreshRegion();
      applyList(true);
      closeDrawer();
    });
  });
  $$('.side-sub a[data-kids-link]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      if (!(isHome || isKidsGroup)) return; // other pages: navigate to /kids/?sub=...
      ev.preventDefault();
      state.cat = 'kids';
      state.sub = a.getAttribute('data-sub') || null;
      state.page = 1;
      if (isHome) {
        showRegionUI(false);
        showKidsUI(true);
      }
      renderKids();
      applyList(true);
      closeDrawer();
    });
  });

  /* Init list state */
  if (rows.length) {
    if (isFoodGroup && sidoBar) {
      try {
        var params = new URLSearchParams(window.location.search);
        var qs = params.get('sido');
        var qg = params.get('sigungu');
        if (qs && sidoCounts[qs]) {
          state.sido = qs;
          if (qg && sigunguMap[qs] && sigunguMap[qs][qg]) state.sigungu = qg;
        }
      } catch (e) {}
      refreshRegion();
    } else if (isKidsGroup && kidsBar) {
      try {
        var kparams = new URLSearchParams(window.location.search);
        var ksub = kparams.get('sub');
        if (ksub && KIDS_SUBS.indexOf(ksub) !== -1) state.sub = ksub;
      } catch (e) {}
      renderKids();
    } else if (isHome) {
      if (regionFilters) regionFilters.hidden = true;
      if (sidoBar) { renderSido(); renderSigungu(true); if (sidoWrap) sidoWrap.hidden = true; sidoBar.hidden = true; }
    }
    applyList(false);
  }

  /* ── GoatCounter stats ────────────────── */
  var GC_BASE = 'https://moonstar0312.goatcounter.com/counter/';
  function getKstToday() {
    var now = new Date();
    var kst = new Date(now.getTime() + (9 * 60 + now.getTimezoneOffset()) * 60000);
    var y = kst.getFullYear();
    var m = String(kst.getMonth() + 1).padStart(2, '0');
    var d = String(kst.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }
  function fetchCount(path, query) {
    var url = GC_BASE + path + '.json' + (query ? '?' + query : '');
    return fetch(url)
      .then(function (res) {
        if (res.status === 404) return '0';
        if (!res.ok) return null;
        return res.json().then(function (data) {
          return (data && data.count) ? String(data.count) : '0';
        });
      })
      .catch(function () { return null; });
  }
  function encPath(p) {
    return String(p).split('/').map(encodeURIComponent).join('/');
  }

  var statToday = $('#stat-today');
  var statTotal = $('#stat-total');
  var statViews = $('#stat-views');
  var vstats = $('#vstats');

  var totalP = fetchCount('TOTAL', '');
  var todayP = fetchCount('TOTAL', 'start=' + getKstToday());
  totalP.then(function (v) {
    if (v !== null && statTotal) statTotal.textContent = v;
  });
  todayP.then(function (v) {
    if (v !== null && statToday) statToday.textContent = v;
  });
  Promise.all([totalP, todayP]).then(function (vals) {
    if ((vals[0] !== null || vals[1] !== null) && vstats) vstats.hidden = false;
  });

  var escapeHtml = function (str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };

  var postIndexEl = $('#post-index');
  var postsData = [];
  if (postIndexEl) {
    try { postsData = JSON.parse(postIndexEl.textContent || '[]'); } catch (e) { postsData = []; }
  }

  /* Index list: per-row view count cells (GoatCounter 실측, 0·로딩 중은 -) */
  var viewCells = {};
  rows.forEach(function (r) {
    var vp = r.getAttribute('href');
    if (vp) viewCells[vp] = r.querySelector('.idx-views');
  });
  var formatViews = function (n) {
    return n > 0 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '-';
  };
  var setRowView = function (path, count) {
    var cell = viewCells[path];
    if (!cell) return;
    cell.textContent = formatViews(count);
    cell.classList.toggle('has-views', count > 0);
  };

  var renderTop5 = function () {
    var el = $('#top5');
    if (!el || !postsData.length) return;
    var maxCount = 0;
    postsData.forEach(function (p) { if ((p._count || 0) > maxCount) maxCount = p._count || 0; });
    if (maxCount <= 0) return; // 실측 조회수가 없으면 기본 목록(조회수 미표기)을 유지
    var sorted = postsData.slice().sort(function (a, b) {
      var d = (b._count || 0) - (a._count || 0);
      if (d) return d;
      return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0);
    }).slice(0, 5);
    el.innerHTML = sorted.map(function (p, i) {
      return '<li><span class="rn">' + (i + 1) + '</span><div><a href="' + escapeHtml(p.url) + '">' + escapeHtml(p.title) +
        '</a><div class="tm">' + escapeHtml(p.category || '') + ' · 조회 ' + (p._count || 0) + '</div></div></li>';
    }).join('');
  };

  if (postsData.length) {
    var pIdx = 0;
    var CONC = 6;
    var readOk = 0;
    var readSum = 0;
    var runBatch = function () {
      if (pIdx >= postsData.length) return Promise.resolve();
      var batch = postsData.slice(pIdx, pIdx + CONC);
      pIdx += CONC;
      return Promise.all(batch.map(function (p) { return fetchCount(encPath(p.url), ''); }))
        .then(function (vals) {
          vals.forEach(function (v, i) {
            if (v !== null) {
              var n = parseInt(v, 10) || 0;
              batch[i]._count = n;
              readOk++;
              readSum += n;
              setRowView(batch[i].url, n);
            }
          });
          return runBatch();
        });
    };
    if (statViews) statViews.textContent = '…';
    runBatch().then(function () {
      if (readOk) {
        if (statViews) statViews.textContent = String(readSum);
        if (vstats) vstats.hidden = false;
        renderTop5();
      } else if (statViews) {
        statViews.textContent = '-';
      }
    });
  }

  /* ── Table of contents (post pages) ───── */
  var toc = $('#toc');
  var tocList = $('#toc-list');
  var tocCount = $('#toc-count');
  var content = $('#post-content');
  if (toc && tocList && content) {
    var allHeadings = content.querySelectorAll('h2, h3');
    allHeadings.forEach(function (heading, index) {
      if (!heading.id) heading.id = 'section-' + (index + 1);
    });
    var h2Headings = content.querySelectorAll('h2');
    if (h2Headings.length >= 2) {
      h2Headings.forEach(function (heading) {
        var li = document.createElement('li');
        li.className = 'toc-h2';
        var a = document.createElement('a');
        a.href = '#' + heading.id;
        var labelSource = heading.cloneNode(true);
        labelSource.querySelectorAll('.table-hint').forEach(function (el) { el.remove(); });
        a.textContent = labelSource.textContent.trim();
        li.appendChild(a);
        tocList.appendChild(li);
      });
      var syncTocLabel = function () {
        if (tocCount) tocCount.textContent = '(' + h2Headings.length + '개 항목 · ' + (toc.open ? '접기' : '펼쳐보기') + ')';
      };
      toc.addEventListener('toggle', syncTocLabel);
      syncTocLabel();
      toc.hidden = false;
    }
  }

  /* ── Content tables: mobile-only scroll hint wrapper ── */
  $$('.post-content table').forEach(function (table) {
    if (table.parentElement && table.parentElement.classList.contains('table-scroll-wrap')) return;
    var wrap = document.createElement('div');
    wrap.className = 'table-scroll-wrap';
    wrap.setAttribute('data-scroll-hint', '↔ 좌우로 밀어 전체 보기');
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  });
  var syncTableHints = function () {
    $$('.table-scroll-wrap').forEach(function (wrap) {
      var table = wrap.querySelector('table');
      if (!table) return;
      wrap.classList.toggle('is-scrollable', table.scrollWidth > table.clientWidth + 1);
    });
  };
  if (document.querySelector('.table-scroll-wrap')) {
    syncTableHints();
    window.addEventListener('resize', syncTableHints);
  }

  /* ── External links & map buttons ─────── */
  var MAP_ICONS = {
    map: '<svg class="map-btn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    road: '<svg class="map-btn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18"/><path d="M3 12h18"/><path d="M12 7l2.5 5-2.5 5-2.5-5Z" fill="currentColor" stroke="none"/></svg>',
    menu: '<svg class="map-btn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/></svg>',
    ext: '<svg class="map-btn-ext" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M9 7h8v8"/></svg>'
  };
  var contentLinks = document.querySelectorAll('.post-content a[href^="http"]');
  contentLinks.forEach(function (a) {
    try {
      var linkUrl = new URL(a.getAttribute('href'), location.href);
      if (linkUrl.hostname !== location.hostname) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
    } catch (e) {}
    var rawText = (a.textContent || '').trim();
    if (rawText.indexOf('📷') !== -1) a.classList.add('map-btn');
    if (a.classList.contains('map-btn')) {
      var cleanLabel = rawText.replace(/[📍🚶🍽📷]\ufe0f?/g, '').trim();
      var kind = '';
      if (cleanLabel === '지도') kind = 'map';
      else if (cleanLabel === '로드뷰') kind = 'road';
      else if (cleanLabel === '메뉴') kind = 'menu';
      if (kind) {
        a.classList.add('is-' + kind);
        a.innerHTML = MAP_ICONS[kind] + '<span>' + cleanLabel + '</span>' + MAP_ICONS.ext;
      }
    }
  });

  /* Same-page anchors: smooth scroll without history entry */
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var hash = a.getAttribute('href');
    if (!hash || hash === '#') return;
    var targetId = decodeURIComponent(hash.slice(1));
    var target = document.getElementById(targetId);
    if (!target) return;
    ev.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    try { window.history.replaceState(null, '', hash); } catch (e) {}
  });

  /* Floating back button */
  var floatingBackBtn = $('#floating-back-btn');
  if (floatingBackBtn) {
    floatingBackBtn.addEventListener('click', function () {
      var fallback = floatingBackBtn.getAttribute('data-fallback-url') || '/';
      try {
        if (document.referrer) {
          var refUrl = new URL(document.referrer);
          if (refUrl.origin === window.location.origin && refUrl.pathname !== window.location.pathname) {
            window.history.back();
            return;
          }
        }
      } catch (e) {}
      window.location.href = fallback;
    });
  }

  /* Per-post view counts */
  $$('.post-view[data-view-path]').forEach(function (el) {
    var rawPath = el.getAttribute('data-view-path') || '';
    fetchCount(encPath(rawPath), '').then(function (val) {
      if (val !== null) el.textContent = '조회 ' + val;
    });
  });

  /* ── Search (title + content, search.json) ── */
  var bsForm = $('#blog-search-form');
  var bsInput = $('#blog-search-input');
  var bsClear = $('#blog-search-clear');
  var bsResults = $('#blog-search-results');

  var setSearchUI = function (on) {
    ['#filter-bar-wrap', '#region-filters', '#kids-filters', '#idx', '#idx-foot'].forEach(function (sel) {
      var el = $(sel);
      if (!el) return;
      if (on) el.setAttribute('data-search-hidden', '1');
      else el.removeAttribute('data-search-hidden');
    });
    var hide = function (el, hidden) { if (el) el.hidden = hidden; };
    if (on) {
      hide(filterBarWrap, true);
      hide(regionFilters, true);
      hide(kidsFilters, true);
      hide($('#idx'), true);
      hide($('#idx-foot'), true);
    } else {
      hide(filterBarWrap, false);
      hide(regionFilters, !(isFoodGroup || state.cat === 'food'));
      hide(kidsFilters, !(isKidsGroup || state.cat === 'kids'));
      hide($('#idx'), false);
      hide($('#idx-foot'), false);
      if (typeof syncFbHint === 'function') setTimeout(syncFbHint, 0);
    }
  };

  if (bsForm && bsInput && bsResults) {
    var searchIndexPromise = null;
    var highlightText = function (text, terms) {
      var safe = escapeHtml(text);
      terms.forEach(function (term) {
        if (!term) return;
        var escTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        var re = new RegExp('(' + escTerm + ')', 'gi');
        safe = safe.replace(re, '<mark class="bs-mark">$1</mark>');
      });
      return safe;
    };
    var makeSnippet = function (contentText, terms) {
      var src = String(contentText || '');
      var lower = src.toLowerCase();
      var firstPos = -1;
      for (var i = 0; i < terms.length; i++) {
        var p = lower.indexOf(terms[i]);
        if (p !== -1 && (firstPos === -1 || p < firstPos)) firstPos = p;
      }
      if (firstPos === -1) return src.slice(0, 120) + (src.length > 120 ? '…' : '');
      var start = Math.max(0, firstPos - 42);
      var end = Math.min(src.length, firstPos + 98);
      return (start > 0 ? '…' : '') + src.slice(start, end) + (end < src.length ? '…' : '');
    };
    var loadIndex = function () {
      if (!searchIndexPromise) {
        searchIndexPromise = fetch('/search.json?v=' + Date.now())
          .then(function (r) { return r.ok ? r.json() : []; })
          .catch(function () { return []; });
      }
      return searchIndexPromise;
    };
    var runSearch = function (rawQuery) {
      var q = String(rawQuery || '').trim();
      if (!q) {
        bsResults.hidden = true;
        bsResults.innerHTML = '';
        if (bsClear) bsClear.hidden = true;
        setSearchUI(false);
        return;
      }
      if (bsClear) bsClear.hidden = false;
      setSearchUI(true);
      bsResults.hidden = false;
      bsResults.innerHTML = '<p class="bs-status">검색 중…</p>';
      var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      loadIndex().then(function (items) {
        var hits = [];
        items.forEach(function (item) {
          var titleLower = String(item.title || '').toLowerCase();
          var bodyLower = String(item.content || '').toLowerCase();
          var placesArr = Array.isArray(item.places) ? item.places : [];
          var placesLower = placesArr.join(' ').toLowerCase();
          var allMatch = terms.every(function (t) {
            return titleLower.indexOf(t) !== -1 || placesLower.indexOf(t) !== -1 || bodyLower.indexOf(t) !== -1;
          });
          if (!allMatch) return;
          var score = 0;
          terms.forEach(function (t) {
            if (titleLower.indexOf(t) !== -1) score += 10;
            if (placesLower.indexOf(t) !== -1) score += 5;
            if (bodyLower.indexOf(t) !== -1) score += 1;
          });
          hits.push({ item: item, score: score });
        });
        hits.sort(function (a, b) { return b.score - a.score; });

        if (!hits.length) {
          bsResults.innerHTML = '<p class="bs-status"><strong>' + escapeHtml(q) + '</strong>에 대한 검색 결과가 없습니다.</p>';
          return;
        }
        var html = '<div class="bs-head"><strong>' + escapeHtml(q) + '</strong> 검색 결과 <span>' + hits.length + '건</span></div><div class="bs-list">';
        hits.forEach(function (h) {
          var it = h.item;
          var placesArr = Array.isArray(it.places) ? it.places : [];
          var placesJoined = placesArr.join(', ');
          var placesLower = placesJoined.toLowerCase();
          var contentLower = String(it.content || '').toLowerCase();
          var placesOnlyHit = placesArr.length && terms.some(function (t) {
            return placesLower.indexOf(t) !== -1 && contentLower.indexOf(t) === -1;
          });
          var snippet = makeSnippet(placesOnlyHit ? ('(' + placesJoined + ') ' + String(it.content || '')) : it.content, terms);
          var placesMatched = placesArr.length && terms.some(function (t) {
            return placesLower.indexOf(t) !== -1;
          });
          var placesHtml = placesMatched ? '<div class="bs-card-places">(' + highlightText(placesJoined, terms) + ')</div>' : '';
          html += '<a class="bs-card" href="' + escapeHtml(it.url) + '">' +
            '<div class="bs-card-meta"><span class="bs-cat">' + escapeHtml(it.groupLabel || '정보') + '</span><span>' + escapeHtml(it.date || '') + '</span></div>' +
            '<div class="bs-card-title">' + highlightText(it.title || '', terms) + '</div>' +
            placesHtml +
            '<div class="bs-card-snippet">' + highlightText(snippet, terms) + '</div>' +
          '</a>';
        });
        html += '</div>';
        bsResults.innerHTML = html;
      });
    };

    var timer = null;
    bsForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (timer) clearTimeout(timer);
      runSearch(bsInput.value);
    });
    bsInput.addEventListener('input', function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { runSearch(bsInput.value); }, 180);
    });
    if (bsClear) {
      bsClear.addEventListener('click', function () {
        bsInput.value = '';
        runSearch('');
        try {
          var cleanUrl = new URL(window.location.href);
          if (cleanUrl.searchParams.has('q')) {
            cleanUrl.searchParams.delete('q');
            window.history.replaceState(null, '', cleanUrl.pathname + (cleanUrl.search ? cleanUrl.search : '') + cleanUrl.hash);
          }
        } catch (e) {}
        bsInput.focus();
      });
    }
    bsInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && bsInput.value) {
        bsInput.value = '';
        runSearch('');
      }
    });

    /* Initial query from URL (?q=) */
    try {
      var initQ = new URLSearchParams(window.location.search).get('q');
      if (initQ) {
        bsInput.value = initQ;
        runSearch(initQ);
      }
    } catch (e) {}

    /* Popular search terms & tag chips */
    $$('.term, .tag-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var q = btn.getAttribute('data-q') || btn.textContent.replace(/^#/, '');
        bsInput.value = q;
        runSearch(q);
        if (window.scrollY > 120) window.scrollTo({ top: 0, behavior: 'smooth' });
        closeDrawer();
      });
    });
  } else {
    /* Pages without a search box (group/post pages): send to home search */
    $$('.term, .tag-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var q = btn.getAttribute('data-q') || btn.textContent.replace(/^#/, '');
        window.location.href = '/' + '?q=' + encodeURIComponent(q);
      });
    });
  }
})();
