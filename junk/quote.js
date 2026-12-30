(function () {
  "use strict";
  var MAX_PHOTOS = 6;
  var form = document.getElementById("form");
  var f = form.elements;
  var input = document.getElementById("photos");
  var thumbs = document.getElementById("thumbs");
  var status = document.getElementById("status");
  var button = form.querySelector("[type=submit]");
  var photos = []; // JPEG data URLs, already shrunk
  var opened = Date.now();
  var busy = false; // photos still being read

  function err(field, msg) {
    document.getElementById("e-" + field).textContent = msg;
    var el = document.getElementById(field);
    if (msg) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
  }

  var picks = Array.from(form.querySelectorAll('input[name="pick"]'));
  var sizes = Array.from(form.querySelectorAll('input[name="size"]'));
  function picked() { return picks.filter(function (p) { return p.checked; }).map(function (p) { return p.value; }); }
  function size() { return sizes.filter(function (r) { return r.checked; })[0]; }

  // Items or a load size chosen on another page arrive in the address.
  var query = new URLSearchParams(location.search);
  var wanted = (query.get("items") || "").split(",");
  picks.forEach(function (p) { if (wanted.indexOf(p.value) > -1) p.checked = true; });
  sizes.forEach(function (r) { if (r.value && r.value === query.get("size")) r.checked = true; });

  function summary() {
    var list = picked();
    var s = size();
    document.getElementById("sum-items").textContent = list.join(", ") || "Tap what you've got and it shows up here.";
    document.getElementById("sum-big").hidden = !s.value;
    document.getElementById("sum-price").textContent = s.value ? "$" + s.dataset.price : "";
    document.getElementById("sum-note").textContent = s.value ? s.dataset.name + ". We'll confirm the exact price from your photos. Sales tax is extra." : "Not sure about size? Photos are enough.";
    document.getElementById("sum-img").src = "img/" + (s.dataset.img || "truck3") + ".webp";
  }
  picks.concat(sizes).forEach(function (i) { i.addEventListener("change", function () { err("items", ""); summary(); }); });
  summary();

  // Shrinks a photo so six fit in one request. Redrawing it also drops hidden data such as GPS location.
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        function draw(side, quality) {
          var k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.naturalWidth * k));
          c.height = Math.max(1, Math.round(img.naturalHeight * k));
          var ctx = c.getContext("2d");
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          return c.toDataURL("image/jpeg", quality);
        }
        var out = draw(1600, 0.75);
        if (out.length > 850000) out = draw(1200, 0.6);
        if (out.length > 850000) out = draw(900, 0.5);
        URL.revokeObjectURL(url);
        if (out.indexOf("data:image/jpeg") === 0) resolve(out); else reject(new Error("encode"));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("decode")); };
      img.src = url;
    });
  }

  function render() {
    thumbs.textContent = "";
    photos.forEach(function (src, i) {
      var li = document.createElement("li");
      var img = document.createElement("img");
      img.src = src;
      img.alt = "Photo " + (i + 1);
      var x = document.createElement("button");
      x.type = "button";
      x.textContent = "×";
      x.setAttribute("aria-label", "Remove photo " + (i + 1));
      x.addEventListener("click", function () { photos.splice(i, 1); err("photos", ""); render(); input.focus(); });
      li.append(img, x);
      thumbs.append(li);
    });
    document.getElementById("drop-text").textContent = photos.length ? "Add more photos" : "Add photos";
  }

  input.addEventListener("change", async function () {
    var files = Array.from(input.files);
    input.value = "";
    if (!files.length || busy) return;
    var room = MAX_PHOTOS - photos.length;
    var msg = files.length > room ? "We can take 6 photos here. Text us the rest." : "";
    busy = true;
    button.disabled = true;
    document.getElementById("drop-text").textContent = "Adding photos…";
    for (var file of files.slice(0, room)) {
      try { photos.push(await shrink(file)); }
      catch (e) { msg = "We couldn't open one of those photos. Try a screenshot of it, or text it to us."; }
    }
    busy = false;
    button.disabled = false;
    err("photos", msg);
    render();
  });

  var now = new Date();
  f.date.min = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  ["items", "zip", "name", "phone"].forEach(function (n) {
    f[n].addEventListener("input", function () { err(n, ""); });
  });

  function firstProblem() {
    var digits = f.phone.value.replace(/\D/g, "");
    var checks = [
      ["items", picked().length || f.items.value.trim(), "Tap an item or tell us what needs to go."],
      ["zip", /^\d{5}$/.test(f.zip.value.trim()), "Add your 5-digit ZIP."],
      ["name", f.name.value.trim(), "Add your name."],
      ["phone", /^1?\d{10}$/.test(digits), "Add a 10-digit phone number."]
    ];
    var first = null;
    checks.forEach(function (c) {
      err(c[0], c[1] ? "" : c[2]);
      if (!c[1] && !first) first = c[0];
    });
    return first;
  }

  // Sends the request and reports real upload progress. Gives up when nothing has moved for a while,
  // so a dead connection ends in a clear message instead of an endless wait.
  function send(body, onProgress) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      var uploaded = false;
      var sent = 0;
      var last = Date.now();
      var timer = setInterval(function () {
        var idle = Date.now() - last;
        if (idle > 45000) { xhr.abort(); return; }
        onProgress(null, uploaded, idle > 6000);
      }, 1000);
      function fail() { clearInterval(timer); var e = new Error("send"); e.uploaded = uploaded; reject(e); }
      xhr.upload.onprogress = function (e) { if (e.loaded > sent) { sent = e.loaded; last = Date.now(); } if (e.lengthComputable) onProgress(e.loaded / e.total, false, Date.now() - last > 6000); };
      xhr.upload.onload = function () { last = Date.now(); uploaded = true; onProgress(1, true, false); };
      xhr.onload = function () {
        clearInterval(timer);
        var out = {};
        try { out = JSON.parse(xhr.responseText); } catch (x) { /* not JSON: treated as a failure */ }
        resolve({ ok: xhr.status >= 200 && xhr.status < 300 && out.ok, out: out });
      };
      xhr.onerror = xhr.onabort = fail;
      xhr.open("POST", "/api/junk-lead");
      xhr.setRequestHeader("Content-Type", "application/json");
      xhr.send(body);
    });
  }

  var prog = document.getElementById("prog");
  var road = document.getElementById("road");
  function setText(id, t) { var el = document.getElementById(id); if (el.textContent !== t) el.textContent = t; }
  // The upload fills the first 90%. The rest fills only when we know the request arrived.
  function progress(part, uploaded, slow) {
    if (part !== null) {
      var pct = Math.round(part * 90);
      road.style.setProperty("--p", pct);
      road.setAttribute("aria-valuenow", pct);
      setText("prog-text", uploaded ? "Uploaded. Making sure we got it…" : photos.length ? "Sending your photos…" : "Sending your request…");
    }
    setText("prog-note", slow ? "Your connection is slow, but we're still trying. Keep this page open." : "Keep this page open until you see “Got it.”");
  }
  function warn(e) { e.preventDefault(); e.returnValue = ""; }
  function sending(on) {
    button.hidden = on;
    button.disabled = on;
    prog.hidden = !on;
    if (on) { progress(0, false, false); prog.scrollIntoView({ block: "center", behavior: "smooth" }); window.addEventListener("beforeunload", warn); }
    else window.removeEventListener("beforeunload", warn);
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (busy || !prog.hidden) return;
    status.textContent = "";
    var bad = firstProblem();
    if (bad) { document.getElementById(bad).focus(); return; }

    var data = { elapsed: Date.now() - opened, photos: photos.map(function (p) { return p.split(",")[1]; }) };
    ["stairs", "carry", "zip", "city", "date", "name", "phone", "contact", "website"].forEach(function (n) { data[n] = f[n].value; });

    var s = size();
    data.items = [picked().join(", "), f.items.value.trim(), s.value ? "Load size they picked: " + s.dataset.name + " (from $" + s.dataset.price + ")" : ""].filter(Boolean).join("\n");

    sending(true);
    try {
      var res = await send(JSON.stringify(data), progress);
      var out = res.out;
      if (res.ok) {
        road.style.setProperty("--p", 100);
        await new Promise(function (r) { setTimeout(r, 450); });
        sending(false);
        document.getElementById("done-text").textContent = "Thanks, " + data.name.trim().split(/\s+/)[0] + ". We'll look it over and " + (data.contact === "text" ? "text" : "call") + " you with a price and when we can take jobs in your area. Nothing is booked yet.";
        form.hidden = true;
        document.getElementById("sum").hidden = true;
        document.querySelector(".qhead").hidden = true;
        var done = document.getElementById("done");
        done.hidden = false;
        done.focus();
        return;
      }
      sending(false);
      if (out.field) { err(out.field, out.error); document.getElementById(out.field).focus(); }
      else throw new Error("send");
    } catch (x) {
      sending(false);
      status.textContent = x.uploaded
        ? "Your connection dropped before we could confirm it arrived. Your answers are still here, so try again, or text us instead."
        : "That didn't send. Your answers are still here, so try again, or text us instead.";
      status.scrollIntoView({ block: "center" });
    }
  });
})();
