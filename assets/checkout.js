// RAGX embedded Stripe Checkout. Runs on /checkout and /checkout-complete.
(function () {
  "use strict";
  var API = "/api/checkout";
  var money = function (n) { return "$" + n.toLocaleString("en-US"); };

  // Thank-you page
  var doneTitle = document.getElementById("done-title");
  if (doneTitle) {
    var id = new URLSearchParams(location.search).get("session_id") || "";
    var set = function (k, t, l) {
      document.getElementById("done-kicker").textContent = k;
      doneTitle.textContent = t;
      document.getElementById("done-lead").textContent = l;
    };
    fetch(API + "?session_id=" + encodeURIComponent(id))
      .then(function (r) { return r.json(); })
      .then(function (s) {
        if (s.status === "complete") {
          var where = s.email ? " We'll use " + s.email + " and the phone number you gave." : "";
          var next = s.step === "launch"
            ? "Your monthly plan is now active and renews automatically. Questions? Call or text us any time."
            : "We'll contact you within one business day to go over your business and send the one-page agreement." + where;
          if (s.paid) set("Payment received", "Thank you. You're all set.", next);
          else set("Payment started", "Thank you. Your bank is processing it.", "Bank payments can take a few days to clear. " + next);
        } else if (s.status === "open") {
          location.replace("/checkout" + (s.plan ? "?plan=" + encodeURIComponent(s.plan) + (s.step === "launch" ? "&step=launch" : "") : ""));
        } else {
          set("Something went wrong", "We couldn't confirm that payment.", "Call or text us before trying again and we'll check it for you.");
        }
      })
      .catch(function () {
        set("Something went wrong", "We couldn't confirm that payment.", "Call or text us and we'll check it for you.");
      });
    return;
  }

  var box = document.getElementById("checkout");
  if (!box) return;
  var data = JSON.parse(document.getElementById("co-data").textContent);
  var params = new URLSearchParams(location.search);
  var listed = Object.keys(data).filter(function (k) { return data[k].listed; });
  var has = function (k) { return Object.prototype.hasOwnProperty.call(data, k); };
  var plan = has(params.get("plan")) ? params.get("plan") : null;
  if (!plan && listed.length === 1) plan = listed[0]; // nothing to choose, so go straight to the card form
  // The launch payment (second half + first month) only opens from a link we send, never from the picker.
  var step = plan && params.get("step") === "launch" ? "launch" : "deposit";
  var radios = Array.prototype.slice.call(document.querySelectorAll('input[name="plan"]'));
  var $ = function (id) { return document.getElementById(id); };
  var current = null;
  var seq = 0;

  function summary() {
    var p = data[plan];
    var half = p.setup / 2;
    var name = plan === "website" ? "your website" : "the " + p.name + " plan";
    var rows;
    if (step === "launch") {
      $("co-title").textContent = "Launch payment for " + name + ".";
      $("co-lead").textContent = "Your site is ready. This covers the second half of the build and your first month.";
      $("co-opts").hidden = true;
      $("co-next").hidden = true;
      $("co-help").hidden = true;
      $("co-pay-h").textContent = "Pay securely";
      rows = [["Website build, second 50%", money(half)], [p.monthlyLabel + ", first month", money(p.monthly)], ["Due today", money(half + p.monthly)], ["Then monthly", money(p.monthly) + "/mo"]];
      $("co-note").textContent = "Monthly billing renews automatically. 3-month minimum, then cancel any time with 30 days' notice.";
    } else {
      $("co-title").textContent = "Start " + name + ".";
      $("co-texting").hidden = plan !== "growth" && plan !== "pro";
      rows = [["Website build, first 50%", money(half)], ["Due today", money(half)], ["At launch: other 50% + first month", money(half + p.monthly)], ["Then monthly", money(p.monthly) + "/mo"]];
      $("co-note").textContent = "Today you only pay the deposit. Nothing else is charged until your site is ready to launch.";
    }
    $("co-lines").hidden = false;
    $("co-lines").innerHTML = rows.map(function (r) {
      return "<div" + (r[0] === "Due today" ? ' class="co-total"' : "") + "><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>";
    }).join("");
    radios.forEach(function (r) {
      r.checked = r.value === plan;
      if (r.checked) r.closest("label").hidden = false; // a plan sold by link only still shows when linked to
    });
  }

  function fail(msg) {
    box.innerHTML = '<div class="co-error" role="alert"><p></p><p><button type="button" class="btn btn-ink">Try again</button></p><p>Or call or text <a href="tel:+14693149514">(469) 314-9514</a> and we\'ll take care of it.</p></div>';
    box.querySelector("p").textContent = msg;
    box.querySelector("button").addEventListener("click", function () {
      if (window.Stripe) mount(); else location.reload();
    });
  }

  function mount() {
    var mine = ++seq;
    summary();
    history.replaceState(null, "", "/checkout?plan=" + plan + (step === "launch" ? "&step=launch" : ""));
    if (current) { current.destroy(); current = null; }
    box.innerHTML = '<p class="co-loading" role="status">Loading secure checkout…</p>';
    fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan: plan, step: step }) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (mine !== seq) return;
        if (!res.clientSecret) throw new Error(res.error || "Checkout is unavailable right now.");
        if (!window.Stripe) throw new Error("Couldn't load secure checkout. Check your connection and refresh.");
        var stripe = window.Stripe(res.publishableKey);
        var opts = { fetchClientSecret: function () { return Promise.resolve(res.clientSecret); } };
        var make = stripe.createEmbeddedCheckoutPage || stripe.initEmbeddedCheckout;
        return make.call(stripe, opts).then(function (co) {
          if (mine !== seq) { co.destroy(); return; }
          box.innerHTML = "";
          current = co;
          co.mount("#checkout");
        });
      })
      .catch(function (e) { if (mine === seq) fail(e.message || "Checkout is unavailable right now."); });
  }

  radios.forEach(function (r) {
    r.addEventListener("change", function () {
      plan = r.value;
      mount();
      // On phones the card form sits below the picker: bring it into view.
      if (window.matchMedia("(max-width: 980px)").matches) $("co-lines").scrollIntoView({ block: "start" });
    });
  });
  if (plan) {
    summary();
    if (window.Stripe) mount();
    else window.addEventListener("load", mount);
  }
})();
