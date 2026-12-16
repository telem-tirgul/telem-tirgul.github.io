/* תלם 5.25.44 (כל-37 I-3, נועה 16.12: "כן כדאי. עדיף אפילו") – עורך הנוסחים של מערכת הניהול, בתוך הטופס.
   עד היום מערכת הניהול נכנסה לדף הטופס (אותו אתר) ועשתה בו את העריכה. מעכשיו הטופס נטען בקופסה (sandbox, בלי גישה לכניסה
   של המנהל/ת), והעריכה עצמה כאן – בתוך הטופס. בין המערכת לטופס עוברות רק הודעות (postMessage):
     המערכת → הטופס (type "telemTXA"): collect (לאסוף את רשימת הטקסטים), preview (הנוסחים בעריכה – תצוגה חיה), show (להראות טקסט), scroll.
     הטופס → המערכת (type "telemTXE"): items (הרשימה), set (נוסח חדש לטקסט – המערכת מנקה ושומרת כמו קודם), reload, scroll.
   המערכת לא סומכת על מה שמגיע מכאן – מנקה כל נוסח (רק עיצוב בסיסי) לפני שהיא מציגה או שומרת.
   נטען רק ב-txedit=1 בתוך מסגרת (texts.js), ופועל רק אחרי הודעה ממערכת הניהול. */
