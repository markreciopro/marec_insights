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
    var honeypot = document.getElementById('company');
    var defaultStatus = statusMsg ? statusMsg.textContent : '';
    var resetTimer = null;

    function setStatus(text, color) {
      if (!statusMsg) return;
      statusMsg.textContent = text;
      statusMsg.style.color = color || '';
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

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      })
        .then(function (response) {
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
          console.error('Submission error:', error);
          submitBtn.innerHTML = originalBtnHTML;
          submitBtn.disabled = false;
          setStatus('Submission failed. Email directly at mark.recio@marec.site.', '#E8803A');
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

  /* ---------- PROJECT STREAM: lazy report viewers + drag to browse ---------- */
  ready(function () {
    var track = document.getElementById('projectTrack');
    if (!track) return;

    /* load each embedded viewer only when it nears the screen */
    var frames = track.querySelectorAll('iframe[data-src]');
    function load(f) { if (f.dataset.src) { f.src = f.dataset.src; f.removeAttribute('data-src'); } }
    if ('IntersectionObserver' in window) {
      var fio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { load(en.target); fio.unobserve(en.target); }
        });
      }, { rootMargin: '0px 400px 400px 400px' });
      frames.forEach(function (f) { fio.observe(f); });
    } else {
      frames.forEach(load);
    }

    /* mouse drag (touch and trackpad already scroll natively) */
    var down = false, moved = false, startX = 0, startLeft = 0;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (e.target.closest && e.target.closest('iframe')) return;
      down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add('is-dragging'); }
      if (moved) track.scrollLeft = startLeft - dx;
    });
    function endDrag() {
      if (!down) return;
      down = false;
      if (moved) setTimeout(function () { track.classList.remove('is-dragging'); }, 0);
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });

    /* keyboard browsing */
    track.addEventListener('keydown', function (e) {
      if (e.target !== track) return;
      var card = track.querySelector('.proj-card');
      var step = card ? card.getBoundingClientRect().width + 16 : track.clientWidth * 0.8;
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step, behavior: REDUCE ? 'auto' : 'smooth' }); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step, behavior: REDUCE ? 'auto' : 'smooth' }); }
    });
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
