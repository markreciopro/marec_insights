/* ==========================================================================
   MAREC INSIGHTS — INTERACTIVE SCRIPT
   ========================================================================== */

(function () {
  'use strict';

  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  /* ---------- MOBILE NAV TOGGLE ---------- */
  ready(function () {
    var toggle = document.getElementById('navToggle');
    var tabs = document.getElementById('navTabs');
    if (!toggle || !tabs) return;

    function closeMenu() {
      tabs.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }

    toggle.addEventListener('click', function () {
      toggle.setAttribute('aria-expanded', String(tabs.classList.toggle('open')));
    });
    document.addEventListener('click', function (e) {
      if (tabs.classList.contains('open') && !tabs.contains(e.target) && !toggle.contains(e.target)) closeMenu();
    });
    tabs.querySelectorAll('.nav-link').forEach(function (link) { link.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && tabs.classList.contains('open')) { closeMenu(); toggle.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 768) closeMenu(); }, { passive: true });
  });

  /* ---------- SCROLL REVEAL ---------- */
  (function () {
    function showAll() {
      document.querySelectorAll('.reveal, .reveal-step').forEach(function (el) { el.classList.add('visible'); });
    }
    if (REDUCE) { ready(showAll); return; }

    if ('IntersectionObserver' in window) {
      ready(function () {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
          });
        }, { rootMargin: '0px 0px -40px 0px', threshold: 0.02 });
        document.querySelectorAll('.reveal, .reveal-step').forEach(function (el) { io.observe(el); });
      });
    } else {
      ready(showAll);
    }
  })();

  /* ---------- FORMSPREE AJAX SUBMISSION ---------- */
  ready(function () {
    var form = document.getElementById('inquiryForm');
    if (!form) return;

    var submitBtn = document.getElementById('submitBtn');
    var statusMsg = document.getElementById('formStatusMsg');
    var honeypot = document.getElementById('hpCheck');
    var defaultStatus = statusMsg ? statusMsg.textContent : '';
    var resetTimer = null;

    function setStatus(text, color) {
      if (!statusMsg) return;
      statusMsg.textContent = text;
      statusMsg.style.color = color || '';
    }

    /* If sending fails, offer the same inquiry as a ready-to-send email so nothing is lost. */
    function offerEmail() {
      if (!statusMsg) return;
      var data = new FormData(form);
      var lines = [
        'Name: ' + data.get('visitor_name'),
        'Email: ' + data.get('email'),
        'Exploring: ' + data.get('exploring'),
        'Organization type: ' + data.get('property_type'),
        '',
        String(data.get('message') || '').slice(0, 1500)
      ];
      var link = document.createElement('a');
      link.href = 'mailto:mark.recio@marec.site?subject=' + encodeURIComponent('New MAREC Insights Inquiry') +
        '&body=' + encodeURIComponent(lines.join('\n'));
      link.textContent = 'Email this inquiry to mark.recio@marec.site';
      statusMsg.append(' ', link);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (honeypot && honeypot.value) { form.reset(); return; }
      if (!form.checkValidity()) { form.reportValidity(); return; }

      var originalBtnHTML = submitBtn.innerHTML;
      clearTimeout(resetTimer);
      submitBtn.textContent = 'Sending inquiry…';
      submitBtn.disabled = true;
      setStatus('Sending…');

      var controller = 'AbortController' in window ? new AbortController() : null;
      var timeout = controller ? setTimeout(function () { controller.abort(); }, 20000) : null;

      fetch(form.action, {
        signal: controller ? controller.signal : undefined,
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      })
        .then(function (response) {
          clearTimeout(timeout);
          if (!response.ok) {
            return response.json().catch(function () { return {}; }).then(function (data) {
              var msg = data && data.errors && data.errors.map(function (er) { return er.message; }).join(', ');
              throw new Error(msg || 'Submission failed.');
            });
          }
          form.reset();
          submitBtn.textContent = 'Inquiry sent ✓';
          submitBtn.style.backgroundColor = 'var(--lb-turquoise-glow)';
          setStatus('Thank you — your message has been delivered to MAREC Insights.', '#34D399');
          resetTimer = setTimeout(function () {
            submitBtn.innerHTML = originalBtnHTML;
            submitBtn.disabled = false;
            submitBtn.style.backgroundColor = '';
            setStatus(defaultStatus);
          }, 6000);
        })
        .catch(function (error) {
          clearTimeout(timeout);
          console.error('Submission error:', error);
          submitBtn.innerHTML = originalBtnHTML;
          submitBtn.disabled = false;
          setStatus('Your inquiry was not sent.', '#E8803A');
          offerEmail();
        });
    });
  });

  /* ---------- ACTIVE SECTION HIGHLIGHT IN NAV ---------- */
  ready(function () {
    if (!('IntersectionObserver' in window)) return;
    var links = document.querySelectorAll('.nav-link');
    var byId = new Map();
    links.forEach(function (l) {
      var href = l.getAttribute('href') || '';
      if (href.charAt(0) === '#') byId.set(href.slice(1), l);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var active = byId.get(en.target.id);
        if (!active) return;
        links.forEach(function (l) { l.removeAttribute('aria-current'); });
        active.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    byId.forEach(function (l, id) {
      var section = document.getElementById(id);
      if (section) io.observe(section);
    });
  });

  /* ---------- OPEN COLLAPSED DETAILS BEFORE PRINTING ---------- */
  (function () {
    var reopened = [];
    window.addEventListener('beforeprint', function () {
      reopened = [];
      document.querySelectorAll('details:not([open])').forEach(function (d) {
        d.setAttribute('open', '');
        reopened.push(d);
      });
    });
    window.addEventListener('afterprint', function () {
      reopened.forEach(function (d) { d.removeAttribute('open'); });
      reopened = [];
    });
  })();

  /* ---------- OPEN COLLAPSED DETAILS WHEN A LINK POINTS INSIDE THEM ---------- */
  ready(function () {
    function openFor(el) {
      var node = el;
      while (node) {
        if (node.tagName === 'DETAILS') node.open = true;
        node = node.parentElement;
      }
    }
    function handleHash() {
      var id = window.location.hash.slice(1);
      var target = id ? document.getElementById(id) : null;
      if (target) openFor(target);
    }
    document.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) return;
      var id = link.getAttribute('href').slice(1);
      var target = id ? document.getElementById(id) : null;
      if (target) openFor(target);
    });
    window.addEventListener('hashchange', handleHash);
    handleHash();
  });

  /* ---------- PREFILL THE "EXPLORING" FIELD FROM CTA LINKS ---------- */
  ready(function () {
    var select = document.getElementById('exploring');
    if (!select) return;
    document.querySelectorAll('[data-exploring]').forEach(function (el) {
      el.addEventListener('click', function () {
        var want = el.getAttribute('data-exploring');
        for (var i = 0; i < select.options.length; i++) {
          if (select.options[i].text === want) { select.selectedIndex = i; break; }
        }
      });
    });
  });

  /* ---------- PROJECT REPORTS: in-page, view-only PDF rendering (no download, no external links) ---------- */
  ready(function () {
    var track = document.getElementById('projectTrack');
    if (!track) return;

    var PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
    var FONTS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/standard_fonts/';
    var libPromise = null;
    var docCache = {};

    var CDNS = [PDFJS, 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/'];
    function loadLib() {
      if (libPromise) return libPromise;
      libPromise = new Promise(function (resolve, reject) {
        function load(i) {
          var s = document.createElement('script');
          s.src = CDNS[i] + 'pdf.min.js';
          s.onload = function () {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = CDNS[i] + 'pdf.worker.min.js';
            resolve(window.pdfjsLib);
          };
          s.onerror = function () {
            s.remove();
            if (i + 1 < CDNS.length) return load(i + 1);
            libPromise = null; reject(new Error('viewer library failed'));
          };
          document.head.appendChild(s);
        }
        load(0);
      });
      return libPromise;
    }

    function sourcesFor(card) {
      var list = [card.getAttribute('data-pdf'), card.getAttribute('data-pdf-fallback')];
      return list.filter(Boolean);
    }
    function getDoc(card) {
      var key = card.getAttribute('data-pdf');
      if (docCache[key]) return docCache[key];
      var urls = sourcesFor(card);
      docCache[key] = loadLib().then(function (lib) {
        function attempt(i) {
          return lib.getDocument({ url: urls[i], standardFontDataUrl: FONTS }).promise.catch(function (err) {
            if (i + 1 < urls.length) return attempt(i + 1);
            throw err;
          });
        }
        return attempt(0);
      });
      docCache[key].catch(function () { delete docCache[key]; });
      return docCache[key];
    }

    function renderPage(doc, num, canvas, cssWidth) {
      return doc.getPage(num).then(function (page) {
        var base = page.getViewport({ scale: 1 });
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var scale = cssWidth / base.width;
        var vp = page.getViewport({ scale: scale * dpr });
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        canvas.style.width = Math.floor(vp.width / dpr) + 'px';
        canvas.style.height = Math.floor(vp.height / dpr) + 'px';
        return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      });
    }

    function blockSave(el) {
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    }

    /* ----- card previews (page 1), rendered when near the screen ----- */
    var cards = Array.prototype.slice.call(track.querySelectorAll('.proj-card[data-pdf]'));
    function renderPreview(card) {
      var box = card.querySelector('.deck-preview');
      var canvas = box && box.querySelector('canvas');
      var status = box && box.querySelector('.deck-status');
      if (!box || !canvas) return;
      blockSave(canvas);
      getDoc(card).then(function (doc) {
        return renderPage(doc, 1, canvas, Math.max(box.clientWidth - 2, 200));
      }).then(function () {
        box.classList.add('is-ready');
      }).catch(function (err) {
        console.error('Report preview error:', err);
        if (!status) return;
        status.textContent = err && err.name === 'MissingPDFException'
          ? 'Slide file not found: ' + card.getAttribute('data-pdf') + '. Upload it next to index.html.'
          : 'Preview unavailable right now (' + ((err && err.message) || 'unknown error') + '). Select "View slides" to try again.';
      });
    }
    if ('IntersectionObserver' in window) {
      var pio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { renderPreview(en.target); pio.unobserve(en.target); }
        });
      }, { rootMargin: '900px 0px' });
      cards.forEach(function (c) { pio.observe(c); });
    } else {
      cards.forEach(renderPreview);
    }

    /* ----- full viewer ----- */
    var modal = document.getElementById('reportModal');
    var body = document.getElementById('reportModalBody');
    var pages = document.getElementById('reportPages');
    var msg = document.getElementById('reportModalMsg');
    var heading = document.getElementById('reportModalTitle');
    var counter = document.getElementById('reportModalPage');
    var closeBtn = document.getElementById('reportModalClose');
    var current = null, token = 0, lastTrigger = null, pageIO = null, total = 0;

    // Fit a whole 16:9 slide on screen.
    function pageWidth() { return Math.max(280, Math.min(body.clientWidth - 24, 1200, (body.clientHeight - 40) * 16 / 9)); }

    function buildPages(doc, myToken) {
      pages.innerHTML = '';
      if (pageIO) pageIO.disconnect();
      total = doc.numPages;
      counter.textContent = 'Page 1 / ' + total;
      var width = pageWidth();
      doc.getPage(1).then(function (first) {
        if (myToken !== token) return;
        var base = first.getViewport({ scale: 1 });
        var ratio = base.height / base.width;
        pageIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            var wrap = en.target;
            pageIO.unobserve(wrap);
            var canvas = document.createElement('canvas');
            blockSave(canvas);
            renderPage(doc, Number(wrap.getAttribute('data-page')), canvas, width).then(function () {
              if (myToken !== token) return;
              wrap.style.height = '';
              wrap.appendChild(canvas);
            }).catch(function (err) { console.error('Page render error:', err); });
          });
        }, { root: body, rootMargin: '300px 0px' });
        for (var i = 1; i <= total; i++) {
          var wrap = document.createElement('div');
          wrap.className = 'report-page';
          wrap.setAttribute('data-page', i);
          wrap.style.width = width + 'px';
          wrap.style.height = Math.round(width * ratio) + 'px';
          pages.appendChild(wrap);
          pageIO.observe(wrap);
        }
      });
    }

    function updateCounter() {
      var wraps = pages.children;
      var top = body.getBoundingClientRect().top + body.clientHeight * 0.35;
      var n = 1;
      for (var i = 0; i < wraps.length; i++) {
        if (wraps[i].getBoundingClientRect().bottom > top) { n = i + 1; break; }
        n = i + 1;
      }
      if (total) counter.textContent = 'Page ' + n + ' / ' + total;
    }
    body.addEventListener('scroll', updateCounter, { passive: true });

    function openViewer(card, trigger) {
      lastTrigger = trigger;
      current = card;
      token++;
      var myToken = token;
      heading.textContent = card.getAttribute('data-title') || 'Report';
      counter.textContent = '';
      pages.innerHTML = '';
      msg.textContent = 'Loading report…';
      body.scrollTop = 0;
      modal.hidden = false;
      document.body.classList.add('modal-open');
      closeBtn.focus();
      getDoc(card).then(function (doc) {
        if (myToken !== token) return;
        msg.textContent = '';
        buildPages(doc, myToken);
      }).catch(function (err) {
        console.error('Report viewer error:', err);
        if (myToken === token) msg.textContent = 'This report could not be loaded right now. Please try again, or contact mark.recio@marec.site.';
      });
    }
    function closeViewer() {
      if (modal.hidden) return;
      modal.hidden = true;
      token++;
      current = null;
      total = 0;
      if (pageIO) pageIO.disconnect();
      pages.innerHTML = '';
      document.body.classList.remove('modal-open');
      if (lastTrigger) lastTrigger.focus();
    }

    track.querySelectorAll('[data-open-report]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var card = btn.closest('.proj-card');
        if (card) openViewer(card, btn);
      });
    });
    closeBtn.addEventListener('click', closeViewer);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeViewer(); });
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') { closeViewer(); return; }
      if (e.key !== 'Tab') return;
      var next = document.activeElement === closeBtn ? body : closeBtn;
      e.preventDefault();
      next.focus();
    });

    var rt = null;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        if (current && !modal.hidden) {
          var card = current, myToken = ++token;
          getDoc(card).then(function (doc) { if (myToken === token) buildPages(doc, myToken); });
        }
      }, 250);
    }, { passive: true });
  });

  /* ---------- FOOTER YEAR ---------- */
  ready(function () {
    var y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
  });

  /* ---------- LEAD SOURCE CAPTURE ---------- */
  ready(function () {
    var field = document.getElementById('leadSource');
    if (!field) return;
    var parts = [];
    try {
      var q = new URLSearchParams(window.location.search);
      ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) {
        if (q.get(k)) parts.push(k + '=' + q.get(k).slice(0, 60));
      });
      if (document.referrer) {
        var host = new URL(document.referrer).hostname;
        if (host && host !== window.location.hostname) parts.push('referrer=' + host);
      }
    } catch (err) { /* keep default value */ }
    if (parts.length) field.value = parts.join(' | ');
  });
})();