(function(){
  if (!window.TX || !TX.edit || window.parent === window || window.__txEdit) return; window.__txEdit = 1;
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);   // בדיקות מקומיות בלבד
  const OK_ORIGIN = (o) => o === "https://telem-admin.pages.dev" || (LOCAL && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o));
  const HIDE = TX.HIDE, esc = TX.esc;
  const N = (h) => String(h == null ? "" : h).replace(/ /g, " ").replace(/\s+/g, " ").replace(/\s*<br>\s*/g, "<br>").trim();
  const NP = (s) => String(s == null ? "" : s).replace(/\r/g, "").split("\n").map(l => l.replace(/\s+/g, " ").trim()).join("\n").trim();
  const PL = (h) => { try { return new DOMParser().parseFromString(String(h || "").replace(/<br\s*\/?>/gi, "\n"), "text/html").body.textContent || ""; } catch(e) { return ""; } };
  const toEd = (h) => String(h || "").replace(/\{([^{}<>]{1,40})\}/g, (m, n) => `<span class="ftx-ph" contenteditable="false" data-ph="${esc(n)}">${esc(n.trim())}</span>`);
  const fromEd = (el) => { const c = el.cloneNode(true); c.querySelectorAll(".ftx-ph").forEach(s => s.replaceWith(document.createTextNode("{" + s.dataset.ph + "}"))); return N(TX.clean(c.innerHTML)); };
  let NONCE = ((/[#&]n=([a-z0-9]{1,40})/.exec(location.hash) || [])[1]) || "";   // מזהה הטעינה (מהמערכת, בכתובת) – כדי שהמערכת תדע שהתשובה מהטעינה הזו
  const send = (m) => { m.type = "telemTXE"; m.form = TX.form; m.n = NONCE; try { window.parent.postMessage(m, "*"); } catch(e) {} };   // רק נוסחי הטופס (ציבוריים)
  let ITEMS = [], VALS = {}, on = false, IN = null;
  const valOf = (it) => VALS[it.key] != null ? VALS[it.key] : it.def;

  function collect(){
    const d = document, items = [], auto = []; let grp = "פתיחה";
    const HDR = "legend, .sec-h, .terms-box h4, .pm-title, h2, h3, .field-title";
    // נועה 7.11: כותרת קבוצה = רק כותרת שרואים בטופס, ולא שם של כרטיס מסלול (אחרת הקבוצות מתפצלות)
    const isHdr = (el) => el.matches(HDR) && !el.closest(".tk, .ti-card, details.tk, [hidden]") && !!el.getClientRects().length;
    d.querySelectorAll("[data-t], " + HDR).forEach(el => {
      if (el.closest("footer")) grp = "תחתית העמוד";
      else if (isHdr(el)) { const g = (el.textContent || "").replace(/\s+/g, " ").trim(); if (g) grp = g.slice(0, 60); }
      if (!el.hasAttribute("data-t")) return;
      const k = el.getAttribute("data-t"), ta = el.getAttribute("data-ta");
      if (ta) { ta.split(",").forEach(a => { a = a.trim(); items.push({ el, key: k + "." + a, grp, plain: true, attr: true, crit: true, def: NP((el.__txA && el.__txA[a]) || el.getAttribute("data-" + a) || ""), what: a === "card" ? "נוסח האישור – כשמשלמים באשראי" : a === "phone" ? "נוסח האישור – כשמשלמים בטלפון" : a }); }); return; }
      if (el.__txDef == null || el.__txAuto || (!el.__txSet && el.innerHTML !== el.__txDef)) return;   // נבנה / משתנה בקוד
      if (el.closest("[hidden]")) return;   // מוסתר בטופס הזה
      const tag = el.tagName.toLowerCase(), cls = String(el.className || "");
      const what = /error-msg/.test(cls) ? "הודעת שגיאה" : /hint/.test(cls) ? "הסבר מתחת לשדה" : tag === "option" ? "אפשרות ברשימה" : tag === "legend" || /sec-h/.test(cls) || /^h\d$/.test(tag) ? "כותרת" : tag === "li" ? "סעיף" : tag === "p" ? "פסקה" : tag === "button" ? "כפתור" : el.closest("label") ? "שם שדה / תיבת סימון" : "טקסט";
      items.push({ el, key: k, grp, def: tag === "option" ? NP(PL(el.__txDef)) : N(TX.clean(el.__txDef)), what, plain: tag === "option", opt: tag === "option", crit: !!el.closest(".terms-box, .consent, .consents-box") });
    });
    // תבניות (טקסט שנבנה בקוד) – לפי הקבוצה שהטופס הגדיר
    Object.keys(TX.reg || {}).forEach(k => { const r = TX.reg[k], l = String(r.label || k), i = l.indexOf(" · ");
      items.push({ key: k, tpl: !r.plain, plain: !!r.plain, vars: r.vars || {}, req: r.req || [], grp: r.group || (i > 0 ? l.slice(0, i) : "טקסטים נוספים"), def: r.plain ? NP(r.def) : N(TX.clean(r.def)), what: r.group || i < 0 ? l : l.slice(i + 3) }); });
    // מה שנבנה בקוד ולא נערך כאן – לקריאה בלבד
    const seen = new Set(); grp = "פתיחה";
    const walker = d.createTreeWalker(d.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeType === 1) { if (n.matches && n.matches(HDR)) { const g = (n.textContent || "").replace(/\s+/g, " ").trim(); if (g) grp = g.slice(0, 60); } continue; }
      const p = n.parentElement, s = (n.nodeValue || "").replace(/\s+/g, " ").trim();
      if (!p || !/[֐-׿]/.test(s) || s.length < 2) continue;
      if (p.closest("[data-t], [data-tx], script, style, select, option, textarea, .preview-banner, [hidden], .hp-field")) continue;
      if (!p.getClientRects().length) continue;
      const key = grp + "|" + s; if (seen.has(key)) continue; seen.add(key);
      if (TX.seen && TX.seen[s] && TX.reg && TX.reg[TX.seen[s]]) continue;   // נועה 7.11: טקסט שנבנה בקוד אבל עריך (מופיע ברשימה) – לא "לקריאה בלבד"
      auto.push({ grp, text: s });
    }
    // נועה 7.11: הרשימה לפי סדר ההופעה בטופס (גם טקסטים שנבנים בקוד – לפי המקום שלהם בדף); מה שלא מופיע עכשיו – בסוף הקבוצה שלו
    { const pos = new Map(), txtPos = []; let g = "פתיחה", n = 0;
      d.querySelectorAll("[data-t], [data-tx], " + HDR).forEach(el => {
        if (el.closest("footer")) g = "תחתית העמוד"; else if (isHdr(el)) { const t = (el.textContent || "").replace(/\s+/g, " ").trim(); if (t) g = t.slice(0, 60); }
        el.__fxPos = n; const k = el.getAttribute("data-tx"); if (k && !pos.has(k) && !el.closest("[hidden]")) pos.set(k, { i: n, g }); n++; });
      // טקסט פשוט שנבנה בקוד (בלי data-tx) – לפי התאמת הטקסט בדף
      const vis = [...d.querySelectorAll("body *")].filter(e => !e.children.length || e.childElementCount < 3).filter(e => e.getClientRects().length);
      const findTxt = (txt) => { const t = String(txt || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(); if (t.length < 3 || /\{/.test(t)) return null;
        const e = vis.find(x => (x.textContent || "").replace(/\s+/g, " ").trim() === t) || vis.find(x => !x.children.length && (x.textContent || "").replace(/\s+/g, " ").includes(t)); if (!e) return null; let best = null;
        d.querySelectorAll("[data-t], [data-tx], " + HDR).forEach(x => { if (x.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING || x === e) best = x; }); return best ? { i: (best.__fxPos || 0) + 0.5, g: null, near: true } : { i: -0.5, g: null, near: true }; };
      items.forEach((it, j) => { it.ord = j;
        if (it.el) { it.pos = it.el.__fxPos; return; }
        let p = pos.get(it.key); if (!p) { const sn = TX.seen || {}; for (const t of Object.keys(sn)) { if (sn[t] !== it.key) continue; p = findTxt(t); if (p) break; } }
        if (p) { it.pos = p.i; it.near = !!p.near; if (p.g && TX.form !== "thank-you") it.grp = p.g; } });
      if (TX.form === "thank-you") items.forEach(it => { if (it.pos == null) it.grp = "לא מופיע בגרסה שנבחרה (בחירת גרסה מעל התצוגה)"; else if (/^תחתית/.test(it.what || "")) it.grp = "תחתית העמוד"; else if (it.tpl || it.plain) it.grp = "בגרסה שנבחרה – לפי הסדר בדף"; });
      const placed = items.filter(it => it.pos != null).sort((x, y) => x.pos - y.pos || x.ord - y.ord);
      if (TX.form !== "thank-you") placed.forEach((it, j) => { if (it.near && j > 0) it.grp = placed[j - 1].grp; });   // באותה קבוצה של מה שלידו בטופס
      const rest = items.filter(it => it.pos == null), out = placed.slice();
      rest.forEach(it => { let k = -1; out.forEach((x, j) => { if (x.grp === it.grp) k = j; }); if (k >= 0) out.splice(k + 1, 0, it); else out.push(it); });
      items.length = 0; out.forEach(x => items.push(x)); }
    return { items, auto };
  }
  // ---------------- עריכה על הטופס עצמו (5.21.8, נועה 4.11): מעבירים את העכבר – מסומן; לחיצה – חלונית קטנה מעליו
  const norm = (t) => String(t || "").replace(/\s+/g, " ").trim();
  let seenN = null, seenSrc = -1;
  function find(t){ if (!t || !t.closest) return null;
    const byKey = (k) => ITEMS.find(x => x.key === k && !x.attr && !x.opt);
    let el = t.closest("[data-tx]"); if (el) { const it = byKey(el.getAttribute("data-tx")); if (it) return { el, it }; }
    el = t.closest("[data-t]"); if (el && !el.hasAttribute("data-ta")) { const it = byKey(el.getAttribute("data-t")); if (it) return { el, it }; }
    const seen = TX.seen || {}; if (!seenN || seenSrc !== Object.keys(seen).length) { seenN = {}; Object.keys(seen).forEach(k => seenN[norm(k)] = seen[k]); seenSrc = Object.keys(seen).length; }
    for (let x = t, i = 0; x && i < 5 && x !== document.body; i++, x = x.parentElement) { const k = seenN[norm(x.textContent)]; if (k) { const it = byKey(k); if (it) return { el: x, it, seen: true }; } }
    return null; }
  const ICSS = `.ftx-hov{ outline:2px dashed #C9A227 !important; outline-offset:2px; cursor:text !important; }
 .ftx-on{ outline:2.5px solid #5A1216 !important; outline-offset:3px; }
 .ftx-ibox{ position:absolute; z-index:99999; background:#fff; border:1.5px solid #5A1216; border-radius:12px; box-shadow:0 8px 28px rgba(0,0,0,.18); padding:8px; font:15px/1.5 Heebo, Arial, sans-serif; color:#2B2320; text-align:right; }
 .ftx-itb{ display:flex; gap:4px; align-items:center; flex-wrap:wrap; margin-bottom:6px; } .ftx-itb button{ min-width:30px; height:30px; border:1px solid #E5DBD0; border-radius:7px; background:#fff; cursor:pointer; font-size:14px; padding:0 6px; }
 .ftx-itb .cl{ min-width:24px; width:24px; height:24px; border-radius:50%; } .ftx-itb .w{ font-size:12px; color:#6B5F55; margin-inline-start:auto; }
 .ftx-ied{ display:block; width:100%; box-sizing:border-box; min-height:38px; border:1px solid #E2C766; background:#FFFBEA; border-radius:8px; padding:7px 10px; font:inherit; outline:none; white-space:pre-wrap; }
 textarea.ftx-ied{ resize:vertical; } .ftx-ph{ display:inline-block; background:#EFE6FA; color:#4B2A7B; border:1px solid #D4C2EE; border-radius:6px; padding:0 6px; margin:0 1px; font-size:12.5px; font-weight:700; }
 .ftx-ph::before{ content:"{"; opacity:.5; } .ftx-ph::after{ content:"}"; opacity:.5; } .ftx-ivars{ margin-top:5px; font-size:12px; color:#6B5F55; } .ftx-ivars button{ cursor:pointer; }
 .ftx-ib{ display:flex; gap:6px; align-items:center; margin-top:8px; } .ftx-ib .sp{ flex:1; } .ftx-ib button{ border:1px solid #E5DBD0; background:#fff; border-radius:8px; padding:5px 12px; cursor:pointer; font:inherit; font-size:13.5px; }
 button:disabled{ pointer-events:none; }
 .ftx-ib .pri{ background:#5A1216; color:#fff; border-color:#5A1216; font-weight:700; } .ftx-ist{ font-size:12px; color:#8A6A00; }
 .ftx-lnk{ display:flex; gap:6px; margin-top:6px; } .ftx-lnk input{ flex:1; height:32px; border:1px solid #E5DBD0; border-radius:7px; padding:0 8px; font:inherit; direction:ltr; } .ftx-lnk .err{ color:#B3261E; font-size:12px; align-self:center; }`;
  function inlineInit(){ const d = document; if (on || !d.body) return; on = true;
    const st = d.createElement("style"); st.textContent = ICSS; d.head.appendChild(st);
    let hov = null; const inBox = (t) => IN && IN.box.contains(t);
    d.addEventListener("mouseover", (e) => { if (inBox(e.target)) return; const f = find(e.target), el = f && f.el; if (hov && hov !== el) hov.classList.remove("ftx-hov"); hov = el; if (el) el.classList.add("ftx-hov"); }, true);
    ["mousedown", "pointerdown"].forEach(ev => d.addEventListener(ev, (e) => { if (!inBox(e.target) && find(e.target)) e.preventDefault(); }, true));   // שלא ייפתח / יסומן משהו בטופס
    const at = (e) => { const f = find(e.target); if (f) return f; const b = [...d.querySelectorAll("button:disabled")].find(x => { const r = x.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }); return b ? find(b) : null; };   // כפתור שעוד לא פעיל (למשל "שליחה") – גם נערך
    d.addEventListener("click", (e) => { if (inBox(e.target)) return; const f = at(e); if (!f) { inlEnd(); return; } e.preventDefault(); e.stopPropagation(); inlOpen(f); }, true);
    d.addEventListener("keydown", (e) => { if (e.key === "Escape") inlEnd(); }, true);
    let sT = 0; window.addEventListener("scroll", () => { clearTimeout(sT); sT = setTimeout(() => send({ op: "scroll", y: Math.round(window.scrollY) }), 150); }, { passive: true });
  }
  function inlEnd(){ const x = IN; if (!x) return; IN = null; try { x.box.remove(); x.el.classList.remove("ftx-on"); } catch(e) {}
    if (x.changed && (x.seen || TX.form === "thank-you")) send({ op: "reload" }); }   // טקסט שנכנס כ-textContent – מתעדכן אחרי טעינה מחדש
  function inlOpen(f){ inlEnd(); const d = document, it = f.it, el = f.el, C = TX.COLORS || {};
    const box = d.createElement("div"); box.className = "ftx-ibox"; box.dir = "rtl";
    const tb = it.plain ? "" : `<button type="button" data-c="bold" title="מודגש"><b>B</b></button><button type="button" data-c="underline" title="קו תחתון"><u>U</u></button><button type="button" data-c="italic" title="נטוי"><i>I</i></button>`
      + Object.keys(C).map(k => `<button type="button" class="cl" data-c="color" data-v="${C[k]}" style="background:${C[k]}" title="צבע"></button>`).join("") + `<button type="button" data-c="link" title="קישור">🔗</button><button type="button" data-c="clear" title="בלי עיצוב">⌫</button>`;
    const vars = it.tpl && Object.keys(it.vars || {}).length ? `<div class="ftx-ivars">משבצות (מתמלאות לבד): ${Object.keys(it.vars).map(v => `<button type="button" class="ftx-ph" data-ph="${esc(v)}" title="הוספה לטקסט">${esc(v.trim())}</button>`).join(" ")}</div>` : "";
    box.innerHTML = `<div class="ftx-itb">${tb}<span class="w">${esc(it.what || "")}</span></div>${it.plain ? `<textarea class="ftx-ied" rows="2"></textarea>` : `<div class="ftx-ied" contenteditable="true"></div>`}${vars}
      <div class="ftx-lnk" hidden><input type="url" placeholder="https://… / tel:05… / mailto:…" aria-label="כתובת הקישור"><button type="button" data-lok>הוספה</button><span class="err"></span></div>
      <div class="ftx-ib"><button type="button" data-rs>↺ הנוסח המקורי</button>${it.crit ? "" : `<button type="button" data-hd>${valOf(it) === HIDE ? "↩ החזרה לטופס" : "🚫 הסרה מהטופס"}</button>`}<span class="ftx-ist"></span><span class="sp"></span><button type="button" class="pri" data-done>סיום</button></div>`;
    d.body.appendChild(box);
    const ed = box.querySelector(".ftx-ied"), stE = box.querySelector(".ftx-ist");
    const fill = (v) => { if (v === HIDE) v = it.def; if (it.plain) ed.value = it.attr || it.opt ? PL(v) : v; else ed.innerHTML = it.tpl ? toEd(TX.clean(v)) : TX.clean(v); };
    fill(valOf(it));
    const paint = () => { const r = el.getBoundingClientRect(), vw = d.documentElement.clientWidth, bw = Math.min(560, vw - 16); box.style.width = bw + "px";
      box.style.top = (r.bottom + window.scrollY + 8) + "px"; box.style.left = Math.max(8, Math.min(vw - bw - 8, r.right - bw)) + "px"; };
    paint();
    const upd = () => { const v = it.plain ? NP(ed.value) : fromEd(ed); VALS[it.key] = v; IN.changed = true; send({ op: "set", key: it.key, value: v }); stE.textContent = "· לא נשמר"; requestAnimationFrame(paint); };
    ed.addEventListener("input", upd);
    ed.addEventListener("paste", (ev) => { if (it.plain) return; ev.preventDefault(); d.execCommand("insertText", false, (ev.clipboardData || window.clipboardData).getData("text/plain")); });
    // קישור – שדה בתוך החלונית (בקופסה אין prompt)
    const lk = box.querySelector(".ftx-lnk"), lkIn = lk.querySelector("input"), lkErr = lk.querySelector(".err"); let lkRange = null;
    lk.querySelector("[data-lok]").onclick = () => { const u = lkIn.value.trim(); if (!/^(https:\/\/|tel:|mailto:)/i.test(u)) { lkErr.textContent = "רק https:// / tel: / mailto:"; return; }
      ed.focus(); if (lkRange) { const s = window.getSelection(); s.removeAllRanges(); s.addRange(lkRange); } d.execCommand("createLink", false, u); lk.hidden = true; lkErr.textContent = ""; upd(); };
    box.querySelectorAll("[data-c]").forEach(b => b.onmousedown = (ev) => { ev.preventDefault(); ed.focus(); const c = b.dataset.c;
      if (c === "link") { const s = window.getSelection(); lkRange = s.rangeCount ? s.getRangeAt(0).cloneRange() : null; lk.hidden = false; lkIn.value = "https://"; setTimeout(() => lkIn.focus(), 0); return; }
      else if (c === "color") { d.execCommand("styleWithCSS", false, false); d.execCommand("foreColor", false, b.dataset.v); }
      else if (c === "clear") { d.execCommand("removeFormat"); d.execCommand("unlink"); }
      else d.execCommand(c); upd(); });
    box.querySelectorAll("[data-ph]").forEach(b => b.onmousedown = (ev) => { ev.preventDefault(); ed.focus(); d.execCommand("insertHTML", false, toEd("{" + b.dataset.ph + "}") + "&nbsp;"); upd(); });
    box.querySelector("[data-rs]").onclick = () => { fill(it.def); upd(); };
    box.querySelector("[data-done]").onclick = () => inlEnd();
    { const hb = box.querySelector("[data-hd]"); if (hb) hb.onclick = () => { const v = valOf(it) === HIDE ? it.def : HIDE; VALS[it.key] = v; IN.changed = true; send({ op: "set", key: it.key, value: v, hide: true }); inlEnd(); }; }
    IN = { box, el, it, seen: !!f.seen, changed: false }; el.classList.add("ftx-on"); el.classList.remove("ftx-hov");
    ed.focus(); if (!it.plain) { const r = d.createRange(); r.selectNodeContents(ed); r.collapse(false); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); }
  }
  function show(key){ const it = ITEMS.find(x => x.key === key); let el = it && it.el;
    if (!el || !el.isConnected) el = document.querySelector(`[data-tx="${CSS.escape(key)}"]`) || document.querySelector(`[data-t="${CSS.escape(key)}"]`);
    if (!el) return; try { el.scrollIntoView({ block: "center", behavior: "smooth" }); el.style.outline = "3px solid #C9A227"; el.style.outlineOffset = "2px"; clearTimeout(el.__ftxT); el.__ftxT = setTimeout(() => { el.style.outline = ""; el.style.outlineOffset = ""; }, 1800); } catch(e) {} }

  // ---------------- ההודעות ממערכת הניהול
  const SER = ["key", "grp", "def", "what", "plain", "attr", "opt", "crit", "tpl", "vars", "req"];
  window.addEventListener("message", async (ev) => {
    if (ev.source !== window.parent || !OK_ORIGIN(ev.origin) || !ev.data || ev.data.type !== "telemTXA") return;
    const m = ev.data;
    if (m.op === "collect") {
      try { await Promise.race([TX.ready, new Promise(r => setTimeout(r, 3000))]); } catch(e) {}
      if (m.map && typeof m.map === "object") { VALS = m.map; try { TX.preview(VALS); } catch(e) {} }
      const r = collect(); ITEMS = r.items;
      inlineInit(); if (m.y) try { window.scrollTo(0, +m.y || 0); } catch(e) {}
      send({ op: "items", send: !!m.send, items: m.send ? r.items.map(it => { const o = {}; SER.forEach(k => { if (it[k] != null) o[k] = it[k]; }); return o; }) : [], auto: m.send ? r.auto : [] });
    } else if (m.op === "preview") { VALS = m.map && typeof m.map === "object" ? m.map : {}; try { TX.preview(VALS); } catch(e) {} }
    else if (m.op === "show") show(String(m.key || ""));
    else if (m.op === "end") inlEnd();
  });

})();
