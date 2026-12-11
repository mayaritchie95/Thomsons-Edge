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
      { threshold: 0.12 }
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

  // Project gallery lightbox
  var lb = document.getElementById("lightbox");
  if (lb) {
    var lbImg = lb.querySelector(".lightbox__img");
    var lbTitle = lb.querySelector(".lightbox__title");
    var lbSub = lb.querySelector(".lightbox__sub");
    var lbIndex = lb.querySelector(".lightbox__index");
    var lbTotal = lb.querySelector(".lightbox__total");
    var lbThumbs = lb.querySelector(".lightbox__thumbs");
    var btnClose = lb.querySelector(".lightbox__close");
    var btnPrev = lb.querySelector(".lightbox__nav--prev");
    var btnNext = lb.querySelector(".lightbox__nav--next");
    var photos = [];
    var current = 0;
    var lastFocused = null;

    function showPhoto(i) {
      if (!photos.length) return;
      current = (i + photos.length) % photos.length;
      lbImg.classList.remove("loaded");
      var src = photos[current];
      var pre = new Image();
      pre.onload = function () {
        lbImg.src = src;
        lbImg.classList.add("loaded");
      };
      pre.src = src;
      lbImg.alt = (lbTitle.textContent || "Project") + " photo " + (current + 1);
      lbIndex.textContent = current + 1;
      var thumbs = lbThumbs.querySelectorAll("button");
      thumbs.forEach(function (t, idx) {
        t.classList.toggle("active", idx === current);
        if (idx === current && t.scrollIntoView) t.scrollIntoView({ block: "nearest", inline: "center" });
      });
    }

    function openGallery(btn) {
      try {
        photos = JSON.parse(btn.getAttribute("data-gallery"));
      } catch (e) {
        photos = [];
      }
      if (!photos.length) return;
      lastFocused = btn;
      lbTitle.textContent = btn.getAttribute("data-title") || "";
      // strip HTML entities from meta for display
      var meta = (btn.getAttribute("data-meta") || "").replace(/&middot;/g, "·").replace(/&amp;/g, "&");
      lbSub.textContent = meta;
      lbTotal.textContent = photos.length;
      lb.classList.toggle("single", photos.length <= 1);

      // build thumbnails
      lbThumbs.innerHTML = "";
      if (photos.length > 1) {
        photos.forEach(function (src, idx) {
          var tb = document.createElement("button");
          tb.type = "button";
          tb.setAttribute("aria-label", "View photo " + (idx + 1));
          var im = document.createElement("img");
          im.src = src;
          im.alt = "";
          im.loading = "lazy";
          tb.appendChild(im);
          tb.addEventListener("click", function () { showPhoto(idx); });
          lbThumbs.appendChild(tb);
        });
      }

      showPhoto(0);
      lb.classList.add("open");
      lb.setAttribute("aria-hidden", "false");
      document.body.classList.add("lightbox-open");
      btnClose.focus();
    }

    function closeGallery() {
      lb.classList.remove("open");
      lb.setAttribute("aria-hidden", "true");
      document.body.classList.remove("lightbox-open");
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    document.querySelectorAll(".proj[data-gallery]").forEach(function (btn) {
      btn.addEventListener("click", function () { openGallery(btn); });
    });

    btnClose.addEventListener("click", closeGallery);
    btnPrev.addEventListener("click", function () { showPhoto(current - 1); });
    btnNext.addEventListener("click", function () { showPhoto(current + 1); });
    lb.addEventListener("click", function (e) {
      if (e.target === lb || e.target.classList.contains("lightbox__stage") || e.target.classList.contains("lightbox__figure")) {
        closeGallery();
      }
    });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") closeGallery();
      else if (e.key === "ArrowLeft") showPhoto(current - 1);
      else if (e.key === "ArrowRight") showPhoto(current + 1);
    });

    // basic swipe support
    var sx = 0;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) showPhoto(current + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  // Footer year
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
