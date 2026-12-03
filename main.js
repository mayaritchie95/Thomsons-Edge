/* Thomson's Edge — interactions */
(function () {
  "use strict";

  // Sticky header state
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (!header) return;
    if (window.scrollY > 40) header.classList.add("scrolled");
    else header.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Mobile nav toggle
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      nav.classList.toggle("open");
      var expanded = nav.classList.contains("open");
      toggle.setAttribute("aria-expanded", expanded);
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Reveal on scroll
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      // threshold 0 + bottom margin: tall sections (like the project grid)
      // can never be 12% on screen at once, so trigger as soon as the top edge
      // comes a little way into view instead.
      { threshold: 0, rootMargin: "0px 0px -8% 0px" }
    );
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  // Contact form: posts to a form endpoint when configured, else falls back to mailto.
  var form = document.getElementById("contact-form");
  if (form) {
    var status = form.querySelector(".form-status");
    var submitBtn = form.querySelector("button[type=submit]");

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var data = new FormData(form);

      // Honeypot: if a bot filled the hidden "company" field, silently drop it.
      if ((data.get("company") || "").toString().trim() !== "") {
        setStatus("Thank you — your enquiry has been sent.", "ok");
        form.reset();
        return;
      }

      var name = (data.get("name") || "").toString().trim();
      var email = (data.get("email") || "").toString().trim();
      if (!name || !email) {
        setStatus("Please add your name and email so we can reach you.", "err");
        return;
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        setStatus("That email address doesn't look quite right.", "err");
        return;
      }

      var endpoint = (form.getAttribute("data-endpoint") || "").trim();

      // Build a plain-text version used for the mailto fallback / readability.
      var lines = [
        "New enquiry from thomsonsedge.com",
        "----------------------------------",
        "Name: " + name,
        "Email: " + email,
        "Phone: " + (data.get("phone") || ""),
        "Service: " + (data.get("service") || ""),
        "Timeframe: " + (data.get("timeframe") || ""),
        "Investment level: " + (data.get("investment") || ""),
        "Project location: " + (data.get("location") || ""),
        "",
        "What they're hoping to achieve:",
        (data.get("message") || "")
      ];
      var subject = "Website enquiry — " + name;

      if (endpoint) {
        // Submit in the background via Formspree-style JSON endpoint.
        var url = /^https?:\/\//.test(endpoint)
          ? endpoint
          : "https://formspree.io/f/" + endpoint;

        data.append("_subject", subject);
        data.delete("company"); // don't forward the honeypot

        setBusy(true);
        setStatus("Sending your enquiry…", "");

        fetch(url, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" }
        })
          .then(function (res) {
            if (res.ok) {
              setStatus(
                "Thank you, " + name.split(" ")[0] +
                  ". Your enquiry is on its way — we'll be in touch shortly.",
                "ok"
              );
              form.reset();
            } else {
              return res.json().then(function () {
                throw new Error("bad status");
              });
            }
          })
          .catch(function () {
            // Network / endpoint error → fall back to mailto so nothing is lost.
            openMailto(subject, lines);
            setStatus(
              "We couldn't send that automatically, so your email app is opening instead. " +
                "Or email info@thomsonsedge.com directly.",
              "err"
            );
          })
          .finally(function () {
            setBusy(false);
          });
      } else {
        // No endpoint configured yet → open the visitor's email app.
        openMailto(subject, lines);
        setStatus(
          "Thank you, " + name.split(" ")[0] +
            ". Your email app is opening so you can send this to our team. " +
            "Prefer to skip it? Email info@thomsonsedge.com directly.",
          "ok"
        );
      }
    });

    function openMailto(subject, lines) {
      var mailto =
        "mailto:info@thomsonsedge.com?cc=sarah@thomsonsedge.com&subject=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(lines.join("\n"));
      window.location.href = mailto;
    }

    function setBusy(on) {
      if (!submitBtn) return;
      submitBtn.disabled = on;
      submitBtn.textContent = on ? "Sending…" : "Send Enquiry";
    }

    function setStatus(msg, type) {
      if (!status) return;
      status.textContent = msg;
      status.className = "form-status " + type;
    }
  }

  // FAQ accordion
  var faqItems = document.querySelectorAll(".faq__item");
  faqItems.forEach(function (item) {
    var btn = item.querySelector(".faq__q");
    var panel = item.querySelector(".faq__a");
    if (!btn || !panel) return;
    btn.addEventListener("click", function () {
      var isOpen = item.getAttribute("aria-expanded") === "true";
      if (isOpen) {
        item.setAttribute("aria-expanded", "false");
        btn.setAttribute("aria-expanded", "false");
        panel.style.maxHeight = null;
      } else {
        item.setAttribute("aria-expanded", "true");
        btn.setAttribute("aria-expanded", "true");
        panel.style.maxHeight = panel.scrollHeight + "px";
      }
    });
  });

  // Services dropdown: smooth-scroll to section on the services page, reveal target
  function revealSection(el) {
    if (!el) return;
    el.querySelectorAll(".reveal").forEach(function (r) { r.classList.add("in"); });
  }
  var onServicesPage = /\/services(\.html)?$/.test(window.location.pathname);

  // If we arrived with a hash (e.g. /services.html#design), reveal that section
  if (onServicesPage && window.location.hash) {
    var initial = document.querySelector(window.location.hash);
    if (initial) {
      revealSection(initial);
      // Re-scroll after layout settles so the header offset is respected
      setTimeout(function () {
        initial.scrollIntoView({ behavior: "auto", block: "start" });
      }, 60);
    }
  }

  // Dropdown links
  document.querySelectorAll('.nav-dropdown__menu a[href*="#"]').forEach(function (link) {
    link.addEventListener("click", function (ev) {
      var url = new URL(link.href, window.location.origin);
      var samePage = url.pathname === window.location.pathname;
      if (samePage && url.hash) {
        var target = document.querySelector(url.hash);
        if (target) {
          ev.preventDefault();
          revealSection(target);
          target.scrollIntoView({ behavior: "smooth", block: "start" });
          history.pushState(null, "", url.hash);
          // close mobile menu if open
          if (nav && nav.classList.contains("open")) {
            nav.classList.remove("open");
            if (toggle) toggle.setAttribute("aria-expanded", "false");
          }
        }
      }
      // cross-page links fall through to normal navigation (hash handled on load)
    });
  });

  // Project filters
  var filterBtns = document.querySelectorAll(".proj-filter");
  if (filterBtns.length) {
    var projCards = document.querySelectorAll(".proj[data-cat]");
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.getAttribute("data-filter");
        filterBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        projCards.forEach(function (c) {
          c.hidden = !(f === "all" || c.getAttribute("data-cat") === f);
        });
      });
    });
  }

  // Gallery lightbox / carousel. Full-size images load only when opened,
  // and only the current photo plus its neighbours are fetched.
  var dataEl = document.getElementById("gallery-data");
  if (dataEl) {
    var galleries = {};
    try { galleries = JSON.parse(dataEl.textContent); } catch (e) {}

    var lb, stage, figure, capEl, countEl, titleEl, metaEl, strip, prevBtn, nextBtn, closeBtn;
    var current = null, index = 0, lastFocus = null, mediaEl = null;
    var ICON_PREV = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    var ICON_NEXT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
    var ICON_X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

    function build() {
      lb = document.createElement("div");
      lb.className = "lb";
      lb.setAttribute("role", "dialog");
      lb.setAttribute("aria-modal", "true");
      lb.setAttribute("aria-labelledby", "lb-title");
      lb.innerHTML =
        '<div class="lb__top"><div><h2 class="lb__title" id="lb-title"></h2><span class="lb__meta"></span></div>' +
        '<div class="lb__right"><span class="lb__count" aria-live="polite"></span>' +
        '<button type="button" class="lb__btn lb__close" aria-label="Close gallery">' + ICON_X + '</button></div></div>' +
        '<div class="lb__stage"><span class="lb__spin" aria-hidden="true"></span>' +
        '<button type="button" class="lb__btn lb__nav lb__nav--prev" aria-label="Previous photo">' + ICON_PREV + '</button>' +
        '<figure class="lb__figure"><figcaption class="lb__cap"></figcaption></figure>' +
        '<button type="button" class="lb__btn lb__nav lb__nav--next" aria-label="Next photo">' + ICON_NEXT + '</button></div>' +
        '<div class="lb__strip" role="tablist" aria-label="Photos in this project"></div>';
      document.body.appendChild(lb);
      stage = lb.querySelector(".lb__stage");
      figure = lb.querySelector(".lb__figure");
      capEl = lb.querySelector(".lb__cap");
      countEl = lb.querySelector(".lb__count");
      titleEl = lb.querySelector(".lb__title");
      metaEl = lb.querySelector(".lb__meta");
      strip = lb.querySelector(".lb__strip");
      prevBtn = lb.querySelector(".lb__nav--prev");
      nextBtn = lb.querySelector(".lb__nav--next");
      closeBtn = lb.querySelector(".lb__close");

      prevBtn.addEventListener("click", function () { go(index - 1); });
      nextBtn.addEventListener("click", function () { go(index + 1); });
      closeBtn.addEventListener("click", close);
      stage.addEventListener("click", function (e) { if (e.target === stage) close(); });

      // Swipe
      var x0 = null, y0 = null;
      stage.addEventListener("touchstart", function (e) {
        x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
      }, { passive: true });
      stage.addEventListener("touchend", function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
        x0 = null;
      }, { passive: true });

      document.addEventListener("keydown", function (e) {
        if (!lb.classList.contains("is-open")) return;
        if (e.key === "Escape") close();
        else if (e.key === "ArrowRight") go(index + 1);
        else if (e.key === "ArrowLeft") go(index - 1);
        else if (e.key === "Tab") {
          var f = lb.querySelectorAll("button:not([hidden]), video");
          var vis = Array.prototype.filter.call(f, function (el) { return el.offsetParent !== null; });
          if (!vis.length) return;
          var first = vis[0], last = vis[vis.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
    }

    function preload(i) {
      var s = current.slides[i];
      if (s && s.src && !s._pre) { var im = new Image(); im.decoding = "async"; im.src = s.src; s._pre = true; }
    }

    function render() {
      var s = current.slides[index], n = current.slides.length;
      if (mediaEl) {
        if (mediaEl.tagName === "VIDEO") mediaEl.pause();
        mediaEl.remove();
      }
      lb.classList.add("is-loading");
      if (s.video) {
        mediaEl = document.createElement("video");
        mediaEl.controls = true;
        mediaEl.playsInline = true;
        mediaEl.preload = "none";
        mediaEl.poster = s.poster || "";
        mediaEl.src = s.video;
        mediaEl.setAttribute("aria-label", s.alt || "");
        mediaEl.className = "lb__media is-loaded";
        lb.classList.remove("is-loading");
      } else {
        mediaEl = document.createElement("img");
        mediaEl.className = "lb__media";
        mediaEl.alt = s.alt || "";
        mediaEl.decoding = "async";
        if (s.w && s.h) { mediaEl.width = s.w; mediaEl.height = s.h; }
        var me = mediaEl;
        me.onload = function () { me.classList.add("is-loaded"); if (me === mediaEl) lb.classList.remove("is-loading"); };
        me.onerror = function () { if (me === mediaEl) lb.classList.remove("is-loading"); };
        me.src = s.src;
      }
      figure.insertBefore(mediaEl, capEl);
      capEl.innerHTML = "";
      if (s.tag) {
        var t = document.createElement("span"); t.className = "lb__tag"; t.textContent = s.tag; capEl.appendChild(t);
      }
      capEl.appendChild(document.createTextNode(s.alt || ""));
      countEl.textContent = (index + 1) + " / " + n;
      var thumbs = strip.children;
      for (var k = 0; k < thumbs.length; k++) {
        var on = k === index;
        thumbs[k].classList.toggle("is-current", on);
        thumbs[k].setAttribute("aria-selected", on ? "true" : "false");
      }
      var cur = thumbs[index];
      if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      if (n > 1) { preload((index + 1) % n); preload((index - 1 + n) % n); }
    }

    function go(i) {
      if (!current) return;
      var n = current.slides.length;
      if (n < 2) return;
      index = (i + n) % n;
      render();
    }

    function open(id, start) {
      var g = galleries[id];
      if (!g || !g.slides || !g.slides.length) return;
      if (!lb) build();
      current = g;
      index = Math.min(Math.max(start || 0, 0), g.slides.length - 1);
      lastFocus = document.activeElement;
      titleEl.textContent = g.title || "";
      metaEl.textContent = g.meta || "";
      lb.classList.toggle("lb--single", g.slides.length < 2);
      strip.innerHTML = "";
      g.slides.forEach(function (s, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "lb__thumb";
        b.setAttribute("role", "tab");
        b.setAttribute("aria-label", "Photo " + (i + 1) + (s.tag ? " (" + s.tag + ")" : ""));
        var im = document.createElement("img");
        im.src = s.thumb || s.src;
        im.alt = "";
        im.loading = "lazy";
        im.decoding = "async";
        b.appendChild(im);
        b.addEventListener("click", function () { index = i; render(); });
        strip.appendChild(b);
      });
      render();
      document.body.classList.add("lb-lock");
      lb.classList.add("is-open");
      closeBtn.focus({ preventScroll: true });
    }

    function close() {
      if (!lb) return;
      lb.classList.remove("is-open");
      document.body.classList.remove("lb-lock");
      if (mediaEl && mediaEl.tagName === "VIDEO") mediaEl.pause();
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }

    document.addEventListener("click", function (e) {
      var trigger = e.target.closest ? e.target.closest("[data-gallery]") : null;
      if (!trigger) return;
      e.preventDefault();
      open(trigger.getAttribute("data-gallery"), parseInt(trigger.getAttribute("data-start") || "0", 10));
    });
  }

  // Footer year
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
