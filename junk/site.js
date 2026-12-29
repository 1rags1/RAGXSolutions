(function () {
  "use strict";
  var top = document.getElementById("top");
  var bar = document.querySelector(".bar");
  function onScroll() {
    top.classList.toggle("on", scrollY > 8);
    if (bar) bar.classList.toggle("on", scrollY > innerHeight * 0.9);
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var menu = document.querySelector(".menu");
  var nav = document.getElementById("nav");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
  }
  menu.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); }
  });
  document.addEventListener("click", function (e) { if (!top.contains(e.target)) setMenu(false); });

  // Home: the items you tap carry over to the quote page.
  var start = document.getElementById("start");
  if (start) start.addEventListener("submit", function (e) {
    e.preventDefault();
    var picked = Array.from(start.querySelectorAll(":checked")).map(function (i) { return i.value; });
    location.href = "quote.html" + (picked.length ? "?items=" + encodeURIComponent(picked.join(",")) : "");
  });

  // Home: load size picker.
  function show(r) {
    document.getElementById("load-price").textContent = "$" + r.dataset.price;
    document.getElementById("load-text").textContent = r.dataset.text;
    document.getElementById("load-go").href = "quote.html?size=" + r.value;
    document.querySelectorAll(".loads-pic img").forEach(function (i) { i.hidden = i.dataset.for !== r.value; });
  }
  document.querySelectorAll('input[name="load"]').forEach(function (r) {
    r.addEventListener("change", function () { show(r); });
    if (r.checked) show(r);
  });
})();
