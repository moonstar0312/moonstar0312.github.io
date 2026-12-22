---
layout: page
title: 쇼핑 최저가 통합 검색
description: 상품명·모델명·상품코드 한 번 입력으로 다나와·에누리·네이버 쇼핑·쿠팡·11번가·G마켓 최저가 비교와 카드·쿠폰 체감가 계산을 한곳에서 해보세요.
permalink: /price/
---

<section class="price-tool" aria-label="통합 최저가 검색기">
  <form id="price-search-form" class="price-form" autocomplete="off">
    <label class="sr-only" for="price-query">상품명, 모델명, 상품코드 입력</label>
    <input
      id="price-query"
      type="search"
      class="price-input"
      placeholder="상품명, 모델명 또는 상품코드 입력 (예: 에어팟 프로 2, NT950XGK)"
      required
    >
    <button type="submit" class="price-submit">최저가 비교</button>
  </form>

  <div class="price-chips" aria-label="자주 찾는 검색어">
    <span class="price-chips-label">예시</span>
    <button type="button" class="price-chip" data-sample="에어팟 프로 2">에어팟 프로 2</button>
    <button type="button" class="price-chip" data-sample="삼성 990 PRO 2TB">삼성 990 PRO 2TB</button>
    <button type="button" class="price-chip" data-sample="불스원 레인OK 와이퍼">와이퍼</button>
    <button type="button" class="price-chip" data-sample="로보락 S8 MaxV Ultra">로보락</button>
    <button type="button" class="price-chip" data-sample="엔진오일 5W30">엔진오일 5W30</button>
  </div>

  <div id="price-recent-wrap" class="price-recent" hidden>
    <span class="price-chips-label">최근 검색</span>
    <div id="price-recent-list" class="price-recent-list"></div>
    <button type="button" id="price-recent-clear" class="price-recent-clear">지우기</button>
  </div>

  <div id="price-live-wrap" class="price-live" hidden>
    <div class="price-results-head">
      <h2>실시간 최저가 목록 <span id="price-live-meta" class="table-hint"></span></h2>
      <p id="price-live-status">네이버 쇼핑 검색 API 실시간 낮은가격순 결과입니다. <strong>계산기에 넣기</strong>를 누르면 아래 체감가 계산기에 판매가가 바로 채워집니다.</p>
    </div>
    <div id="price-live-grid" class="live-grid"></div>
  </div>

  <div id="price-results" class="price-results" hidden>
    <div class="price-results-head">
      <h2><strong id="price-results-keyword"></strong> 비교 바로가기</h2>
      <p>쇼핑몰별로 <strong>낮은 가격순</strong> 또는 가격비교 페이지가 새 탭으로 열립니다.</p>
    </div>
    <div class="mall-grid" id="mall-grid"></div>
  </div>

  <div class="price-calc">
    <h2>실구매 체감가 계산기</h2>
    <p class="price-calc-sub">쇼핑몰마다 다른 쿠폰·카드 즉시할인·배송비·적립금을 넣어 <strong>진짜 최종가</strong>를 바로 확인하세요.</p>
    <div class="calc-grid">
      <label class="calc-field">
        <span>표시 판매가 (원)</span>
        <input type="number" id="calc-price" min="0" step="100" placeholder="0" inputmode="numeric">
      </label>
      <label class="calc-field">
        <span>배송비 (원)</span>
        <input type="number" id="calc-ship" min="0" step="100" value="0" inputmode="numeric">
      </label>
      <label class="calc-field">
        <span>쿠폰 할인 (원)</span>
        <input type="number" id="calc-coupon" min="0" step="100" value="0" inputmode="numeric">
      </label>
      <label class="calc-field">
        <span>카드 즉시할인 (%)</span>
        <input type="number" id="calc-card-pct" min="0" max="100" step="0.5" value="0" inputmode="decimal">
      </label>
      <label class="calc-field">
        <span>카드 최대 할인 한도 (원, 0=제한없음)</span>
        <input type="number" id="calc-card-cap" min="0" step="100" value="0" inputmode="numeric">
      </label>
      <label class="calc-field">
        <span>포인트·캐시백 적립 (원)</span>
        <input type="number" id="calc-point" min="0" step="100" value="0" inputmode="numeric">
      </label>
    </div>
    <div class="calc-summary">
      <div>
        <span class="calc-label">결제 금액 (적립 전)</span>
        <strong id="calc-pay">0원</strong>
      </div>
      <div class="calc-final-box">
        <span class="calc-label">최종 체감가 (적립 반영)</span>
        <strong id="calc-final">0원</strong>
      </div>
    </div>
  </div>

  <div class="price-roadmap">
    <p><strong>안내</strong> · 카드사 즉시할인·개인 쿠폰·멤버십 혜택은 쇼핑몰마다 로그인 상태와 보유 카드에 따라 다르게 적용됩니다. 각 쇼핑몰 링크에서 실제 적용 가능한 카드 할인을 확인한 뒤 위 계산기로 비교하시면 가장 정확합니다.</p>
  </div>
