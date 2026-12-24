/* Downtown Toledo Improvement District — prototype interactions (DynamicDuo LLC) */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SVGNS = "http://www.w3.org/2000/svg";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function el(name, attrs, text) { var e = document.createElementNS(SVGNS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
  function announce(msg) { var lr = $("#live-region"); lr.textContent = ""; setTimeout(function () { lr.textContent = msg; }, 30); }

  /* ---------- Accessibility controls ---------- */
  var root = document.documentElement;
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function setSize(size) {
    root.style.fontSize = size === "100" ? "" : size + "%";
    $$("[data-size]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.size === size)); });
    store("dtid-size", size);
  }
  $$("[data-size]").forEach(function (b) { b.addEventListener("click", function () { setSize(b.dataset.size); }); });
  var contrastBtn = $("#toggle-contrast"), motionBtn = $("#toggle-motion");
  function setContrast(on) { root.classList.toggle("hc", on); contrastBtn.setAttribute("aria-pressed", String(on)); store("dtid-hc", on ? "1" : "0"); }
  function setMotion(on) { root.classList.toggle("reduce-motion", on); motionBtn.setAttribute("aria-pressed", String(on)); store("dtid-motion", on ? "1" : "0"); }
  contrastBtn.addEventListener("click", function () { setContrast(!root.classList.contains("hc")); });
  motionBtn.addEventListener("click", function () { setMotion(!root.classList.contains("reduce-motion")); });
  if (load("dtid-size")) setSize(load("dtid-size"));
  if (load("dtid-hc") === "1") setContrast(true);
  if (load("dtid-motion") === "1" || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) setMotion(true);

  /* ---------- Mobile nav ---------- */
  var navToggle = $("#nav-toggle"), nav = $("#primary-nav");
  navToggle.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  $$("#primary-nav a").forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("open"); navToggle.setAttribute("aria-expanded", "false"); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); navToggle.setAttribute("aria-expanded", "false"); navToggle.focus(); } });

  /* ---------- Areas & schematic map geometry ---------- */
  var AREAS = {
    "Uptown": { color: "#7C5CBF", points: "40,150 250,150 250,420 40,420", lx: 145, ly: 300 },
    "Central District": { color: "#0B6E66", points: "250,170 520,170 520,330 250,330", lx: 385, ly: 200 },
    "Warehouse District": { color: "#9A5310", points: "250,330 560,330 560,520 250,520", lx: 360, ly: 470 },
    "Vistula / Ostrich Towne": { color: "#2F6FA8", points: "300,30 600,30 620,170 250,170 250,150 300,150", lx: 440, ly: 95 },
    "Riverfront": { color: "#0F6E6E", points: "520,170 640,170 670,520 560,520 560,330 520,330", lx: 595, ly: 250 }
  };
  var AREA_TEXT = { "Uptown": "#fff", "Central District": "#fff", "Warehouse District": "#fff", "Vistula / Ostrich Towne": "#fff", "Riverfront": "#fff" };

  function drawBaseMap(svg, opts) {
    opts = opts || {};
    // land
    svg.appendChild(el("rect", { x: 0, y: 0, width: 800, height: 560, fill: "#EAF0F4" }));
    // river
    svg.appendChild(el("path", { d: "M610,0 C640,90 650,170 660,250 C672,340 690,430 720,560 L800,560 L800,0 Z", fill: "#B9D8E8" }));
    svg.appendChild(el("path", { d: "M600,0 C630,90 640,170 650,250 C662,340 680,430 710,560", fill: "none", stroke: "#8FBFD6", "stroke-width": 3 }));
    var wt = el("text", { x: 712, y: 300, class: "svg-water-label", transform: "rotate(80 712 300)" }, "MAUMEE RIVER");
    svg.appendChild(wt);
    // street grid hints
    var g = el("g", { stroke: "#FFFFFF", "stroke-width": 2, opacity: 0.55 });
    for (var x = 70; x < 640; x += 45) g.appendChild(el("line", { x1: x, y1: 20, x2: x + 20, y2: 540 }));
    for (var y = 60; y < 540; y += 45) g.appendChild(el("line", { x1: 30, y1: y, x2: 660, y2: y - 10 }));
    svg.appendChild(g);
  }

  /* ---------- Calendar data ---------- */
  // Real downtown Toledo event and place names; dates are illustrative sample dates for the prototype.
  var ITEMS = [
    { id: 1, type: "event", title: "Toledo Walleye Game Night", area: "Central District", venue: "Huntington Center, 500 Jefferson Ave.", date: "2027-01-08", time: "7:05 PM", desc: "Sample listing for a downtown hockey night. Check the venue for current schedules.", x: 400, y: 262 },
    { id: 2, type: "closure", title: "Sample closure: Summit St between Jefferson Ave and Monroe St", area: "Warehouse District", venue: "Summit Street", date: "2027-01-09", time: "6:00 AM – 2:00 PM", desc: "Illustrative road closure showing how detours, affected blocks and parking notes appear on the calendar and map.", x: 520, y: 380 },
    { id: 3, type: "event", title: "Weekend at the Valentine Theatre", area: "Central District", venue: "Valentine Theatre, 410 Adams St.", date: "2027-01-09", time: "7:30 PM", desc: "Sample listing for a downtown theatre performance.", x: 330, y: 236 },
    { id: 4, type: "event", title: "Glass City Holiday Village", area: "Riverfront", venue: "National Museum of the Great Lakes, 1701 Front St.", date: "2027-01-10", time: "12:00 PM – 5:00 PM", desc: "Sample listing using a real riverfront venue from the downtown events calendar.", x: 612, y: 206 },
    { id: 5, type: "closure", title: "Sample closure: Adams St lane restriction near Uptown", area: "Uptown", venue: "Adams Street, Uptown", date: "2027-01-13", time: "9:00 AM – 3:00 PM", desc: "Illustrative lane restriction with a note for businesses and residents on the block.", x: 150, y: 250 },
    { id: 6, type: "event", title: "Imagination Station Family Day", area: "Central District", venue: "Imagination Station, 1 Discovery Way", date: "2027-01-16", time: "10:00 AM – 4:00 PM", desc: "Sample listing for a family day at the downtown science center.", x: 470, y: 296 },
    { id: 7, type: "event", title: "Warehouse District Night Market", area: "Warehouse District", venue: "The Lamson Building", date: "2027-01-22", time: "5:00 PM – 9:00 PM", desc: "Sample listing using a real Warehouse District market location.", x: 420, y: 420 },
    { id: 8, type: "closure", title: "Sample closure: Monroe St for a Warehouse District event", area: "Warehouse District", venue: "Monroe Street", date: "2027-01-23", time: "3:00 PM – 11:00 PM", desc: "Illustrative closure tied to an event, with detour and parking guidance.", x: 480, y: 372 },
    { id: 9, type: "event", title: "Promenade Park Riverfront Walk", area: "Riverfront", venue: "Promenade Park, 220 N. Summit St.", date: "2027-01-24", time: "1:00 PM", desc: "Sample listing for a guided riverfront walk.", x: 600, y: 300 },
    { id: 10, type: "event", title: "Uptown Gallery Hop", area: "Uptown", venue: "Adams Street, Uptown", date: "2027-01-29", time: "6:00 PM – 9:00 PM", desc: "Sample listing for an Uptown arts evening.", x: 120, y: 350 },
    { id: 11, type: "event", title: "Toledo Mud Hens Season Opener", area: "Warehouse District", venue: "Fifth Third Field", date: "2027-04-06", time: "6:35 PM", desc: "Sample date for the Mud Hens home opener in the Warehouse District.", x: 330, y: 398 },
    { id: 12, type: "event", title: "Party in the Park", area: "Central District", venue: "Levis Square", date: "2027-06-04", time: "5:00 PM – 9:00 PM", desc: "Sample date for DTID's signature summer concert series.", x: 372, y: 222 },
    { id: 13, type: "event", title: "Lunch at Levis", area: "Central District", venue: "Levis Square", date: "2027-06-10", time: "11:30 AM – 1:30 PM", desc: "Sample date for the downtown lunchtime concert series.", x: 350, y: 206 },
    { id: 14, type: "closure", title: "Sample closure: St. Clair St near Fifth Third Field", area: "Warehouse District", venue: "St. Clair Street", date: "2027-04-06", time: "4:00 PM – 11:00 PM", desc: "Illustrative game-day closure.", x: 300, y: 432 }
  ];
  var MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function parseDate(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function fmtLong(s) { var d = parseDate(s); return DAYS[d.getDay()] + ", " + ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear(); }
  var TODAY = new Date(2027, 0, 5); // prototype "today": Tuesday, January 5, 2027

  var calState = { view: "list", selected: null };
  function filteredItems() {
    var type = $("input[name=ctype]:checked").value;
    var areas = $$("input[name=area]:checked").map(function (c) { return c.value; });
    var range = $("#date-range").value;
    var q = $("#cal-q").value.trim().toLowerCase();
    return ITEMS.filter(function (it) {
      if (type !== "all" && it.type !== type) return false;
      if (areas.length && areas.indexOf(it.area) === -1) return false;
      var d = parseDate(it.date);
      if (range === "7" || range === "30") { var lim = new Date(TODAY); lim.setDate(lim.getDate() + (+range)); if (d < TODAY || d > lim) return false; }
      if (range === "weekend") { var sat = new Date(TODAY); sat.setDate(TODAY.getDate() + ((6 - TODAY.getDay() + 7) % 7)); var sun = new Date(sat); sun.setDate(sat.getDate() + 1); if (d.toDateString() !== sat.toDateString() && d.toDateString() !== sun.toDateString()) return false; }
      if (q && (it.title + " " + it.venue + " " + it.area + " " + it.desc).toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }
  function itemCard(it, n, compact) {
    var d = parseDate(it.date);
    var li = document.createElement("li");
    li.className = "event-card" + (it.type === "closure" ? " is-closure" : "") + (calState.selected === it.id ? " is-selected" : "");
    li.id = "item-" + it.id;
    li.innerHTML =
      '<div class="date-badge" aria-hidden="true"><span class="db-mon">' + MONTHS[d.getMonth()] + '</span><span class="db-day">' + d.getDate() + '</span></div>' +
      '<div class="event-body">' +
      '<p class="event-meta">' + (n ? '<span class="pill pill-sample">#' + n + '</span> ' : '') + '<span class="pill ' + (it.type === "closure" ? "pill-closure" : "pill-event") + '">' + (it.type === "closure" ? "Road closure" : "Event") + '</span> <span>' + esc(it.area) + '</span> <span class="sample-tag">sample date</span></p>' +
      '<h3>' + esc(it.title) + '</h3>' +
      '<p class="event-where"><span class="sr-only">Date: </span>' + fmtLong(it.date) + ' · ' + esc(it.time) + '</p>' +
      '<p class="event-where" style="font-weight:400">' + esc(it.venue) + '</p>' +
      (compact ? '' : '<p class="event-desc">' + esc(it.desc) + '</p>') +
      '<div class="event-actions"><button type="button" class="link-btn" data-detail="' + it.id + '">Details<span class="sr-only"> for ' + esc(it.title) + '</span></button>' +
      '<button type="button" class="link-btn" data-showmap="' + it.id + '">Show on map<span class="sr-only">: ' + esc(it.title) + '</span></button>' +
      (it.type === "event" ? '<button type="button" class="link-btn" data-ics="' + it.id + '">Add to calendar<span class="sr-only">: ' + esc(it.title) + '</span></button>' : '') +
      '</div></div>';
    return li;
  }
  function renderCalendar() {
    var items = filteredItems();
    var list = $("#event-list"), mlist = $("#map-list");
    list.innerHTML = ""; mlist.innerHTML = "";
    if (!items.length) {
      list.innerHTML = '<li class="empty">No events or road closures match these filters. Try “All upcoming” or reset filters.</li>';
      mlist.innerHTML = '<li class="empty">No items match these filters.</li>';
    }
    items.forEach(function (it, i) { list.appendChild(itemCard(it, i + 1, false)); mlist.appendChild(itemCard(it, i + 1, true)); });
    var ev = items.filter(function (i) { return i.type === "event"; }).length, cl = items.length - ev;
    $("#cal-count").textContent = items.length + (items.length === 1 ? " listing" : " listings") + " (" + ev + (ev === 1 ? " event, " : " events, ") + cl + (cl === 1 ? " road closure)" : " road closures)");
    drawCalendarMap(items);
  }
  function drawCalendarMap(items) {
    var svg = $("#cal-map");
    $$(".drawn", svg).forEach(function (n) { n.remove(); });
    var g = el("g", { class: "drawn" });
    svg.appendChild(g);
    drawBaseMap(g);
    Object.keys(AREAS).forEach(function (name) {
      var a = AREAS[name];
      g.appendChild(el("polygon", { points: a.points, fill: a.color, opacity: 0.22, stroke: a.color, "stroke-width": 2 }));
      var fs = name.length > 16 ? 14 : 16;
      g.appendChild(el("text", { x: a.lx, y: name === "Central District" ? 182 : a.ly, class: "svg-label", "text-anchor": "middle", "font-size": fs }, name === "Vistula / Ostrich Towne" ? "Vistula / Ostrich Towne" : name));
    });
    items.forEach(function (it, i) {
      var p = el("g", { class: "pin" + (calState.selected === it.id ? " is-selected" : ""), tabindex: 0, role: "button", "aria-label": (i + 1) + ". " + (it.type === "closure" ? "Road closure: " : "Event: ") + it.title + ", " + fmtLong(it.date) + ", " + it.area, "data-pin": it.id });
      p.appendChild(el("circle", { class: "pin-ring", cx: it.x, cy: it.y, r: 20 }));
      p.appendChild(el("circle", { class: "pin-bg", cx: it.x, cy: it.y, r: 14, fill: it.type === "closure" ? "#D9822B" : "#0B6E66" }));
      p.appendChild(el("text", { x: it.x, y: it.y + 1, fill: it.type === "closure" ? "#0F2537" : "#FFFFFF" }, String(i + 1)));
      var open = function () { openDetail(it.id, p); };
      p.addEventListener("click", open);
      p.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
      g.appendChild(p);
    });
  }
  $("#cal-filters").addEventListener("change", renderCalendar);
  $("#cal-q").addEventListener("input", renderCalendar);
  $("#cal-filters").addEventListener("submit", function (e) { e.preventDefault(); });
  $("#cal-reset").addEventListener("click", function () {
    $("#cal-filters").reset(); renderCalendar(); announce("Calendar filters reset.");
  });
  function setView(view) {
    calState.view = view;
    $$(".view-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.view === view)); });
    $("#cal-list-view").hidden = view !== "list";
    $("#cal-map-view").hidden = view !== "map";
  }
  $$(".view-btn").forEach(function (b) { b.addEventListener("click", function () { setView(b.dataset.view); }); });

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-detail]"); if (t) { openDetail(+t.dataset.detail, t); return; }
    var m = e.target.closest("[data-showmap]");
    if (m) {
      calState.selected = +m.dataset.showmap; setView("map"); renderCalendar();
      var pin = $('.pin[data-pin="' + calState.selected + '"]'); if (pin) pin.focus();
      var li = $("#map-list #item-" + calState.selected); if (li) li.classList.add("is-selected");
      return;
    }
    var c = e.target.closest("[data-ics]"); if (c) { downloadICS(+c.dataset.ics); }
  });
  function downloadICS(id) {
    var it = ITEMS.filter(function (i) { return i.id === id; })[0]; if (!it) return;
    var d = it.date.replace(/-/g, "");
    var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DTID Prototype//EN", "BEGIN:VEVENT", "UID:dtid-" + it.id + "@prototype", "DTSTART;VALUE=DATE:" + d, "SUMMARY:" + it.title + " (sample date)", "LOCATION:" + it.venue, "DESCRIPTION:" + it.desc, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "downtown-toledo-event.ics"; document.body.appendChild(a); a.click(); a.remove();
    announce("Calendar file downloaded for " + it.title);
  }

  /* hero upcoming */
  (function () {
    var up = ITEMS.filter(function (i) { return i.type === "event"; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(0, 3);
    $("#hero-upcoming").innerHTML = up.map(function (it) {
      var d = parseDate(it.date);
      return '<li><div class="date-badge" aria-hidden="true"><span class="db-mon">' + MONTHS[d.getMonth()] + '</span><span class="db-day">' + d.getDate() + '</span></div><div><a href="#calendar">' + esc(it.title) + '</a><span class="sub">' + esc(it.venue) + ' · ' + esc(it.area) + '</span></div></li>';
    }).join("");
    var cl = ITEMS.filter(function (i) { return i.type === "closure"; })[0];
    $("#hero-closure").innerHTML = '<strong>Road closure notice (sample):</strong> ' + esc(cl.venue) + ', ' + fmtLong(cl.date) + ', ' + esc(cl.time) + '. <a href="#alerts" style="color:#F2B04A">Get alerts</a>';
  })();

  /* hero search */
  $("#hero-search").addEventListener("submit", function (e) {
    e.preventDefault();
    var q = $("#hero-q").value.trim();
    var ql = q.toLowerCase();
    if (/clos|road|detour|construction/.test(ql)) {
      $("input[name=ctype][value=closure]").checked = true; $("#cal-q").value = ""; renderCalendar();
      location.hash = "#calendar";
    } else if (/address|property|district|assess/.test(ql)) {
      location.hash = "#district"; $("#lookup-q").value = q; doLookup();
    } else {
      var bizHit = BUSINESSES.some(function (b) { return (b.name + " " + b.addr + " " + b.cat).toLowerCase().indexOf(ql) > -1; });
      var evHit = ITEMS.some(function (i) { return (i.title + " " + i.venue).toLowerCase().indexOf(ql) > -1; });
      if (evHit || !bizHit) { $("#cal-q").value = q; renderCalendar(); location.hash = "#calendar"; if (!evHit && bizHit === false) {} }
      if (!evHit && bizHit) { $("#dir-q").value = q; renderDir(); location.hash = "#directory"; }
    }
  });

  /* ---------- Modal ---------- */
  var modal = $("#modal"), modalTitle = $("#modal-title"), modalBody = $("#modal-body"), lastTrigger = null;
  function openModal(title, html, trigger) {
    lastTrigger = trigger || document.activeElement;
    modalTitle.textContent = title; modalBody.innerHTML = html; modal.hidden = false;
    document.body.style.overflow = "hidden";
    $("#modal-close").focus();
  }
  function closeModal() { modal.hidden = true; document.body.style.overflow = ""; if (lastTrigger && lastTrigger.focus) lastTrigger.focus(); }
  $("#modal-close").addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", function (e) {
    if (modal.hidden) return;
    if (e.key === "Escape") { closeModal(); return; }
    if (e.key === "Tab") {
      var f = $$('button, a[href], input, select, textarea, [tabindex="0"]', modal).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  function openDetail(id, trigger) {
    var it = ITEMS.filter(function (i) { return i.id === id; })[0]; if (!it) return;
    calState.selected = id;
    openModal(it.title,
      '<p><span class="pill ' + (it.type === "closure" ? "pill-closure" : "pill-event") + '">' + (it.type === "closure" ? "Road closure" : "Event") + '</span> <span class="sample-tag">sample date</span></p>' +
      '<dl class="kv"><div><dt>Date</dt><dd>' + fmtLong(it.date) + '</dd></div><div><dt>Time</dt><dd>' + esc(it.time) + '</dd></div><div><dt>Location</dt><dd>' + esc(it.venue) + '</dd></div><div><dt>Area</dt><dd>' + esc(it.area) + '</dd></div></dl>' +
      '<p style="margin-top:1rem">' + esc(it.desc) + '</p>' +
      (it.type === "closure" ? '<p><strong>Detours and parking:</strong> detour routes and nearby parking would be listed here from the City closure notice.</p>' : '') +
      '<p><a href="#alerts" id="modal-alert-link">Get ' + (it.type === "closure" ? "closure" : "event") + ' alerts for ' + esc(it.area) + '</a></p>', trigger);
    var l = $("#modal-alert-link"); if (l) l.addEventListener("click", function () { closeModal(); });
  }

  /* ---------- Alerts ---------- */
  var alertForm = $("#alert-form");
  function showErrors(box, errors, title) {
    if (!errors.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.innerHTML = "<h3>" + esc(title || "There is a problem") + "</h3><ul>" + errors.map(function (er) { return '<li><a href="#' + er.id + '">' + esc(er.label) + ": " + esc(er.msg) + "</a></li>"; }).join("") + "</ul>";
    box.hidden = false; box.focus();
  }
  function setErr(id, msg) { var f = $("#" + id); var e = $("#" + id + "-err"); if (msg) { f.setAttribute("aria-invalid", "true"); if (e) e.textContent = msg; } else { f.removeAttribute("aria-invalid"); if (e) e.textContent = ""; } }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  function clearForm(form) { $$("[aria-invalid]", form).forEach(function (x) { x.removeAttribute("aria-invalid"); }); $$(".field-error", form).forEach(function (x) { x.textContent = ""; }); }
  alertForm.addEventListener("submit", function (e) {
    e.preventDefault(); clearForm(alertForm);
    var errs = [];
    var emailOn = $("#al-email-on").checked, smsOn = $("#al-sms-on").checked;
    var email = $("#al-email").value.trim(), phone = $("#al-phone").value.replace(/\D/g, "");
    if (!emailOn && !smsOn) errs.push({ id: "al-email-on", label: "Send alerts by", msg: "choose email, text message, or both" });
    if (emailOn && !validEmail(email)) { setErr("al-email", "Enter a valid email address."); errs.push({ id: "al-email", label: "Email address", msg: "enter a valid email address" }); }
    if (smsOn && phone.length !== 10 && !(phone.length === 11 && phone[0] === "1")) { setErr("al-phone", "Enter a 10-digit mobile number."); errs.push({ id: "al-phone", label: "Mobile phone", msg: "enter a 10-digit mobile number" }); }
    if (!$$("input[name=alarea]:checked").length) errs.push({ id: "al-areas", label: "Areas", msg: "choose at least one area" });
    showErrors($("#alert-errors"), errs);
    var ok = $("#alert-success");
    if (errs.length) { ok.hidden = true; return; }
    var areas = $$("input[name=alarea]:checked").map(function (c) { return c.value; });
    ok.textContent = "You're signed up (prototype) for " + [emailOn ? "email" : "", smsOn ? "text" : ""].filter(Boolean).join(" and ") + " alerts for " + areas.join(", ") + ". Nothing was sent or stored.";
    ok.hidden = false; ok.focus();
  });
  $("#alert-preview-btn").addEventListener("click", function () {
    var closures = $("input[name=topic][value=closures]").checked;
    var areas = $$("input[name=alarea]:checked").map(function (c) { return c.value; });
    var area = areas[0] || "downtown";
    if (closures) {
      $("#sms-preview").textContent = "Road closure: Summit St closed between Jefferson Ave and Monroe St, Sat Jan 9, 6 AM–2 PM (" + area + "). Detours: downtowntoledo.org/closures Reply STOP to end";
      $("#email-subject").textContent = "Road closures in " + area + " this week";
      $("#email-body").textContent = "Here are the scheduled closures and detours for " + (areas.join(", ") || "downtown") + ", with parking notes and event times. View the downtown calendar for the map.";
    } else {
      $("#sms-preview").textContent = "This weekend downtown: Warehouse District Night Market, Fri Jan 22, 5–9 PM. Details: downtowntoledo.org/events Reply STOP to end";
      $("#email-subject").textContent = "Downtown Toledo events this weekend";
      $("#email-body").textContent = "Events coming up in " + (areas.join(", ") || "downtown") + " this weekend, with times, locations and parking.";
    }
    announce("Alert preview updated.");
  });

  /* ---------- Event submission portal ---------- */
  var evForm = $("#event-form");
  var MONTHS_LONG = MONTHS;
  function updatePreview() {
    var title = $("#ev-title").value.trim(), org = $("#ev-org").value.trim(), date = $("#ev-date").value, time = $("#ev-time").value, area = $("#ev-area").value, venue = $("#ev-venue").value.trim(), desc = $("#ev-desc").value.trim();
    $("#pv-title").textContent = title || "Your event name";
    $("#pv-org").textContent = org || "your business";
    $("#pv-area").textContent = area || "Area";
    $("#pv-desc").textContent = desc || "Your short description will appear here as you type.";
    if (date) { var d = parseDate(date); $("#pv-mon").textContent = MONTHS[d.getMonth()]; $("#pv-day").textContent = d.getDate(); } else { $("#pv-mon").textContent = "MON"; $("#pv-day").textContent = "--"; }
    var t = "";
    if (time) { var h = +time.split(":")[0], m = time.split(":")[1]; var ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; t = h + ":" + m + " " + ap; }
    $("#pv-where").textContent = (venue || "Venue or address") + (t ? " · " + t : " · Start time");
    var cl = $("input[name=closure]:checked").value;
    $("#pv-closure").hidden = cl !== "yes";
  }
  evForm.addEventListener("input", updatePreview);
  evForm.addEventListener("change", updatePreview);
  evForm.addEventListener("submit", function (e) {
    e.preventDefault(); clearForm(evForm);
    var rules = [
      { id: "ev-title", label: "Event name", msg: "enter the event name", ok: function (v) { return v.length > 1; } },
      { id: "ev-org", label: "Business or organization", msg: "enter the business or organization name", ok: function (v) { return v.length > 1; } },
      { id: "ev-email", label: "Contact email", msg: "enter a valid email address", ok: validEmail },
      { id: "ev-date", label: "Event date", msg: "choose the event date", ok: function (v) { return !!v; } },
      { id: "ev-time", label: "Start time", msg: "enter the start time", ok: function (v) { return !!v; } },
      { id: "ev-area", label: "Area", msg: "choose an area", ok: function (v) { return !!v; } },
      { id: "ev-venue", label: "Venue or address", msg: "enter the venue or address", ok: function (v) { return v.length > 1; } },
      { id: "ev-desc", label: "Short description", msg: "add a short description", ok: function (v) { return v.length > 9; } }
    ];
    var errs = [];
    rules.forEach(function (r) { var v = $("#" + r.id).value.trim(); if (!r.ok(v)) { setErr(r.id, r.msg.charAt(0).toUpperCase() + r.msg.slice(1) + "."); errs.push(r); } });
    showErrors($("#event-errors"), errs, "There is a problem with your submission");
    var ok = $("#event-success");
    if (errs.length) { ok.hidden = true; return; }
    ok.textContent = "Thank you. “" + $("#ev-title").value.trim() + "” was submitted for DTID review (prototype only; nothing was sent). Approved events appear on the calendar, map and alerts.";
    ok.hidden = false; ok.focus();
  });
  evForm.addEventListener("reset", function () { setTimeout(function () { clearForm(evForm); $("#event-errors").hidden = true; $("#event-success").hidden = true; updatePreview(); }, 0); });

  /* toolkit docs */
  var DOCS = {
    checklist: { title: "Event planning checklist", html: "<h3>Before you submit</h3><ul><li>Confirm your date, start and end times, and venue.</li><li>Decide whether streets, sidewalks or parking will be affected.</li><li>Plan accessible routes, entrances and restrooms.</li><li>Prepare a short description (up to 280 characters) and an image with alt text.</li></ul><h3>After approval</h3><ul><li>Share your calendar listing with customers and neighbors.</li><li>Tell nearby businesses about any closures.</li></ul><p class=\"hint\">Sample toolkit content for the prototype. Final content would be written with DTID staff.</p>" },
    promo: { title: "Promotion & listing guide", html: "<p>Approved events are published to the downtown calendar, the map and area alerts, and can be shared to DTID's newsletter and social channels.</p><ul><li>Use a clear event name and the venue's street address.</li><li>Include start time and whether tickets are required.</li><li>Add images with meaningful alternative text.</li></ul>" },
    access: { title: "Accessible events guide", html: "<ul><li>Keep routes step-free or clearly sign accessible entrances.</li><li>Reserve accessible parking and drop-off areas.</li><li>Provide seating and clear pathways for mobility devices.</li><li>List accessibility features in your event submission so visitors can plan.</li></ul>" },
    annual: { title: "DTID Annual Report (sample layout)", html: "<p>An HTML-first annual report with headings, summary tables and charts described in text, plus a tagged PDF download.</p><h3>Year at a glance</h3><ul><li>Clean &amp; Safe ambassador services</li><li>Events and activation</li><li>Marketing and communications</li></ul><p class=\"hint\">Sample layout only; figures would come from DTID's approved reports.</p>" },
    quarterly: { title: "Quarterly Results Report (sample layout)", html: "<p>Quarterly results in accessible HTML with a downloadable tagged PDF, organized by service area and neighborhood.</p>" },
    plan: { title: "2027 Strategic Plan summary", html: "<p>DTID unveiled its 2027 Strategic Plan, outlining six priorities to strengthen services, increase transparency and build on downtown's momentum.</p><p><a href=\"https://downtowntoledo.org/news\">Read DTID news</a></p>" },
    budget: { title: "Annual budget (sample layout)", html: "<p>Budget tables published as accessible HTML tables with header cells, plus a tagged PDF.</p><p class=\"hint\">Sample layout only.</p>" },
    assessment: { title: "How the assessment works", html: "<p>DTID is a Special Improvement District funded by an assessment on downtown property owners of about $1.17 million a year. It provides clean and safe services, supports events and markets the downtown core, riverfront, Warehouse District and Uptown.</p><p>Use the <a href=\"#district\" id=\"doc-lookup-link\">district map and property lookup</a> to see your area.</p>" }
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-doc]"); if (!b) return;
    var d = DOCS[b.dataset.doc]; if (!d) return;
    openModal(d.title, d.html, b);
    var l = $("#doc-lookup-link"); if (l) l.addEventListener("click", function () { closeModal(); });
  });

  /* ---------- District map & property lookup ---------- */
  var PLACES = [
    { name: "DTID Office", addr: "300 Madison Ave.", area: "Central District", x: 420, y: 250 },
    { name: "Glass City Center", addr: "401 Jefferson Ave.", area: "Central District", x: 450, y: 280 },
    { name: "Huntington Center", addr: "500 Jefferson Ave.", area: "Central District", x: 400, y: 300 },
    { name: "Levis Square", addr: "Levis Square Park", area: "Central District", x: 360, y: 215 },
    { name: "Valentine Theatre", addr: "410 Adams St.", area: "Central District", x: 330, y: 236 },
    { name: "Fifth Third Field", addr: "Warehouse District", area: "Warehouse District", x: 330, y: 398 },
    { name: "Hannon's Block", addr: "619 Monroe St.", area: "Warehouse District", x: 450, y: 400 },
    { name: "Toledo Farmers' Market", addr: "525 Market St.", area: "Warehouse District", x: 500, y: 460 },
    { name: "Maumee Bay Brewing Company", addr: "27 Broadway St.", area: "Warehouse District", x: 390, y: 490 },
    { name: "Promenade Park", addr: "220 N. Summit St.", area: "Riverfront", x: 600, y: 300 },
    { name: "National Museum of the Great Lakes", addr: "1701 Front St.", area: "Riverfront", x: 612, y: 206 },
    { name: "The Ribbon at Glass City Metropark", addr: "1505 Front St.", area: "Riverfront", x: 625, y: 240 },
    { name: "Manhattan's Pub 'n Cheer", addr: "1516 Adams St.", area: "Uptown", x: 130, y: 260 },
    { name: "Handmade Toledo", addr: "1717 Adams St.", area: "Uptown", x: 100, y: 340 },
    { name: "Riverside BBQ Company", addr: "915 N. Summit St.", area: "Vistula / Ostrich Towne", x: 470, y: 110 },
    { name: "Bellwether at Toledo Spirits", addr: "1301 N. Summit St.", area: "Vistula / Ostrich Towne", x: 540, y: 140 }
  ];
  var AREA_INFO = {
    "Central District": "Downtown core with offices, the Huntington Center, Glass City Center, Valentine Theatre and Levis Square.",
    "Warehouse District": "Historic warehouse streets around Fifth Third Field, with restaurants, breweries and the Toledo Farmers' Market.",
    "Riverfront": "Maumee riverfront parks including Promenade Park, the Glass City Riverwalk and Glass City Metropark.",
    "Uptown": "Adams Street and Monroe Street neighborhood of locally owned shops, cafes and galleries.",
    "Vistula / Ostrich Towne": "Historic Vistula neighborhood north of downtown, including Ostrich Towne on North Summit Street."
  };
  var selectedArea = null;
  function drawDistrictMap(pin) {
    var svg = $("#district-map");
    $$(".drawn", svg).forEach(function (n) { n.remove(); });
    var g = el("g", { class: "drawn" }); svg.appendChild(g);
    drawBaseMap(g);
    Object.keys(AREAS).forEach(function (name) {
      var a = AREAS[name];
      var p = el("polygon", { points: a.points, fill: a.color, opacity: selectedArea && selectedArea !== name ? 0.35 : 0.8, class: "area-shape" + (selectedArea === name ? " is-selected" : ""), tabindex: 0, role: "button", "aria-pressed": String(selectedArea === name), "aria-label": name + " area" });
      var pick = function () { selectArea(name); };
      p.addEventListener("click", pick);
      p.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      g.appendChild(p);
      var ly = name === "Central District" ? 195 : a.ly;
      g.appendChild(el("text", { x: a.lx, y: ly, class: "svg-label", "text-anchor": "middle", fill: "#fff", style: "fill:#fff" }, name === "Vistula / Ostrich Towne" ? "Vistula /" : name));
      if (name === "Vistula / Ostrich Towne") g.appendChild(el("text", { x: a.lx, y: ly + 20, class: "svg-label", "text-anchor": "middle", style: "fill:#fff" }, "Ostrich Towne"));
    });
    // SID boundary hint
    g.appendChild(el("path", { d: "M40,150 300,150 300,30 600,30 620,170 640,170 670,520 250,520 250,420 40,420 Z", fill: "none", stroke: "#0F2537", "stroke-width": 3, "stroke-dasharray": "10 7", "pointer-events": "none" }));
    g.appendChild(el("text", { x: 48, y: 545, class: "svg-label", "font-size": 14 }, "Dashed line: illustrative district extent (not official SID boundary)"));
    if (pin) {
      var pg = el("g", { class: "lookup-pin" });
      pg.appendChild(el("circle", { cx: pin.x, cy: pin.y, r: 11 }));
      pg.appendChild(el("circle", { cx: pin.x, cy: pin.y, r: 4, fill: "#fff" }));
      var lab = el("text", { x: pin.x + 16, y: pin.y - 12, class: "svg-label", "font-size": 15, style: "paint-order:stroke;stroke:#fff;stroke-width:4px" }, pin.name);
      pg.appendChild(lab);
      g.appendChild(pg);
    }
  }
  function areaResult(name) {
    $("#lookup-result").innerHTML = '<h3 id="lookup-result-heading">Lookup result</h3>' +
      '<p class="result-title">' + esc(name) + '</p>' +
      '<span class="area-chip" style="background:' + AREAS[name].color + '">' + esc(name) + '</span>' +
      '<p>' + esc(AREA_INFO[name]) + '</p>' +
      servicesHTML(name);
  }
  function servicesHTML(area) {
    return '<dl class="kv">' +
      '<div><dt>Clean &amp; Safe</dt><dd>Downtown Ambassador cleaning, litter and graffiti removal, hospitality and safety escorts</dd></div>' +
      '<div><dt>Events</dt><dd><a href="#calendar" data-area-cal="' + esc(area) + '">See events and closures in ' + esc(area) + '</a></dd></div>' +
      '<div><dt>Businesses</dt><dd><a href="#directory" data-area-dir="' + esc(area) + '">Browse the ' + esc(area) + ' directory</a></dd></div>' +
      '<div><dt>Report an issue</dt><dd><a href="#report">Ambassadors or Engage Toledo</a></dd></div>' +
      '</dl><p class="hint" style="margin-top:.6rem">Prototype lookup uses a sample list of downtown places. Production would match addresses against county parcel data and DTID\'s official SID boundary.</p>';
  }
  function selectArea(name) {
    selectedArea = name;
    drawDistrictMap(null);
    areaResult(name);
    $$("#district-legend button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.area === name)); });
    announce(name + " selected.");
  }
  $("#district-legend").innerHTML = Object.keys(AREAS).map(function (n) { return '<li><button type="button" data-area="' + esc(n) + '" aria-pressed="false"><span class="swatch" style="background:' + AREAS[n].color + '" aria-hidden="true"></span>' + esc(n) + '</button></li>'; }).join("");
  $$("#district-legend button").forEach(function (b) { b.addEventListener("click", function () { selectArea(b.dataset.area); }); });
  $("#lookup-options").innerHTML = PLACES.map(function (p) { return '<option value="' + esc(p.addr) + '">' + esc(p.name) + '</option><option value="' + esc(p.name) + '"></option>'; }).join("");
  function norm(s) { return s.toLowerCase().replace(/[.,#]/g, "").replace(/\bstreet\b/g, "st").replace(/\bavenue\b/g, "ave").replace(/\s+/g, " ").trim(); }
  function doLookup() {
    var q = norm($("#lookup-q").value);
    var box = $("#lookup-result");
    if (!q) { box.innerHTML = '<h3 id="lookup-result-heading">Lookup result</h3><p>Enter an address to see the area, services and Clean &amp; Safe coverage.</p>'; return; }
    var hit = PLACES.filter(function (p) { return norm(p.name).indexOf(q) > -1 || norm(p.addr).indexOf(q) > -1 || q.indexOf(norm(p.name)) > -1; })[0];
    if (!hit) {
      var street = Object.keys(AREAS).filter(function (a) { return norm(a).indexOf(q) > -1; })[0];
      if (!street && /adams/.test(q)) street = "Uptown";
      if (!street && /front|water/.test(q)) street = "Riverfront";
      if (!street && /huron|st clair|monroe/.test(q)) street = "Warehouse District";
      if (!street && /madison|summit|jefferson/.test(q)) street = "Central District";
      if (street) { selectedArea = street; drawDistrictMap(null); areaResult(street); return; }
      selectedArea = null; drawDistrictMap(null);
      box.innerHTML = '<h3 id="lookup-result-heading">Lookup result</h3><p><strong>No match in the prototype sample.</strong> Try 300 Madison, 619 Monroe, Levis Square, Fifth Third Field, Front Street or Adams Street. In production, any downtown address would be matched to county parcel data.</p>';
      return;
    }
    selectedArea = hit.area;
    drawDistrictMap(hit);
    box.innerHTML = '<h3 id="lookup-result-heading">Lookup result</h3>' +
      '<p class="result-title">' + esc(hit.name) + '</p>' +
      '<p style="margin-bottom:.4rem">' + esc(hit.addr) + '</p>' +
      '<span class="area-chip" style="background:' + AREAS[hit.area].color + '">' + esc(hit.area) + '</span>' +
      '<p>Located in the ' + esc(hit.area) + ' area served by DTID.</p>' + servicesHTML(hit.area);
    $$("#district-legend button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.area === hit.area)); });
  }
  $("#lookup-form").addEventListener("submit", function (e) { e.preventDefault(); doLookup(); });
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-area-cal]");
    if (c) { $("#cal-filters").reset(); $$("input[name=area]").forEach(function (x) { x.checked = x.value === c.dataset.areaCal; }); renderCalendar(); }
    var d = e.target.closest("[data-area-dir]");
    if (d) { $("#dir-area").value = d.dataset.areaDir; renderDir(); }
  });

  /* ---------- Directory ---------- */
  var BUSINESSES = [
    { name: "Focaccia's", addr: "333 N. Summit St.", area: "Central District", cat: "Dining" },
    { name: "Georgio's Cafe International", addr: "426 N. Superior St.", area: "Central District", cat: "Dining" },
    { name: "Registry Bistro", addr: "144 N. Superior St.", area: "Central District", cat: "Dining" },
    { name: "The Chop House", addr: "300 N. Summit St.", area: "Central District", cat: "Dining" },
    { name: "Mancy's Italian Grill", addr: "Central District", area: "Central District", cat: "Dining" },
    { name: "Souk Mediterranean Kitchen and Bar", addr: "139 S. Huron St.", area: "Warehouse District", cat: "Dining" },
    { name: "Maumee Bay Brewing Company", addr: "27 Broadway St.", area: "Warehouse District", cat: "Dining" },
    { name: "Hannon's Block", addr: "619 Monroe St.", area: "Warehouse District", cat: "Dining" },
    { name: "M'Osteria", addr: "611 Monroe St.", area: "Warehouse District", cat: "Dining" },
    { name: "Earnest Brew Works Downtown", addr: "25 S. St. Clair St.", area: "Warehouse District", cat: "Dining" },
    { name: "Maddie & Bella Coffee Roasters", addr: "44 S. St. Clair St.", area: "Warehouse District", cat: "Dining" },
    { name: "Real Seafood Company", addr: "22 Main St.", area: "Riverfront", cat: "Dining" },
    { name: "The Garden by Poco Piatti", addr: "1521 Front St.", area: "Riverfront", cat: "Dining" },
    { name: "Riverside BBQ Company", addr: "915 N. Summit St.", area: "Vistula / Ostrich Towne", cat: "Dining" },
    { name: "Manhattan's Pub 'n Cheer", addr: "1516 Adams St.", area: "Uptown", cat: "Dining" },
    { name: "Grindhrs Coffee & Community", addr: "625 Adams St.", area: "Uptown", cat: "Dining" },
    { name: "Handmade Toledo", addr: "1717 Adams St.", area: "Uptown", cat: "Retail" },
    { name: "Jupmode", addr: "1811 Monroe St.", area: "Uptown", cat: "Retail" },
    { name: "House of Dow", addr: "1501 Adams St.", area: "Uptown", cat: "Retail" },
    { name: "Market on the Green", addr: "1806 Madison Ave.", area: "Uptown", cat: "Retail" },
    { name: "Culture Clash Records", addr: "912 Monroe St.", area: "Central District", cat: "Retail" },
    { name: "Just Toledo", addr: "909 Jefferson Ave.", area: "Central District", cat: "Retail" },
    { name: "Toledo Farmers' Market", addr: "525 Market St.", area: "Warehouse District", cat: "Retail" },
    { name: "Libbey Factory Outlet", addr: "205 S. Erie St.", area: "Warehouse District", cat: "Retail" },
    { name: "Maumee Valley Chocolate & Candy", addr: "130 N. Summit St.", area: "Riverfront", cat: "Retail" },
    { name: "Valentine Theatre", addr: "410 Adams St.", area: "Central District", cat: "Arts & Entertainment" },
    { name: "Huntington Center", addr: "500 Jefferson Ave.", area: "Central District", cat: "Arts & Entertainment" },
    { name: "Imagination Station", addr: "1 Discovery Way", area: "Central District", cat: "Arts & Entertainment" },
    { name: "River House Arts", addr: "425 Jefferson Ave.", area: "Central District", cat: "Arts & Entertainment" },
    { name: "Toledo History Museum", addr: "425 N. St. Clair St.", area: "Central District", cat: "Arts & Entertainment" },
    { name: "Huron Street Studios", addr: "25 N. Huron St.", area: "Warehouse District", cat: "Arts & Entertainment" },
    { name: "Fifth Third Field (Toledo Mud Hens)", addr: "Warehouse District", area: "Warehouse District", cat: "Arts & Entertainment" },
    { name: "National Museum of the Great Lakes", addr: "1701 Front St.", area: "Riverfront", cat: "Arts & Entertainment" },
    { name: "Promenade Park", addr: "220 N. Summit St.", area: "Riverfront", cat: "Arts & Entertainment" },
    { name: "Ahava Spa & Wellness Center", addr: "34 S. St. Clair St.", area: "Warehouse District", cat: "Services" },
    { name: "Billy Sunday's Barber Shop", addr: "119 N. Ontario St.", area: "Warehouse District", cat: "Services" },
    { name: "Downtown Yoga 419", addr: "425 Jefferson Ave.", area: "Central District", cat: "Services" },
    { name: "Bella Rose Beauty", addr: "915 Madison Ave.", area: "Central District", cat: "Services" },
    { name: "Toledo Lucas County Public Library Main Branch", addr: "325 Michigan St.", area: "Central District", cat: "Services" },
    { name: "ParkSmart street meters", addr: "Downtown street parking", area: "Central District", cat: "Parking" },
    { name: "Street parking kiosks (Summit St & Erie St)", addr: "Between Jackson and Monroe Sts.", area: "Central District", cat: "Parking" }
  ].filter(function (b) { return b.name !== "Mancy's Italian Grill"; });
  var CATS = ["All", "Dining", "Retail", "Arts & Entertainment", "Services", "Parking"];
  var dirCat = "All";
  $("#dir-cat-group").innerHTML = CATS.map(function (c) { return '<button type="button" class="pill-btn" data-cat="' + esc(c) + '" aria-pressed="' + (c === "All") + '">' + esc(c) + '</button>'; }).join("");
  $$("#dir-cat-group .pill-btn").forEach(function (b) { b.addEventListener("click", function () { dirCat = b.dataset.cat; $$("#dir-cat-group .pill-btn").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); renderDir(); }); });
  function renderDir() {
    var q = $("#dir-q").value.trim().toLowerCase(), area = $("#dir-area").value;
    var hits = BUSINESSES.filter(function (b) {
      if (dirCat !== "All" && b.cat !== dirCat) return false;
      if (area !== "all" && b.area !== area) return false;
      if (q && (b.name + " " + b.addr + " " + b.cat + " " + b.area).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    $("#dir-grid").innerHTML = hits.length ? hits.map(function (b) {
      return '<li class="dir-card"><h3>' + esc(b.name) + '</h3><p class="addr">' + esc(b.addr) + '</p><div class="tags"><span class="tag">' + esc(b.cat) + '</span><span class="tag">' + esc(b.area) + '</span></div></li>';
    }).join("") : '<li class="empty" style="grid-column:1/-1">No businesses match. Try a different search or category.</li>';
    $("#dir-count").textContent = hits.length + (hits.length === 1 ? " listing" : " listings") + (dirCat !== "All" ? " in " + dirCat : "");
  }
  $("#dir-q").addEventListener("input", renderDir);
  $("#dir-area").addEventListener("change", renderDir);
  $("#dir-form").addEventListener("submit", function (e) { e.preventDefault(); });

  /* ---------- Transparency tabs ---------- */
  var tabs = $$(".tablist [role=tab]");
  function activateTab(t) {
    tabs.forEach(function (x) { var on = x === t; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; $("#" + x.getAttribute("aria-controls")).hidden = !on; });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { activateTab(t); });
    t.addEventListener("keydown", function (e) {
      var n = null;
      if (e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
      if (e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === "Home") n = tabs[0];
      if (e.key === "End") n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); activateTab(n); n.focus(); }
    });
  });

  /* ---------- Newsletter ---------- */
  var nlForm = $("#newsletter-form");
  nlForm.addEventListener("submit", function (e) {
    e.preventDefault(); clearForm(nlForm);
    var v = $("#nl-email").value.trim(); var errs = [];
    if (!validEmail(v)) { setErr("nl-email", "Enter a valid email address."); errs.push({ id: "nl-email", label: "Email address", msg: "enter a valid email address" }); }
    showErrors($("#news-errors"), errs);
    var ok = $("#news-success");
    if (errs.length) { ok.hidden = true; return; }
    ok.textContent = "Thanks for subscribing (prototype only; nothing was sent)."; ok.hidden = false; ok.focus();
  });

  /* ---------- CMS checks ---------- */
  function contrastOf(kind) { return kind === "navy" ? 15.7 : kind === "amber" ? 2.9 : 2.3; }
  function runCms() {
    var checks = [];
    var title = $("#cms-title").value.trim(), head = $("#cms-body").value.trim(), alt = $("#cms-alt").value.trim(), link = $("#cms-link").value.trim(), col = $("#cms-color").value;
    checks.push({ pass: title.length >= 5 && title.length <= 60, ok: "Pass: page title is descriptive (5–60 characters).", fail: "Fix: add a descriptive page title (5–60 characters). WCAG 2.4.2" });
    checks.push({ pass: head.length > 0, ok: "Pass: page has a heading.", fail: "Fix: add a heading so screen-reader users can navigate. WCAG 1.3.1 / 2.4.6" });
    checks.push({ pass: alt.length >= 5 && !/^(image|img|photo|picture)\b/i.test(alt), ok: "Pass: image has meaningful alt text.", fail: "Fix: describe the image in alt text (not just “image” or “photo”). WCAG 1.1.1" });
    checks.push({ pass: link.length > 0 && !/^(click here|here|read more|more|link)$/i.test(link), ok: "Pass: link text makes sense on its own.", fail: "Fix: use link text that describes the destination, not “click here” or “read more”. WCAG 2.4.4" });
    var cr = contrastOf(col);
    checks.push({ pass: cr >= 4.5, ok: "Pass: text contrast is " + cr.toFixed(1) + ":1 (minimum 4.5:1).", fail: "Fix: text contrast is " + cr.toFixed(1) + ":1, below 4.5:1. Choose the navy brand color for text. WCAG 1.4.3" });
    $("#cms-list").innerHTML = checks.map(function (c) { return '<li class="' + (c.pass ? "pass" : "fail") + '"><span aria-hidden="true">' + (c.pass ? "✓" : "✕") + '</span><span><span class="sr-only">' + (c.pass ? "Passed: " : "Failed: ") + "</span>" + esc(c.pass ? c.ok : c.fail) + "</span></li>"; }).join("");
    var fails = checks.filter(function (c) { return !c.pass; }).length;
    $("#cms-status").textContent = fails ? fails + (fails === 1 ? " issue" : " issues") + " to fix before publishing." : "All checks passed. Ready to publish.";
    $("#cms-status").style.color = fails ? "#B3261E" : "#1B6B3A";
  }
  ["cms-title", "cms-body", "cms-alt", "cms-link", "cms-color"].forEach(function (id) { $("#" + id).addEventListener("input", runCms); $("#" + id).addEventListener("change", runCms); });

  /* ---------- init ---------- */
  renderCalendar();
  renderDir();
  drawDistrictMap(null);
  runCms();
  updatePreview();
  $("#lookup-q").value = "619 Monroe";
  doLookup();
})();
