// This file is intentionally a classic script. Older TV browsers must be able
// to read the public page even when they cannot parse the application bundle.
(function (win, doc) {
  'use strict';
  var root = doc.documentElement;
  var tv =
    /Web[0O]S|Smart[ -]?TV|NetCast|HbbTV|Tizen|GoogleTV|Android TV|BRAVIA|AFT[A-Z0-9]|Viera|TV Safari|TV Bro/i.test(
      navigator.userAgent
    );
  if (tv) root.setAttribute('data-tv', 'true');

  if (/^\/(office|admin|finance|corporate)(\/|$)/.test(location.pathname)) return;
  // Limit directional navigation to TV browsers. Do not capture typing, native
  // form controls, menus with their own key handlers or the celebration dialog.
  function remote(event) {
    var key = event.keyCode;
    if (
      !tv ||
      key < 37 ||
      key > 40 ||
      event.defaultPrevented ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey
    )
      return;
    var active = doc.activeElement;
    var host = doc.querySelector('midnight-show-2027');
    var shadow = host && host.shadowRoot;
    if (shadow && shadow.querySelector('dialog[open]')) return;
    if (
      doc.getElementById('simple-show') ||
      (active && (active.isContentEditable || /^(TEXTAREA|INPUT|SELECT|VIDEO|AUDIO)$/.test(active.tagName)))
    )
      return;
    var focus = (shadow && shadow.activeElement) || active;
    var area = doc.querySelector('dialog[open], [aria-modal="true"]') || doc;
    var links = Array.prototype.slice.call(
      area.querySelectorAll('a[href], button:enabled, summary, [tabindex="0"]')
    );
    if (shadow && area === doc)
      links = links.concat(Array.prototype.slice.call(shadow.querySelectorAll('#dock button')));
    var vertical = key === 38 || key === 40;
    var sign = key <= 38 ? -1 : 1;
    var from = focus && focus !== doc.body ? focus.getBoundingClientRect() : null;
    var best = Infinity,
      winner;
    links.forEach(function (node) {
      if (node === focus || node.tabIndex < 0 || node.disabled) return;
      var box = node.getBoundingClientRect();
      if (
        box.width < 4 ||
        box.height < 4 ||
        box.right < 0 ||
        box.left > win.innerWidth ||
        box.bottom < 0 ||
        box.top > win.innerHeight ||
        win.getComputedStyle(node).visibility !== 'visible'
      )
        return;
      var x = box.left + box.width / 2,
        y = box.top + box.height / 2;
      var visible = doc.elementFromPoint(Math.min(win.innerWidth - 1, x), Math.min(win.innerHeight - 1, y));
      if (!visible || (visible !== host && !node.contains(visible))) return;
      var dx = from ? x - from.left - from.width / 2 : x,
        dy = from ? y - from.top - from.height / 2 : y;
      var ahead = sign * (vertical ? dy : dx);
      if (from && ahead < 3) return;
      var score = from ? ahead + Math.abs(vertical ? dx : dy) * 2 : y * 4 + x;
      if (score < best) {
        best = score;
        winner = node;
      }
    });
    event.preventDefault();
    if (winner) winner.focus();
    else if (vertical && area === doc) {
      if (focus && focus.blur) focus.blur();
      win.scrollBy(0, sign * Math.round(win.innerHeight * 0.65));
    }
  }
  if (tv) doc.addEventListener('keydown', remote);
  var home = location.pathname === '/';
  var site = 'company';
  if (home) {
    // Recover from a parse failure or a blocked bundle without replacing a
    // working app. Leave any later successful mount in charge of its own DOM.
    function recover() {
      if (location.pathname !== '/') return;
      var heading = doc.querySelector('#home-title');
      if (heading && heading.getBoundingClientRect().height > 1) {
        if (site === 'company' && doc.querySelector('.brand-splash')) {
          root.setAttribute('data-readable', 'true');
        }
        return;
      }
      if (doc.querySelector('[data-search-prerender] .landing-hero')) return;
      if (doc.querySelector('#reading-page')) return;
      var original = doc.getElementById('root');
      var simple = doc.createElement('div');
      simple.id = 'reading-page';
      simple.innerHTML =
        '<header><a href="/"><img alt="KRAVIA Private Limited" src="/brand/kravia-header-lockup-v2.png"></a><nav><a href="/company">Company</a><a href="/products">Products</a><a href="/technology">Technology</a><a href="/contact">Contact</a></nav></header><main><small>Independent software product company.</small><h1>Technology for<br><span>what comes next.</span></h1><p>KRAVIA PRIVATE LIMITED develops its own software platforms. Our flagship product, VidyaLuma, brings school intelligence and operations into one connected product.</p><div><a href="/products">Explore our products</a><a href="/company/about">Meet the company</a></div></main>';
      var hook = original || doc.querySelector('main');
      if (hook) {
        hook.classList.add('unavailable-content');
        if (win.MutationObserver) {
          var observer = new MutationObserver(function () {
            var title = doc.querySelector('#home-title');
            if (!title || simple.contains(title)) return;
            hook.classList.remove('unavailable-content');
            root.removeAttribute('data-reading');
            simple.parentNode.removeChild(simple);
            observer.disconnect();
          });
          observer.observe(doc.body, { childList: true, subtree: true });
        }
      }
      root.setAttribute('data-reading', 'true');
      doc.body.appendChild(simple);
    }
    var modules = 'noModule' in doc.createElement('script');
    setTimeout(recover, !modules ? 20 : tv ? 3200 : 8000);
  }

  // If React owns the experience it also owns opt-out and emergency shutdown.
  if (doc.querySelector('meta[name="kravia-season"][content="off"]')) return;
  // Independent boot path for a failed module load or an unhydrated page.
  // Normal visits do not load any celebration assets outside the event.
  if (location.pathname !== '/') return;
  var slot = 'midnight-show-2027';
  var start = Date.UTC(2026, 11, 31, 12, 30);
  var midnight = Date.UTC(2026, 11, 31, 18, 30);
  var quiet = Date.UTC(2027, 0, 5, 18, 30);
  var gold = Date.UTC(2027, 0, 3, 18, 30);
  var end = Date.UTC(2027, 0, 7, 18, 30);
  var review = /(?:^|[?&])celebrate=2027(?:&|$)/.test(location.search);
  var nextTimer, checkTimer;
  function check() {
    clearTimeout(nextTimer);
    clearTimeout(checkTimer);
    var now = Date.now();
    var phase =
      location.pathname !== '/' || location.hash
        ? ''
        : review
          ? 'review'
          : now < start || now >= end
            ? ''
            : now < midnight
              ? 'countdown'
              : now < gold
                ? 'live'
                : 'quiet';
    var next = now < start ? start : now < midnight ? midnight : now < gold ? gold : now < quiet ? quiet : end;
    if (!review && now < end) nextTimer = setTimeout(check, Math.min(2147483000, next - now + 15));
    var previous = doc.querySelector('[data-show-fallback]');
    if (previous && previous.getAttribute('data-mode') !== phase) {
      if (previous.stopShow) previous.stopShow();
      previous.parentNode.removeChild(previous);
    }
    if (!phase || (previous && previous.parentNode && previous.getAttribute('data-mode') === phase)) return;
    checkTimer = setTimeout(
      function () {
        if (root.hasAttribute('data-first-light-managed') && win.customElements && win.HTMLDialogElement && win.FontFace && win.Element.prototype.attachShadow) return;
        try { if (sessionStorage.getItem('kravia:2027:standard') === '1') return; } catch (err) {}
        if (location.pathname !== '/' || location.hash) return;
        var host = doc.querySelector(slot);
        if (host && host.shadowRoot && host.shadowRoot.querySelector('dialog')) return;
        if (doc.getElementById('simple-show') || doc.getElementById('simple-dock')) return;
        if (!host) {
          host = doc.createElement(slot);
          host.setAttribute('data-mode', phase);
          if (/(?:^|[?&])tv=1(?:&|$)/.test(location.search)) host.setAttribute('data-tv', 'true');
          host.setAttribute('data-show-fallback', 'true');
          doc.body.appendChild(host);
        }
        function simple() {
          if (doc.querySelector('script[data-simple-show]')) {
            if (win.openSimpleShow) win.openSimpleShow(host);
            return;
          }
          var script = doc.createElement('script');
          script.src = '/new-year-2027/simple.js?v=5';
          script.setAttribute('data-simple-show', '');
          script.onload = function () {
            var current = doc.querySelector(slot);
            if (current) win.openSimpleShow(current);
          };
          script.onerror = function () {
            script.parentNode.removeChild(script);
          };
          doc.head.appendChild(script);
        }
        if (
          !win.customElements ||
          !win.HTMLDialogElement ||
          !win.FontFace ||
          !win.Element.prototype.attachShadow ||
          !('noModule' in doc.createElement('script'))
        ) {
          simple();
          return;
        }
        if (!doc.querySelector('script[data-midnight2027]') && !win.customElements.get(slot)) {
          var script = doc.createElement('script');
          script.type = 'module';
          script.setAttribute('data-midnight2027', '');
          script.src = '/new-year-2027/main.mjs?v=5';
          script.onerror = simple;
          doc.head.appendChild(script);
        }
        setTimeout(function () {
          if (doc.body.contains(host) && !host.shadowRoot) simple();
        }, 5500);
      },
      tv ? 1500 : 3500
    );
  }
  check();
  doc.addEventListener('visibilitychange', check);
  win.addEventListener('pageshow', check);
  win.addEventListener('hashchange', check);
  win.addEventListener('popstate', check);
})(window, document);
