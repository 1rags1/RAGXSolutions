(function () {
  "use strict";

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
  document.querySelectorAll("[data-today]").forEach(function (el) {
    el.textContent = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  });

  var form = document.getElementById("quoteForm");
  if (!form) return;
  var status = form.querySelector(".form-status");
  var button = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    status.className = "form-status";

    var missing = Array.prototype.filter.call(form.querySelectorAll("[required]"), function (el) {
      return !el.value.trim();
    });
    if (missing.length) {
      status.textContent = "Please add your name, phone and what you need.";
      status.classList.add("error");
      missing[0].focus();
      return;
    }

    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
    data.smsConsent = form.elements.smsConsent.checked;
    data.page = location.pathname;

    // Demo sites never send anything: they only show what the owner's customer would see.
    if (form.dataset.demo === "true") {
      status.textContent = "Thanks, " + (data.name.split(" ")[0] || "there") +
        "! On a live site this request goes straight to the owner's phone, and you'd get a text within a minute. (Demo: nothing was sent.)";
      status.classList.add("success");
      form.reset();
      return;
    }

    button.disabled = true;
    fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    })
      .then(function (res) {
        if (!res.ok) throw new Error();
        status.textContent = "Got it! We'll get back to you shortly.";
        status.classList.add("success");
        form.reset();
      })
      .catch(function () {
        status.textContent = "That didn't go through. Please call us instead.";
        status.classList.add("error");
      })
      .finally(function () { button.disabled = false; });
  });
})();
