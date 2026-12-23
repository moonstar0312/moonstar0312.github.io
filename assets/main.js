(function () {
  'use strict';

  // Home category filter
  var filterButtons = document.querySelectorAll('.filter-btn[data-filter]');
  var sections = document.querySelectorAll('.post-section[data-group]');
  if (filterButtons.length && sections.length) {
    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var filter = btn.getAttribute('data-filter');
        filterButtons.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        sections.forEach(function (section) {
          var show = filter === 'all' || section.getAttribute('data-group') === filter;
          section.hidden = !show;
        });
      });
    });
  }

  // 맛집 3단계 지역 필터: 시·도(서울에서 가까운 순) → 군·구(가나다순), 모바일 가로 스와이프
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

  var sidoWrap = document.getElementById('food-sido-wrap');
  var sidoBar = document.getElementById('food-sido-bar');
  var sidoHint = document.getElementById('food-sido-hint');
  var sigunguWrap = document.getElementById('food-sigungu-wrap');
  var sigunguBar = document.getElementById('food-sigungu-bar');
  var sigunguHint = document.getElementById('food-sigungu-hint');
  if (sidoBar && sigunguBar) {
    var syncSidoHint = attachScrollHint(sidoWrap, sidoBar, sidoHint);
    var syncSigunguHint = attachScrollHint(sigunguWrap, sigunguBar, sigunguHint);
    var scope = sidoBar.closest('.post-section') || document;
    var regionCards = Array.prototype.slice.call(scope.querySelectorAll('.post-card[data-sido]'));
    var sidoCounts = {};
    var sigunguMap = {};
    regionCards.forEach(function (card) {
      var sido = card.getAttribute('data-sido') || '';
      var sigungu = card.getAttribute('data-sigungu') || '';
      if (!sido) return;
      sidoCounts[sido] = (sidoCounts[sido] || 0) + 1;
      if (sigungu) {
        if (!sigunguMap[sido]) sigunguMap[sido] = {};
        sigunguMap[sido][sigungu] = (sigunguMap[sido][sigungu] || 0) + 1;
      }
    });
    // 서울에서 가까운 순 정렬 (미등록 시·도는 뒤쪽 가나다순)
    var SIDO_ORDER = ['서울', '서울특별시', '인천', '인천광역시', '경기', '경기도', '강원', '강원특별자치도', '충북', '충청북도', '충남', '충청남도', '세종', '세종특별자치시', '대전', '대전광역시', '전북', '전북특별자치도', '광주', '광주광역시', '전남', '전라남도', '경북', '경상북도', '대구', '대구광역시', '울산', '울산광역시', '경남', '경상남도', '부산', '부산광역시', '제주', '제주특별자치도'];
    var sidoNames = Object.keys(sidoCounts).sort(function (a, b) {
      var ia = SIDO_ORDER.indexOf(a);
      var ib = SIDO_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b, 'ko');
    });
    var regionState = { sido: null, sigungu: null };

    var makeBtn = function (label, active, onClick) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sub-filter-btn' + (active ? ' is-active' : '');
      b.textContent = label;
      b.addEventListener('click', onClick);
      return b;
    };

    var applyRegionFilter = function () {
      regionCards.forEach(function (card) {
        var sido = card.getAttribute('data-sido');
        var sigungu = card.getAttribute('data-sigungu');
        var show = (!regionState.sido || sido === regionState.sido) &&
          (!regionState.sigungu || sigungu === regionState.sigungu);
        card.hidden = !show;
      });
    };

    var renderSigungu = function (forceHidden) {
      sigunguBar.innerHTML = '';
      if (forceHidden || !regionState.sido) {
        if (sigunguWrap) sigunguWrap.hidden = true;
        sigunguBar.hidden = true;
        return;
      }
      var list = sigunguMap[regionState.sido] || {};
      // 군·구 가나다순 정렬
      var names = Object.keys(list).sort(function (a, b) {
        return a.localeCompare(b, 'ko');
      });
      var total = sidoCounts[regionState.sido];
      sigunguBar.appendChild(makeBtn('전체 (' + total + ')', regionState.sigungu === null, function () {
        regionState.sigungu = null;
        applyRegionFilter();
        renderSigungu();
      }));
      names.forEach(function (name) {
        sigunguBar.appendChild(makeBtn(name + ' (' + list[name] + ')', regionState.sigungu === name, function () {
          regionState.sigungu = name;
          applyRegionFilter();
          renderSigungu();
        }));
      });
      if (sigunguWrap) sigunguWrap.hidden = false;
      sigunguBar.hidden = false;
      setTimeout(syncSigunguHint, 0);
    };

    var renderSido = function () {
      sidoBar.innerHTML = '';
      sidoBar.appendChild(makeBtn('전체 (' + regionCards.length + ')', regionState.sido === null, function () {
        regionState.sido = null;
        regionState.sigungu = null;
        applyRegionFilter();
        renderSido();
        renderSigungu();
      }));
      sidoNames.forEach(function (name) {
        sidoBar.appendChild(makeBtn(name + ' (' + sidoCounts[name] + ')', regionState.sido === name, function () {
          regionState.sido = name;
          regionState.sigungu = null;
          applyRegionFilter();
          renderSido();
          renderSigungu();
        }));
      });
      setTimeout(syncSidoHint, 0);
    };

    var resetRegion = function () {
      regionState.sido = null;
      regionState.sigungu = null;
      applyRegionFilter();
      renderSido();
      renderSigungu(true);
    };

    renderSido();

    if (filterButtons.length) {
      // 홈: '맛집' 필터를 눌렀을 때만 시·도 → 군·구 줄이 나타남
      if (sidoWrap) sidoWrap.hidden = true;
      if (sigunguWrap) sigunguWrap.hidden = true;
      sidoBar.hidden = true;
      sigunguBar.hidden = true;
      filterButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (btn.getAttribute('data-filter') === 'food') {
            if (sidoWrap) sidoWrap.hidden = false;
            sidoBar.hidden = false;
            setTimeout(syncSidoHint, 0);
            if (regionState.sido) renderSigungu();
          } else {
            resetRegion();
            if (sidoWrap) sidoWrap.hidden = true;
            if (sigunguWrap) sigunguWrap.hidden = true;
            sidoBar.hidden = true;
            sigunguBar.hidden = true;
          }
        });
      });
    } else {
      // /food/ 페이지: 시·도 줄을 바로 보여주고, 시·도를 고르면 군·구 줄이 펼쳐짐
      if (sidoWrap) sidoWrap.hidden = false;
      if (sigunguWrap) sigunguWrap.hidden = true;
      sidoBar.hidden = false;
      sigunguBar.hidden = true;
      setTimeout(syncSidoHint, 0);
    }
  }

  // Build table of contents for post pages (h2 only, collapsible)
  var toc = document.getElementById('toc');
  var tocList = document.getElementById('toc-list');
  var tocCount = document.getElementById('toc-count');
  var content = document.getElementById('post-content');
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
      if (tocCount) tocCount.textContent = '(' + h2Headings.length + '개 항목 · 펼쳐보기)';
      toc.hidden = false;
    }
  }

  // GoatCounter view counts (daily + total + per-post)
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

  var todayEl = document.getElementById('views-today');
  var totalEl = document.getElementById('views-total');
  if (totalEl) {
    fetchCount('TOTAL', '').then(function (val) {
      if (val !== null) totalEl.textContent = val;
    });
  }
  if (todayEl) {
    fetchCount('TOTAL', 'start=' + getKstToday()).then(function (val) {
      if (val !== null) todayEl.textContent = val;
    });
  }

  // 홈 상단 방문·읽음 위젯 (GoatCounter 실측값만 표시)
  var wgToday = document.getElementById('wg-today');
  var wgTotal = document.getElementById('wg-total');
  var wgReads = document.getElementById('wg-reads');
  if (wgTotal) {
    fetchCount('TOTAL', '').then(function (val) { if (val !== null) wgTotal.textContent = val; });
  }
  if (wgToday) {
    fetchCount('TOTAL', 'start=' + getKstToday()).then(function (val) { if (val !== null) wgToday.textContent = val; });
  }
  if (wgReads) {
    var pathsEl = document.getElementById('post-paths');
    if (pathsEl) {
      try {
        var postPaths = JSON.parse(pathsEl.textContent || '[]');
        var readSum = 0, readOk = 0, pIdx = 0, CONC = 6;
        var runBatch = function () {
          if (!Array.isArray(postPaths) || pIdx >= postPaths.length) return Promise.resolve();
          var batch = postPaths.slice(pIdx, pIdx + CONC);
          pIdx += CONC;
          return Promise.all(batch.map(function (p) {
            return fetchCount(String(p).split('/').map(encodeURIComponent).join('/'), '');
          })).then(function (vals) {
            vals.forEach(function (v) { if (v !== null) { readOk++; readSum += parseInt(v, 10) || 0; } });
            wgReads.textContent = readOk ? String(readSum) : '-';
            return runBatch();
          });
        };
        if (Array.isArray(postPaths) && postPaths.length) {
          runBatch().then(function () { wgReads.textContent = readOk ? String(readSum) : '-'; });
        }
      } catch (e) {}
    }
  }

  // 본문 외부 링크(공식 사이트·지도 검색 등)는 새 창에서 열기 + 지도·로드뷰·메뉴 버튼 아이콘 통일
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

  // 본문·목차 같은 페이지 내 앵커(#store-N, #section-N 등) 이동은 브라우저 히스토리에 쌓지 않음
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
    try {
      window.history.replaceState(null, '', hash);
    } catch (e) {}
  });

  // 고정 플로팅 뒤로가기 버튼 (같은 페이지 스크롤 기록 무시하고 직전 페이지로 이동)
  var floatingBackBtn = document.getElementById('floating-back-btn');
  if (floatingBackBtn) {
    floatingBackBtn.addEventListener('click', function () {
      var fallback = floatingBackBtn.getAttribute('data-fallback-url') || '/';
      try {
        if (document.referrer) {
          var refUrl = new URL(document.referrer);
          if (refUrl.origin === window.location.origin && refUrl.pathname !== window.location.pathname) {
            window.location.href = refUrl.href;
            return;
          }
        }
      } catch (e) {}
      window.location.href = fallback;
    });
  }

  var viewNodes = document.querySelectorAll('[data-view-path]');
  viewNodes.forEach(function (el) {
    var rawPath = el.getAttribute('data-view-path') || '';
    var encoded = rawPath.split('/').map(encodeURIComponent).join('/');
    fetchCount(encoded, '').then(function (val) {
      if (val !== null) el.textContent = '조회 ' + val;
    });
  });

  // 블로그 전체 검색 (제목 + 본문 search.json)
  var bsForm = document.getElementById('blog-search-form');
  var bsInput = document.getElementById('blog-search-input');
  var bsClear = document.getElementById('blog-search-clear');
  var bsResults = document.getElementById('blog-search-results');
  if (bsForm && bsInput && bsResults) {
    var searchIndexPromise = null;
    var escapeHtml = function (str) {
      return String(str).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
    };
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
    var makeSnippet = function (content, terms) {
      var src = String(content || '');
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
    var toggleDefaultSections = function (hide) {
      var fb = document.querySelector('.filter-bar');
      if (fb) fb.hidden = hide;
      var fbWrap = document.getElementById('filter-bar-wrap');
      if (fbWrap) fbWrap.hidden = hide;
      if (!hide && typeof syncFbHint === 'function') syncFbHint();
      document.querySelectorAll('.post-section[data-group]').forEach(function (sec) {
        if (hide) {
          sec.hidden = true;
        } else {
          var activeBtn = document.querySelector('.filter-btn.is-active');
          var flt = activeBtn ? activeBtn.getAttribute('data-filter') : 'all';
          sec.hidden = !(flt === 'all' || sec.getAttribute('data-group') === flt);
        }
      });
    };
    var runSearch = function (rawQuery) {
      var q = String(rawQuery || '').trim();
      if (!q) {
        bsResults.hidden = true;
        bsResults.innerHTML = '';
        if (bsClear) bsClear.hidden = true;
        toggleDefaultSections(false);
        return;
      }
      if (bsClear) bsClear.hidden = false;
      toggleDefaultSections(true);
      bsResults.hidden = false;
      bsResults.innerHTML = '<p class="bs-status">검색 중…</p>';
      var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      loadIndex().then(function (items) {
        var hits = [];
        items.forEach(function (item) {
          var titleLower = String(item.title || '').toLowerCase();
          var bodyLower = String(item.content || '').toLowerCase();
          var allMatch = terms.every(function (t) {
            return titleLower.indexOf(t) !== -1 || bodyLower.indexOf(t) !== -1;
          });
          if (!allMatch) return;
          var score = 0;
          terms.forEach(function (t) {
            if (titleLower.indexOf(t) !== -1) score += 10;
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
          var snippet = makeSnippet(it.content, terms);
          html += '<a class="bs-card" href="' + escapeHtml(it.url) + '">' +
            '<div class="bs-card-meta"><span class="bs-cat">' + escapeHtml(it.groupLabel || '정보') + '</span><span>' + escapeHtml(it.date || '') + '</span></div>' +
            '<div class="bs-card-title">' + highlightText(it.title || '', terms) + '</div>' +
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
        bsInput.focus();
      });
    }
    bsInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && bsInput.value) {
        bsInput.value = '';
        runSearch('');
      }
    });
  }

  // 라이트/다크 테마 전환 버튼
  var themeBtn = document.getElementById('theme-toggle');
  var applyTheme = function (theme, persist) {
    var t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', t === 'dark' ? '#0b1220' : '#ffffff');
    if (themeBtn) {
      var ico = themeBtn.querySelector('.theme-toggle-icon');
      if (ico) ico.textContent = t === 'dark' ? '☀️' : '🌙';
      themeBtn.setAttribute('aria-label', t === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
      themeBtn.setAttribute('title', t === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
    }
    if (persist) {
      try { localStorage.setItem('soda-theme', t); } catch (e) {}
    }
  };
  if (themeBtn) {
    applyTheme(document.documentElement.getAttribute('data-theme') || 'light', false);
    themeBtn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      applyTheme(cur === 'dark' ? 'light' : 'dark', true);
    });
  }

  // 모바일 카테고리 가로 스크롤 힌트 (› 화살표 + 페이드)
  var fbWrap = document.getElementById('filter-bar-wrap');
  var fb = document.getElementById('filter-bar');
  var fbHint = document.getElementById('filter-scroll-hint');
  if (fbWrap && fb && fbHint) {
    var syncFbHint = function () {
      var canScroll = fb.scrollWidth > fb.clientWidth + 4;
      var atEnd = fb.scrollLeft + fb.clientWidth >= fb.scrollWidth - 4;
      var show = canScroll && !atEnd;
      fbHint.hidden = !show;
      fbWrap.classList.toggle('has-more-right', show);
    };
    fbHint.addEventListener('click', function () {
      fb.scrollBy({ left: Math.max(160, Math.round(fb.clientWidth * 0.65)), behavior: 'smooth' });
    });
    fb.addEventListener('scroll', syncFbHint, { passive: true });
    window.addEventListener('resize', syncFbHint, { passive: true });
    setTimeout(syncFbHint, 60);
    setTimeout(syncFbHint, 350);
  }

  // 스티키 헤더 실제 높이를 --header-h에 반영 (앵커·목차 스크롤 여백)
  var siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    var syncHeaderH = function () {
      document.documentElement.style.setProperty('--header-h', siteHeader.offsetHeight + 'px');
    };
    syncHeaderH();
    window.addEventListener('resize', syncHeaderH, { passive: true });
    window.addEventListener('load', syncHeaderH);
    if (window.ResizeObserver) {
      new ResizeObserver(syncHeaderH).observe(siteHeader);
    }
  }
})();
