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
          set("Payment received", "Thank you. You're all set.",
            "A receipt is on its way" + (s.email ? " to " + s.email : "") + ". We'll reach out within one business day with next steps.");
        } else if (s.status === "open") {
          location.replace("/checkout");
        } else {
          set("Something went wrong", "We couldn't confirm that payment.", "No worries: call or text us and we'll sort it out.");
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
  var plan = data[params.get("plan")] ? params.get("plan") : "starter";
  var step = params.get("step") === "launch" ? "launch" : "deposit";
  var select = document.getElementById("co-plan");
  var stepBtns = document.querySelectorAll(".co-step");
  var current = null;
  var seq = 0;

  function summary() {
    var p = data[plan];
    var half = p.setup / 2;
    document.getElementById("co-title").textContent = (plan === "website" ? "Your website" : "The " + p.name + " plan") + ": " + (step === "deposit" ? "deposit." : "launch payment.");
    var rows = step === "deposit"
      ? [["Website build, first 50%", money(half)], ["Due today", money(half)]]
      : [["Website build, second 50%", money(half)], [p.monthlyLabel + ", first month", money(p.monthly)], ["Due today", money(half + p.monthly)], ["Then monthly", money(p.monthly) + "/mo"]];
    document.getElementById("co-lines").innerHTML = rows.map(function (r, i) {
      var cls = r[0] === "Due today" ? ' class="co-total"' : "";
      return "<div" + cls + "><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>";
    }).join("");
    document.getElementById("co-note").textContent = step === "deposit"
      ? "The other 50% and your monthly plan start when your site goes live."
      : "Monthly billing renews automatically. 3-month minimum, then cancel any time with 30 days' notice.";
    select.value = plan;
    stepBtns.forEach(function (b) {
      var on = b.dataset.step === step;
      b.classList.toggle("on", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
  }

  function fail(msg) {
    box.innerHTML = "";
    var p = document.createElement("p");
    p.className = "co-error";
    p.textContent = msg;
    box.appendChild(p);
  }

  function mount() {
    var mine = ++seq;
    summary();
    history.replaceState(null, "", "/checkout?plan=" + plan + "&step=" + step);
    if (current) { current.destroy(); current = null; }
    box.innerHTML = '<p class="co-loading">Loading secure checkout…</p>';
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
      .catch(function (e) { if (mine === seq) fail(e.message || "Checkout is unavailable right now. Please call or text us."); });
  }

  select.addEventListener("change", function () { plan = select.value; mount(); });
  stepBtns.forEach(function (b) {
    b.addEventListener("click", function () { if (b.dataset.step !== step) { step = b.dataset.step; mount(); } });
  });
  if (window.Stripe) mount();
  else window.addEventListener("load", mount);
})();
