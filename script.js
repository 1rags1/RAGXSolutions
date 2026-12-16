(function () {
  "use strict";

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  var form = document.getElementById("contactForm");
  if (!form) return;
  var status = form.querySelector(".form-status");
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
