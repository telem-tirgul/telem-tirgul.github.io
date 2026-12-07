/* slots-grid.js – טבלת המועדים (ימים × שעות × מוקדים) – מקור אחד לטופס השיבוץ ולטופס ההרשמה (מנ-635, נועה 7.12: "שיראה בדיוק בדיוק כמו טופס השיבוץ").
   הנתונים והעיצוב הועתקו מ-shibutz.html כמו שהם. שינוי בטבלה – רק כאן (shibutz.html קורא את CITY_SCHEDULE מכאן).
   TELEM_SLOTS.mount(el, cityOrCfg, { max, title, empty, maxText, onChange }) – בונה את הטבלה + מסגרת "שנבחרו"; מחזיר { picked(), clear() } או null אם אין טבלה.
   TELEM_SLOTS.fromGroups(rows) – טבלה מהקבוצות שבמערכת (reg_groups_grid: id, day, start, end, label, location, open) – לטופס ההרשמה (נועה 7.12). */
(function(){
  "use strict";
  var CITY_SCHEDULE = {
    "ראש העין": {
      minWidth: 900,
      times: ["13:00-13:45","13:45-14:30","14:30-15:15","15:30-16:15","16:15-17:00"],
      breakAfterIndex: 2,
      // שלוש השורות הראשונות מסומנות בכוכביות אדומות (**), המפנות להערה
      // שמעל הטבלה ("** השעות בטבלה יתאימו ללוח הצלצולים הבית ספרי")
      footnoteRows: [0, 1, 2],
      grid: (function(){
        // faded:true = מועד סגור להרשמה (תא דהוי) - לא ניתן לבחירה
        var A = [ // 13:00–15:15
          [{cls:'g-gv',name:'גוונים/היובל',faded:true},{cls:'g-bo',name:'בארי/עומר',faded:true}],
          [{cls:'g-gv',name:'גוונים/היובל'},{cls:'g-br',name:'בראשית',faded:true}],
          [{cls:'g-gv',name:'גוונים/היובל'},{cls:'g-bo',name:'בארי/עומר',faded:true}],
          [{cls:'g-br',name:'בראשית'},{cls:'g-bo',name:'בארי/עומר',faded:true}],
          [{cls:'g-gv',name:'גוונים/היובל',faded:true},{cls:'g-br',name:'בראשית',faded:true}]
        ];
        var B = [ // 15:30–17:00
          [{cls:'g-br',name:'בראשית'},{cls:'g-bo',name:'בארי/עומר'}],
          [{cls:'g-bo',name:'בארי/עומר'},{cls:'g-br',name:'בראשית'}],
          [{cls:'g-br',name:'בראשית'},{cls:'g-bo',name:'בארי/עומר'}],
          [{cls:'g-gv',name:'גוונים/היובל'},{cls:'g-bo',name:'בארי/עומר'}],
          [{cls:'g-bo',name:'בארי/עומר'},{cls:'g-br',name:'בראשית'}]
        ];
        return [A, A, A, B, B];
      })()
    },
    "הוד השרון": {
      minWidth: 740,
      times: ["13:30/13:45-14:30","14:15/14:30-15:15","15:15-16:00"],
      breakAfterIndex: -1,
      grid: [
        [ [{cls:'g-br',name:'עתידים'}], [{cls:'g-bo',name:'השחר'}], [{cls:'g-gv',name:'הראשונים'}], [{cls:'g-br',name:'עתידים'}], [{cls:'g-bo',name:'השחר'}] ],
        [ [{cls:'g-br',name:'עתידים'}], [{cls:'g-bo',name:'השחר'}], [{cls:'g-gv',name:'הראשונים'}], [{cls:'g-br',name:'עתידים'}], [{cls:'g-bo',name:'השחר'}] ],
        [ [{cls:'g-gv',name:'הראשונים'}], [{cls:'g-br',name:'עתידים'}], [{cls:'g-bo',name:'השחר'}], [{cls:'g-gv',name:'הראשונים'}], [{cls:'g-br',name:'עתידים'}] ]
      ]
    }
  };
  var DAYS = ["א","ב","ג","ד","ה"];
  var DAY_TH_CLASS = {"א":"th-a","ב":"th-b","ג":"th-g","ד":"th-d","ה":"th-h","ו":"th-g"};
  var dayNamesFull = {"א":"יום א'","ב":"יום ב'","ג":"יום ג'","ד":"יום ד'","ה":"יום ה'","ו":"יום ו'"};
  var CSS = [
    ".tslots{ --maroon:#5A1216; --maroon-light:#8B1E23; --gold:#D9A441; --gold-deep:#C9A45C; --grey:#8C8C8C; --paper:#FFFFFF; --ink:#2B2320; --ink-soft:#6B5F55; --border:#E5DDD3; color-scheme:light; }",
    ".tslots .th-time{ background:var(--maroon); } .tslots .th-a,.tslots .th-h{ background:var(--gold); } .tslots .th-b,.tslots .th-d{ background:var(--grey); } .tslots .th-g{ background:var(--maroon-light); }",
    ".tslots .g-gv{ background:#FBEBD2; color:#8A5A00; } .tslots .g-bo{ background:#E8E8E8; color:#4A4A4A; } .tslots .g-br{ background:#F3D9DA; color:var(--maroon); }",
    ".tslots .g-c4{ background:#E3EEDD; color:#3F6B2F; } .tslots .g-c5{ background:#E1ECF4; color:#2E5A7A; } .tslots .g-c6{ background:#EEE3F1; color:#6A3F7A; }",
    ".tslots td.empty-td{ background:transparent; }",
    ".tslots td.stack-td{ vertical-align:top; } .tslots .slot-stack{ display:flex; flex-direction:column; gap:4px; }",
    ".tslots .slots-wrap{ overflow-x:auto; -webkit-overflow-scrolling:touch; }",
    ".tslots table.slots{ width:100%; min-width:900px; border-collapse:separate; border-spacing:4px; }",
    ".tslots table.slots thead th{ font-family:'Heebo',sans-serif; font-weight:800; font-size:15px; color:#fff; padding:12px 4px; border-radius:12px; text-align:center; white-space:nowrap; }",
    ".tslots table.slots tbody td{ padding:0; border-radius:9px; }",
    ".tslots table.slots tbody td.time-td{ text-align:center; background:#EFE9E2; color:var(--maroon); font-weight:800; font-size:13.5px; border-radius:9px; padding:10px 4px; white-space:nowrap; }",
    ".tslots table.slots thead th.th-time,.tslots table.slots tbody td.time-td{ position:sticky; inset-inline-start:0; z-index:2; width:92px; }",
    ".tslots table.slots tbody td.time-td{ border-left:3px solid var(--maroon-light); }",
    ".tslots table.slots tbody td.day-end{ border-left:3px solid var(--gold); border-radius:9px; }",
    ".tslots table.slots tbody tr.brk td{ border-top:3px solid var(--gold); }",
    ".tslots .slot2{ display:flex; position:relative; }",
    ".tslots .slot2 input{ position:absolute; opacity:0 !important; inset:0; margin:0; cursor:pointer; width:100%; height:100%; }",   /* הכלל הכללי לשדה נעול (opacity:1) הציג ריבוע בתא דהוי */
    ".tslots .slot2 .slot2-face{ display:flex; align-items:center; justify-content:center; text-align:center; min-height:44px; width:100%; border-radius:9px; border:1.5px solid transparent; font-size:11.5px; font-weight:700; line-height:1.3; padding:5px 3px; transition:.12s; }",
    ".tslots .slot2 input:checked + .slot2-face{ border-color:var(--maroon); box-shadow:inset 0 0 0 1.5px var(--maroon); }",
    ".tslots .slot2 input:disabled:not(:checked) + .slot2-face{ opacity:.35; cursor:not-allowed; }",
    ".tslots .slot2 input:focus-visible + .slot2-face{ box-shadow:0 0 0 3px rgba(90,18,22,.25); }",
    ".tslots .slot2 input:disabled:not(:checked) + .slot2-face.transparent-cell{ opacity:.55; cursor:not-allowed; }",
    ".tslots-tip{ position:fixed; z-index:50; pointer-events:none; transform:translate(-50%,-100%); background:#5A1216; color:#fff; font-size:12px; font-weight:700; padding:6px 10px; border-radius:6px; white-space:nowrap; box-shadow:0 2px 8px rgba(0,0,0,.25); opacity:0; transition:opacity .1s; }",
    ".tslots-tip.show{ opacity:1; }",
    ".tslots .slot2-badge{ position:absolute; top:-7px; inset-inline-end:-7px; min-width:19px; height:19px; padding:0 3px; border-radius:999px; background:var(--maroon); color:#fff; font-size:11px; font-weight:800; display:flex; align-items:center; justify-content:center; box-shadow:0 1px 3px rgba(0,0,0,.25); }",
    ".tslots .slot2-badge:empty{ display:none; }",
    ".tslots .faded-note{ text-align:center; margin-top:10px; font-size:13.5px; color:var(--ink-soft); }",
    ".tslots .priorities{ background:var(--paper); border:1px solid var(--border); border-radius:12px; padding:14px 16px; margin-top:14px; }",
    ".tslots .priorities-title{ font-weight:800; font-size:14px; color:var(--maroon); margin-bottom:8px; }",
    ".tslots .priorities-list{ margin:0; padding-inline-start:20px; display:flex; flex-direction:column; gap:5px; }",
    ".tslots .priorities-list li{ font-weight:700; font-size:14.5px; color:var(--ink); }",
    ".tslots .priorities-list li::marker{ color:var(--gold-deep); font-weight:800; }",
    ".tslots .priorities-empty{ font-size:13.5px; color:var(--ink-soft); font-weight:500; }",
    ".tslots .priorities-max{ font-size:12.5px; color:var(--ink-soft); font-weight:600; margin-top:8px; }"
  ].join("\n");
  function css(){ if (document.getElementById("tslotsCss")) return; var st = document.createElement("style"); st.id = "tslotsCss"; st.textContent = CSS; document.head.appendChild(st); }
  var FADED_TIP_TEXT = "תא דהוי - המועד נסגר להרשמה", tip = null, tipT = null;
  function showTip(el){ if (!tip){ tip = document.createElement("div"); tip.className = "tslots-tip"; tip.textContent = FADED_TIP_TEXT; document.body.appendChild(tip); }
    var r = el.getBoundingClientRect(); tip.style.left = (r.left + r.width / 2) + "px"; tip.style.top = (r.top - 8) + "px"; tip.classList.add("show"); }
  function hideTip(){ if (tip) tip.classList.remove("show"); if (tipT){ clearTimeout(tipT); tipT = null; } }
  document.addEventListener("touchstart", hideTip, { passive: true });
  function el(t, c, x){ var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  // טבלה מהקבוצות במערכת: שורה לכל שעה, עמודה לכל מוקד ביום (כמה שצריך), צבע קבוע לכל מוקד בעיר, קבוצה סגורה = תא דהוי
  var LOC_CLS = ["g-br", "g-bo", "g-gv", "g-c4", "g-c5", "g-c6"];
  function fromGroups(rows){
    rows = (rows || []).filter(function(r){ return r && (DAYS.indexOf(r.day) > -1 || r.day === "ו") && /^\d{2}:\d{2}$/.test(String(r.start || "")) && r.location; });
    if (!rows.length) return null;
    var locs = []; rows.forEach(function(r){ if (locs.indexOf(r.location) < 0) locs.push(r.location); }); locs.sort();
    // אותו צבע כמו בטופס השיבוץ למוקד שמופיע שם (גם "בארי" = "בארי/עומר"); מוקד חדש – הצבע הפנוי הבא
    var known = {}; Object.keys(CITY_SCHEDULE).forEach(function(c){ CITY_SCHEDULE[c].grid.forEach(function(row){ row.forEach(function(hs){ hs.forEach(function(h){ known[h.name] = h.cls; h.name.split("/").forEach(function(x){ if (!known[x]) known[x] = h.cls; }); }); }); }); });
    var clsOf = {}, used = [];
    locs.forEach(function(l){ var k = known[l] || l.split("/").map(function(x){ return known[x]; }).filter(Boolean)[0]; if (k && used.indexOf(k) < 0){ clsOf[l] = k; used.push(k); } });
    locs.forEach(function(l){ if (!clsOf[l]){ var f = LOC_CLS.filter(function(c){ return used.indexOf(c) < 0; })[0] || LOC_CLS[locs.indexOf(l) % LOC_CLS.length]; clsOf[l] = f; used.push(f); } });
    var keys = [], lab = {};
    rows.forEach(function(r){ var k = r.start + "|" + (r.end || ""); if (keys.indexOf(k) < 0){ keys.push(k); lab[k] = r.label || (r.start + (r.end ? "-" + r.end : "")); } });
    keys.sort();
    var days = rows.some(function(r){ return r.day === "ו"; }) ? DAYS.concat("ו") : DAYS;   // יום ו' – רק כשיש בו קבוצה
    var grid = keys.map(function(k){ return days.map(function(d){
      return rows.filter(function(r){ return r.day === d && r.start + "|" + (r.end || "") === k; })
        .sort(function(a, b){ return a.location < b.location ? -1 : a.location > b.location ? 1 : 0; })
        .map(function(r){ return { cls: clsOf[r.location], name: r.location, faded: r.open === false, id: r.id }; }); }); });
    // כמו הטבלה באתר (נועה 7.12): עמודה אחת לכל יום; כמה קבוצות באותו יום ושעה – זו מתחת לזו באותו תא; קו זהב בהפסקה בין השעות
    var brk = -1; for (var i = 1; i < keys.length && brk < 0; i++){ var pe = keys[i - 1].split("|")[1], ns = keys[i].split("|")[0]; if (pe && ns > pe) brk = i - 1; }
    return { minWidth: 640, times: keys.map(function(k){ return lab[k]; }), breakAfterIndex: brk, grid: grid, width: days.map(function(){ return 1; }), stack: true, days: days };
  }

  function mount(host, city, o){
    o = o || {}; var cfg = typeof city === "object" ? city : CITY_SCHEDULE[city]; host.innerHTML = ""; if (!cfg) return null; css();
    var max = o.max || 2, order = [], inputs = [], anyFaded = false;
    var box = el("div", "tslots"), wrap = el("div", "slots-wrap"), tbl = el("table", "slots"), thead = el("thead"), tbody = el("tbody");
    tbl.style.minWidth = (cfg.minWidth || 900) + "px";
    var hr = el("tr"); hr.appendChild(el("th", "th-time", "שעה / יום"));
    var dW = function(di){ return cfg.width ? cfg.width[di] : cfg.grid[0][di].length; };
    var days = cfg.days || DAYS;
    days.forEach(function(d, di){ var th = el("th", DAY_TH_CLASS[d], d + "'"); var cs = dW(di); if (cs > 1) th.colSpan = cs; hr.appendChild(th); });
    thead.appendChild(hr);
    function cell(hub, day, time){
      var lb = el("label", "slot2"), inp = el("input"); inp.type = "checkbox";
      inp.dataset.day = day; inp.dataset.time = time; inp.dataset.group = hub.name; if (hub.id != null) inp.dataset.sid = String(hub.id);
      inp.setAttribute("aria-label", dayNamesFull[day] + ", " + time + " - " + hub.name);
      var face = el("span", "slot2-face " + hub.cls, hub.name);
      if (hub.faded){ face.classList.add("transparent-cell"); inp.disabled = true; inp.dataset.faded = "1"; anyFaded = true;
        lb.addEventListener("mouseenter", function(){ showTip(lb); }); lb.addEventListener("mouseleave", hideTip);
        lb.addEventListener("touchstart", function(e){ e.stopPropagation(); showTip(lb); if (tipT) clearTimeout(tipT); tipT = setTimeout(hideTip, 2200); }, { passive: true }); }
            lb.appendChild(inp); lb.appendChild(face); lb.appendChild(el("span", "slot2-badge")); inputs.push(inp); return lb;
    }
    cfg.times.forEach(function(time, ti){
      var tr = el("tr"); if (cfg.breakAfterIndex >= 0 && ti === cfg.breakAfterIndex + 1) tr.className = "brk";
      var td0 = el("td", "time-td", time);
      if (cfg.footnoteRows && cfg.footnoteRows.indexOf(ti) !== -1){ var fm = el("span", "", " **"); fm.style.color = "var(--maroon)"; td0.appendChild(fm); }
      tr.appendChild(td0);
      days.forEach(function(day, di){
        var hubs = cfg.grid[ti][di], dw = dW(di);
        if (!hubs.length){ var et = el("td", "empty-td"); if (dw > 1) et.colSpan = dw; tr.appendChild(et); return; }
        if (cfg.stack){ var std = el("td", "day-end stack-td"), box2 = el("div", "slot-stack"); hubs.forEach(function(hub){ box2.appendChild(cell(hub, day, time)); }); std.appendChild(box2); tr.appendChild(std); return; }
        hubs.forEach(function(hub, hi){
          var td = el("td"); if (hi === hubs.length - 1) td.classList.add("day-end");
          if (hubs.length < dw && hi === hubs.length - 1) td.colSpan = dw - hubs.length + 1;
          var lb = cell(hub, day, time);
          td.appendChild(lb); tr.appendChild(td);
        });
      });
      tbody.appendChild(tr);
    });
    tbl.appendChild(thead); tbl.appendChild(tbody); wrap.appendChild(tbl); box.appendChild(wrap);
    var fn = el("div", "faded-note", "תא דהוי - המועד נסגר להרשמה"); fn.hidden = !anyFaded; box.appendChild(fn);
    var pr = el("div", "priorities"); pr.appendChild(el("div", "priorities-title", o.title || "הקבוצות שנבחרו:"));
    var ol = el("ol", "priorities-list"), em = el("div", "priorities-empty", o.empty || "טרם נבחרו קבוצות"), mx = el("div", "priorities-max");
    pr.appendChild(ol); pr.appendChild(em); pr.appendChild(mx); box.appendChild(pr); host.appendChild(box);
    function paint(){
      inputs.forEach(function(cb){ var r = order.indexOf(cb); cb.nextElementSibling.nextElementSibling.textContent = r > -1 ? String(r + 1) : ""; });
      ol.innerHTML = ""; order.forEach(function(cb){ ol.appendChild(el("li", "", dayNamesFull[cb.dataset.day] + ", " + cb.dataset.time + " - " + cb.dataset.group)); });
      em.hidden = order.length > 0; ol.hidden = order.length === 0;
      var atMax = order.length >= max;
      inputs.forEach(function(cb){ if (cb.dataset.faded === "1"){ cb.disabled = true; return; } cb.disabled = atMax && order.indexOf(cb) === -1; });
      mx.textContent = atMax ? (o.maxText || ("נבחרו " + max + ". כדי לבחור תא אחר, בטלו סימון של אחד הקיימים.")) : "";
      if (o.onChange) o.onChange(api.picked());
    }
    inputs.forEach(function(cb){ cb.addEventListener("change", function(){
      if (cb.checked){ if (order.length >= max){ cb.checked = false; return; } order.push(cb); }
      else { var i = order.indexOf(cb); if (i > -1) order.splice(i, 1); }
      paint(); }); });
    var api = { open: function(){ return inputs.filter(function(cb){ return cb.dataset.faded !== "1"; }).length; },
                picked: function(){ return order.map(function(cb){ var x = { day: cb.dataset.day, time_label: cb.dataset.time, location: cb.dataset.group }; if (cb.dataset.sid) x.session_id = Number(cb.dataset.sid); return x; }); },
                clear: function(){ order = []; inputs.forEach(function(cb){ cb.checked = false; }); paint(); } };
    paint(); return api;
  }
  window.TELEM_SLOTS = { CITY_SCHEDULE: CITY_SCHEDULE, DAYS: DAYS, has: function(c){ return !!CITY_SCHEDULE[c]; }, mount: mount, fromGroups: fromGroups };
})();