</section>

<script>
(function () {
  'use strict';

  var STORAGE_KEY = 'sodapapa_recent_price_queries';
  // 2단계 실시간 최저가 프록시 URL (Cloudflare Worker 배포 후 채워짐)
  var LIVE_API_URL = '';
  var form = document.getElementById('price-search-form');
  var input = document.getElementById('price-query');
  var liveWrap = document.getElementById('price-live-wrap');
  var liveGrid = document.getElementById('price-live-grid');
  var liveMeta = document.getElementById('price-live-meta');
  var liveStatus = document.getElementById('price-live-status');
  var results = document.getElementById('price-results');
  var resultsKeyword = document.getElementById('price-results-keyword');
  var mallGrid = document.getElementById('mall-grid');
  var recentWrap = document.getElementById('price-recent-wrap');
  var recentList = document.getElementById('price-recent-list');
  var recentClear = document.getElementById('price-recent-clear');

  var MALLS = [
    {
      name: '다나와',
      tag: '가격비교·카드할인',
      badge: '추천',
      color: '#0d6efd',
      url: function (q) { return 'https://search.danawa.com/dsearch.php?query=' + encodeURIComponent(q) + '&tab=goods&sort=priceASC'; }
    },
    {
      name: '에누리',
      tag: '가격비교·스펙',
      badge: '추천',
      color: '#16a34a',
      url: function (q) { return 'https://www.enuri.com/search.jsp?keyword=' + encodeURIComponent(q) + '&sort=price'; }
    },
    {
      name: '네이버 쇼핑',
      tag: '낮은 가격순',
      badge: '인기',
      color: '#03c75a',
      url: function (q) { return 'https://search.shopping.naver.com/search/all?query=' + encodeURIComponent(q) + '&sort=price_asc'; }
    },
    {
      name: '쿠팡',
      tag: '낮은 가격순',
      badge: '로켓',
      color: '#e11d48',
      url: function (q) { return 'https://www.coupang.com/np/search?q=' + encodeURIComponent(q) + '&sorter=salePriceAsc'; }
    },
    {
      name: '11번가',
      tag: '낮은 가격순',
      badge: '',
      color: '#dc2626',
      url: function (q) { return 'https://search.11st.co.kr/Search.tmall?kwd=' + encodeURIComponent(q) + '&sortCd=L'; }
    },
    {
      name: 'G마켓',
      tag: '낮은 가격순',
      badge: '',
      color: '#2563eb',
      url: function (q) { return 'https://www.gmarket.co.kr/n/search?keyword=' + encodeURIComponent(q) + '&s=1'; }
    }
  ];

  function loadRecent() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveRecent(q) {
    var list = loadRecent().filter(function (item) { return item !== q; });
    list.unshift(q);
    list = list.slice(0, 6);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
    renderRecent();
  }

  function renderRecent() {
    var list = loadRecent();
    recentList.innerHTML = '';
    if (!list.length) {
      recentWrap.hidden = true;
      return;
    }
    list.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'price-chip';
      btn.textContent = item;
      btn.addEventListener('click', function () {
        input.value = item;
        runSearch(item);
      });
      recentList.appendChild(btn);
    });
    recentWrap.hidden = false;
  }

  function fetchLivePrices(q) {
    if (!LIVE_API_URL) {
      liveWrap.hidden = true;
      return;
    }
    liveWrap.hidden = false;
    liveMeta.textContent = '(불러오는 중...)';
    liveStatus.textContent = '네이버 쇼핑 실시간 낮은 가격순 결과를 조회하고 있습니다.';
    liveGrid.innerHTML = '';

    var api = LIVE_API_URL.replace(/\/$/, '') + '?q=' + encodeURIComponent(q) + '&display=12&sort=asc';
    fetch(api)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || !data.ok || !Array.isArray(data.items) || !data.items.length) {
          liveMeta.textContent = '(결과 없음)';
          liveStatus.textContent = '조건에 맞는 실시간 결과를 찾지 못했습니다. 아래 쇼핑몰 바로가기로 확인해 보세요.';
          return;
        }
        liveMeta.textContent = '(' + data.items.length + '건 · 낮은 가격순)';
        liveStatus.textContent = '계산기에 넣기를 누르면 판매가가 아래 체감가 계산기에 자동 입력됩니다.';
        data.items.forEach(function (it) {
          var card = document.createElement('div');
          card.className = 'live-card';

          var imgWrap = document.createElement('a');
          imgWrap.className = 'live-thumb';
          imgWrap.href = it.link;
          imgWrap.target = '_blank';
          imgWrap.rel = 'noopener noreferrer nofollow';
          if (it.image) {
            var img = document.createElement('img');
            img.src = it.image;
            img.alt = it.title;
            img.loading = 'lazy';
            imgWrap.appendChild(img);
          }

          var body = document.createElement('div');
          body.className = 'live-body';
          var title = document.createElement('a');
          title.className = 'live-title';
          title.href = it.link;
          title.target = '_blank';
          title.rel = 'noopener noreferrer nofollow';
          title.textContent = it.title;

          var meta = document.createElement('div');
          meta.className = 'live-meta';
          var mall = document.createElement('span');
          mall.className = 'live-mall';
          mall.textContent = it.mallName || '쇼핑몰';
          var price = document.createElement('strong');
          price.className = 'live-price';
          price.textContent = (parseInt(it.lprice, 10) || 0).toLocaleString('ko-KR') + '원';
          meta.appendChild(mall);
          meta.appendChild(price);

          var actions = document.createElement('div');
          actions.className = 'live-actions';
          var calcBtn = document.createElement('button');
          calcBtn.type = 'button';
          calcBtn.className = 'live-calc-btn';
          calcBtn.textContent = '계산기에 넣기';
          calcBtn.addEventListener('click', function () {
            document.getElementById('calc-price').value = String(parseInt(it.lprice, 10) || 0);
            updateCalc();
            document.querySelector('.price-calc').scrollIntoView({ behavior: 'smooth', block: 'center' });
          });
          var goLink = document.createElement('a');
          goLink.className = 'live-go-btn';
          goLink.href = it.link;
          goLink.target = '_blank';
          goLink.rel = 'noopener noreferrer nofollow';
          goLink.textContent = '보러가기 →';
          actions.appendChild(calcBtn);
          actions.appendChild(goLink);

          body.appendChild(title);
          body.appendChild(meta);
          body.appendChild(actions);

          card.appendChild(imgWrap);
          card.appendChild(body);
          liveGrid.appendChild(card);
        });
      })
      .catch(function () {
        liveMeta.textContent = '(조회 실패)';
        liveStatus.textContent = '실시간 조회 중 오류가 발생했습니다. 아래 쇼핑몰 바로가기를 이용해 주세요.';
      });
  }

  function runSearch(query) {
    var q = (query || '').trim();
    if (!q) return;
    fetchLivePrices(q);
    resultsKeyword.textContent = '“' + q + '”';
    mallGrid.innerHTML = '';
    MALLS.forEach(function (mall) {
      var a = document.createElement('a');
      a.className = 'mall-card';
      a.href = mall.url(q);
      a.target = '_blank';
      a.rel = 'noopener noreferrer nofollow';
      a.style.setProperty('--mall-accent', mall.color);

      var top = document.createElement('div');
      top.className = 'mall-card-top';
      var title = document.createElement('strong');
      title.textContent = mall.name;
      top.appendChild(title);
      if (mall.badge) {
        var b = document.createElement('span');
        b.className = 'mall-badge';
        b.textContent = mall.badge;
        top.appendChild(b);
      }
      var desc = document.createElement('span');
      desc.className = 'mall-card-tag';
      desc.textContent = mall.tag + ' →';

      a.appendChild(top);
      a.appendChild(desc);
      mallGrid.appendChild(a);
    });
    results.hidden = false;
    saveRecent(q);
    try {
      var pageUrl = new URL(window.location.href);
      if (pageUrl.searchParams.get('q') !== q) {
        pageUrl.searchParams.set('q', q);
        window.history.replaceState(null, '', pageUrl.toString());
      }
    } catch (err) {}
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    runSearch(input.value);
  });

  document.querySelectorAll('.price-chip[data-sample]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var q = btn.getAttribute('data-sample');
      input.value = q;
      runSearch(q);
    });
  });

  recentClear.addEventListener('click', function () {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    renderRecent();
  });

  renderRecent();

  // Opened with ?q=... (for example from the home search box): fill and search immediately
  var initialQuery = '';
  try {
    initialQuery = (new URLSearchParams(window.location.search).get('q') || '').trim();
  } catch (err) { initialQuery = ''; }
  if (initialQuery) {
    input.value = initialQuery;
    runSearch(initialQuery);
  }

  // Real effective price calculator
  var ids = ['calc-price', 'calc-ship', 'calc-coupon', 'calc-card-pct', 'calc-card-cap', 'calc-point'];
  function num(id) {
    var v = parseFloat(document.getElementById(id).value);
    return isNaN(v) || v < 0 ? 0 : v;
  }
  function fmt(n) {
    return Math.round(n).toLocaleString('ko-KR') + '원';
  }
  function updateCalc() {
    var price = num('calc-price');
    var ship = num('calc-ship');
    var coupon = num('calc-coupon');
    var cardPct = Math.min(num('calc-card-pct'), 100);
    var cardCap = num('calc-card-cap');
    var point = num('calc-point');

    var afterCoupon = Math.max(0, price - coupon);
    var cardDisc = afterCoupon * (cardPct / 100);
    if (cardCap > 0) cardDisc = Math.min(cardDisc, cardCap);
    var pay = Math.max(0, afterCoupon - cardDisc) + ship;
    var final = Math.max(0, pay - point);

    document.getElementById('calc-pay').textContent = fmt(pay);
    document.getElementById('calc-final').textContent = fmt(final);
  }
  ids.forEach(function (id) {
    document.getElementById(id).addEventListener('input', updateCalc);
  });
})();
</script>
