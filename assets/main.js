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
})();
