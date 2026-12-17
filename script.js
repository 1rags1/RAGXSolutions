(function () {
  "use strict";

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  // Hero background video: skipped for reduced motion and Save-Data; a smaller file on phones.
  var video = document.getElementById("heroVideo");
  var toggle = document.getElementById("videoToggle");
  if (video) {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var saveData = navigator.connection && navigator.connection.saveData;
    if (!reduce && !saveData) {
      var small = window.matchMedia("(max-width: 700px)").matches;
      if (!small) {
        var webm = document.createElement("source");
        webm.src = video.dataset.srcWebm;
        webm.type = "video/webm";
        video.appendChild(webm);
      }
      var mp4 = document.createElement("source");
      mp4.src = small ? video.dataset.srcMobile : video.dataset.srcDesktop;
      mp4.type = "video/mp4";
      video.appendChild(mp4);
      video.load();
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
      if (toggle) {
        toggle.hidden = false;
        toggle.addEventListener("click", function () {
          if (video.paused) {
            video.play();
            toggle.setAttribute("aria-label", "Pause background video");
            toggle.innerHTML = '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg>';
          } else {
            video.pause();
            toggle.setAttribute("aria-label", "Play background video");
            toggle.innerHTML = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5v11l9-5.5z"/></svg>';
          }
        });
      }
    }
  }

  // Reveal sections as they scroll into view.
  var reveal = document.querySelectorAll("[data-reveal]");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!("IntersectionObserver" in window) || reduceMotion) {
    reveal.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveal.forEach(function (el) { io.observe(el); });
  }

  // "Where are you losing jobs?" tabs
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function select(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(t); });
    t.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var next = tabs[(i + d + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });

  var form = document.getElementById("contactForm");
  if (!form) return;
  var status = form.querySelector(".form-status");

  // Plan buttons link to /?plan=Growth#contact; note the plan in the message box.
  var plan = new URLSearchParams(location.search).get("plan");
  if (plan && /^(Starter|Growth|Pro)$/.test(plan) && !form.elements.message.value) {
    form.elements.message.value = "Interested in the " + plan + " plan.";
  }
  var button = form.querySelector('button[type="submit"]');

  function show(msg, kind) {
    status.textContent = msg;
    status.className = "form-status " + kind;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = form.elements;
    var data = {
      name: f.name.value.trim(),
      business: f.business.value.trim(),
      phone: f.phone.value.trim(),
      email: f.email.value.trim(),
      trade: f.trade.value,
      need: f.need.value,
      message: f.message.value.trim(),
      smsConsent: f.smsConsent.checked
    };

    if (!data.name) { show("Please add your name.", "error"); f.name.focus(); return; }
    if (!data.phone && !data.email) { show("Please add a phone number or email so we can reach you.", "error"); f.phone.focus(); return; }
    if (!data.need) { show("Please choose what you need more of.", "error"); f.need.focus(); return; }

    button.disabled = true;
    button.textContent = "Sending…";
    fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    })
      .then(function (res) {
        if (!res.ok) throw new Error();
        show("Thanks, " + data.name.split(" ")[0] + "! We'll get back to you within one business day.", "success");
        form.reset();
      })
      .catch(function () {
        show("That didn't go through. Please email ragxsolutions@gmail.com instead.", "error");
      })
      .finally(function () {
        button.disabled = false;
        button.textContent = "Send";
      });
  });
})();
