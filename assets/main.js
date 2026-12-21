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

  var viewNodes = document.querySelectorAll('[data-view-path]');
  viewNodes.forEach(function (el) {
    var rawPath = el.getAttribute('data-view-path') || '';
    var encoded = rawPath.split('/').map(encodeURIComponent).join('/');
    fetchCount(encoded, '').then(function (val) {
      if (val !== null) el.textContent = '조회 ' + val;
    });
  });
})();
