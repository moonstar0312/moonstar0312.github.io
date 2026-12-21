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

  // 맛집 3단계 지역 필터: 시·도 → 군·구 (index.html / food.md 공통, 데이터 기반 자동 생성)
  var sidoBar = document.getElementById('food-sido-bar');
  var sigunguBar = document.getElementById('food-sigungu-bar');
  if (sidoBar && sigunguBar) {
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
    var sidoNames = Object.keys(sidoCounts);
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
        sigunguBar.hidden = true;
        return;
      }
      var list = sigunguMap[regionState.sido] || {};
      var names = Object.keys(list);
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
      sigunguBar.hidden = false;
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
      sidoBar.hidden = true;
      sigunguBar.hidden = true;
      filterButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (btn.getAttribute('data-filter') === 'food') {
            sidoBar.hidden = false;
            if (regionState.sido) renderSigungu();
          } else {
            resetRegion();
            sidoBar.hidden = true;
            sigunguBar.hidden = true;
          }
        });
      });
    } else {
      // /food/ 페이지: 시·도 줄을 바로 보여주고, 시·도를 고르면 군·구 줄이 펼쳐짐
      sidoBar.hidden = false;
      sigunguBar.hidden = true;
    }
  }

  // Build table of contents for post pages
  var toc = document.getElementById('toc');
  var tocList = document.getElementById('toc-list');
  var content = document.getElementById('post-content');
  if (toc && tocList && content) {
    var headings = content.querySelectorAll('h2, h3');
    if (headings.length >= 2) {
      headings.forEach(function (heading, index) {
        if (!heading.id) heading.id = 'section-' + (index + 1);
        var li = document.createElement('li');
        li.className = heading.tagName === 'H3' ? 'toc-h3' : 'toc-h2';
        var a = document.createElement('a');
        a.href = '#' + heading.id;
        a.textContent = heading.textContent;
        li.appendChild(a);
        tocList.appendChild(li);
      });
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

  // 본문 외부 링크(공식 사이트·지도 검색 등)는 새 창에서 열기
  var contentLinks = document.querySelectorAll('.post-content a[href^="http"]');
  contentLinks.forEach(function (a) {
    try {
      var linkUrl = new URL(a.getAttribute('href'), location.href);
      if (linkUrl.hostname !== location.hostname) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
    } catch (e) {}
  });

  var viewNodes = document.querySelectorAll('[data-view-path]');
  viewNodes.forEach(function (el) {
    var rawPath = el.getAttribute('data-view-path') || '';
    var encoded = rawPath.split('/').map(encodeURIComponent).join('/');
    fetchCount(encoded, '').then(function (val) {
      if (val !== null) el.textContent = '조회 ' + val;
    });
  });
})();
