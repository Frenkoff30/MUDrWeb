/* ============================================================
   MUDr. Hana Pudilová – Dětská ordinace Hlinsko
   ============================================================ */
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");

  /* ---------- Ordinační doba (den v týdnu: 1 = pondělí … 5 = pátek) ---------- */
  var HOURS = {
    1: { sick: [["8:00", "10:00"]], invited: [["10:00", "11:30"], ["12:30", "15:00"]] },
    2: { sick: [["8:00", "10:00"]], invited: [["10:00", "11:30"], ["12:30", "15:00"]] },
    3: { sick: [["8:00", "10:00"]], invited: [["10:00", "11:30"]] },
    4: { sick: [["8:00", "10:00"]], invited: [["10:00", "11:30"], ["12:30", "18:00"]] },
    5: { sick: [["8:00", "10:00"]], invited: [["10:00", "12:30"]] }
  };

  var DAY_NAMES = ["neděle", "pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota"];

  function toMinutes(str) {
    var parts = str.split(":");
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  }

  function inRange(now, range) {
    return now >= toMinutes(range[0]) && now < toMinutes(range[1]);
  }

  /* ---------- Stavová karta v hero ---------- */
  function renderStatusCard() {
    var indicator = document.getElementById("status-indicator");
    var title = document.getElementById("status-title");
    var sub = document.getElementById("status-sub");
    var hoursBox = document.getElementById("status-hours");
    if (!indicator || !title || !sub || !hoursBox) return;

    var now = new Date();
    var day = now.getDay();
    var minutes = now.getHours() * 60 + now.getMinutes();
    var today = HOURS[day];

    title.textContent = "Dnes je " + DAY_NAMES[day];

    if (!today) {
      // Víkend
      indicator.classList.add("is-closed");
      sub.textContent = "Dnes máme zavřeno";
      hoursBox.innerHTML =
        '<p class="closed-msg">O víkendu se na vás těšíme zase v pondělí od 8:00.<br>Pro akutní stavy volejte pohotovost (LSPP).</p>';
      return;
    }

    // Sestavení řádků s dnešními hodinami
    var html = "";
    html += rowHtml("Pro nemocné", today.sick);
    html += rowHtml("Pro objednané", today.invited);
    hoursBox.innerHTML = html;

    var openSick = today.sick.some(function (r) { return inRange(minutes, r); });
    var openInvited = today.invited.some(function (r) { return inRange(minutes, r); });

    if (openSick) {
      indicator.classList.add("is-open");
      sub.textContent = "Otevřeno, ošetřujeme nemocné pacienty";
    } else if (openInvited) {
      indicator.classList.add("is-open");
      sub.textContent = "Otevřeno, pro objednané";
    } else {
      indicator.classList.add("is-closed");
      var lastEnd = toMinutes(today.invited[today.invited.length - 1][1]);
      sub.textContent = minutes < toMinutes("8:00")
        ? "Zavřeno, otevíráme v 8:00"
        : (minutes >= lastEnd ? "Dnes už máme zavřeno" : "Právě máme přestávku");
    }
  }

  function rowHtml(label, ranges) {
    var times = ranges
      .map(function (r) { return r[0] + " – " + r[1]; })
      .join(" · ");
    return '<div class="row"><span>' + label + "</span><strong>" + times + "</strong></div>";
  }

  /* ---------- Zvýraznění dnešního dne v tabulce ---------- */
  function highlightToday() {
    var day = new Date().getDay();
    var row = document.querySelector('#hours-table tr[data-day="' + day + '"]');
    if (!row) return;
    row.classList.add("is-today");
    var th = row.querySelector("th");
    if (th) {
      var chip = document.createElement("span");
      chip.className = "today-chip";
      chip.textContent = "Dnes";
      th.appendChild(chip);
    }
  }

  /* ---------- Mobilní menu ---------- */
  function initNav() {
    var toggle = document.getElementById("nav-toggle");
    var nav = document.getElementById("main-nav");
    if (!toggle || !nav) return;

    function close() {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Otevřít menu");
    }

    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Zavřít menu" : "Otevřít menu");
    });

    // Zavřít po kliknutí na odkaz
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", close);
    });

    // Zavřít klávesou Escape
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
  }

  /* ---------- Stín hlavičky při scrollu + tlačítko nahoru ---------- */
  function initScrollUi() {
    var header = document.getElementById("site-header");
    var backToTop = document.getElementById("back-to-top");

    function onScroll() {
      var y = window.scrollY;
      if (header) header.classList.toggle("is-scrolled", y > 8);
      if (backToTop) backToTop.classList.toggle("is-visible", y > 600);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (backToTop) {
      backToTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  /* ---------- Aktivní odkaz v navigaci ---------- */
  function initActiveNav() {
    var links = document.querySelectorAll(".nav-link");
    if (!links.length || !("IntersectionObserver" in window)) return;

    var map = {};
    links.forEach(function (link) {
      var id = link.getAttribute("href").slice(1);
      var section = document.getElementById(id);
      if (section) map[id] = link;
    });

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && map[entry.target.id]) {
            links.forEach(function (l) { l.classList.remove("is-active"); });
            map[entry.target.id].classList.add("is-active");
          }
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );

    Object.keys(map).forEach(function (id) {
      observer.observe(document.getElementById(id));
    });
  }

  /* ---------- Jemné scroll-reveal animace ---------- */
  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("in-view"); });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    items.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- Rok v patičce ---------- */
  function setYear() {
    var el = document.getElementById("year");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  /* ---------- Start ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    renderStatusCard();
    highlightToday();
    initNav();
    initScrollUi();
    initActiveNav();
    initReveal();
    setYear();
  });
})();
