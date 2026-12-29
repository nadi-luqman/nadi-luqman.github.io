// النوافذ والتنبيهات والحقول المشتركة
import { ICONS } from "./icons.js";
import { $, $$, en, esc } from "./util.js";
export function toast(t, bad) {
  $$(".toast").forEach(x => x.remove());
  const d = document.createElement("div");
  d.className = "toast" + (bad ? " bad" : "");
  d.setAttribute("role", "status");
  d.textContent = t;
  document.body.append(d);
  setTimeout(() => d.remove(), 2600);
}
export const oops = e => { console.error(e); toast(e?.code === "permission-denied" ? "ليست لديك صلاحية لهذا" : navigator.onLine === false ? "لا يوجد اتصال بالإنترنت" : "تعذّر الحفظ. حاول مرة أخرى", true); };
export function sheet(title, html, onReady) {
  const w = document.createElement("div");
  w.className = "mdl";
  w.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="bh"><h3>${esc(title)}</h3><button class="ib" data-x aria-label="إغلاق">${ICONS.x}</button></div><div class="bb">${html}</div></div>`;
  const close = () => { w.remove(); document.removeEventListener("keydown", k); };
  // Esc يغلق أعلى نافذة، وEnter من خانة كتابة يضغط زر الحفظ
  const k = e => {
    if ([...document.querySelectorAll(".mdl")].at(-1) !== w) return;
    if (e.key === "Escape") close();
    else if (e.key === "Enter" && !e.isComposing && e.target.matches?.("input:not([type=checkbox]):not([type=file]):not([type=search])") && w.contains(e.target)) { const b = w.querySelector("[data-ok]") || w.querySelector("#sv"); if (b) { e.preventDefault(); b.click(); } }
  };
  document.addEventListener("keydown", k);
  w.addEventListener("click", e => (e.target === w || e.target.closest("[data-x]")) && close());
  document.body.append(w);
  onReady?.(w, close);
  if (matchMedia("(min-width:1000px) and (hover:hover)").matches) (w.querySelector(".bb input:not([type=date]):not([type=file]):not([type=hidden]),.bb select,.bb textarea") || w.querySelector("[data-ok]"))?.focus({ preventScroll: true });
  return { w, close };
}
export const ask = (text, ok = "تأكيد", bad = true) => new Promise(r => {
  let ans = false;
  const s = sheet("تأكيد", `<p class="q">${esc(text)}</p><div class="row"><button class="btn soft" data-x>إلغاء</button><button class="btn ${bad ? "red" : ""}" data-ok>${esc(ok)}</button></div>`, (w, close) => { $("[data-ok]", w).onclick = () => { ans = true; close(); r(true); }; });
  new MutationObserver((_, o) => { if (!s.w.isConnected) { o.disconnect(); if (!ans) r(false); } }).observe(document.body, { childList: true });
});
// تاريخ الميلاد: يوم وشهر وسنة، بالشكل نفسه على كل الأجهزة. الحقل المخفي يحمل القيمة 2015-03-02
const MON = ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"];
const p2 = n => String(n).padStart(2, "0"), dobOK = (y, m, d) => new Date(y, m - 1, d).getDate() === +d;
const dobIn = (a, v) => {
  const [y, m, d] = (v || "").split("-"), now = new Date().getFullYear(), op = (k, h, L, c) => `<select data-dob="${k}" aria-label="${h}"><option value="">${h}</option>${L.map(([x, t]) => `<option value="${x}" ${x === c ? "selected" : ""}>${t}</option>`).join("")}</select>`, R = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  return `<div class="dob"><input ${a} type="date" tabindex="-1" aria-hidden="true" value="${esc(v ?? "")}">${op("d", "اليوم", R(31, i => [p2(i + 1), i + 1]), d)}${op("m", "الشهر", R(12, i => [p2(i + 1), `${i + 1} ${MON[i]}`]), m)}${op("y", "السنة", R(now - 1953, i => [String(now - 4 - i), now - 4 - i]), y)}</div>`;
};
export const dobShow = root => $$(".dob", root).forEach(w => { const [y, m, d] = $("input", w).value.split("-"); if (d) for (const [k, x] of [["y", y], ["m", m], ["d", d]]) $(`[data-dob=${k}]`, w).value = x; });
const onDob = e => { const w = e.target.closest?.(".dob"); if (!w) return; if (e.target.matches("input")) return dobShow(w.parentNode); const [d, m, y] = ["d", "m", "y"].map(k => $(`[data-dob=${k}]`, w).value); $("input", w).value = d && m && y && dobOK(y, m, d) ? `${y}-${m}-${d}` : ""; };
// كل رقم يُكتب بالعربية يصبح إنجليزياً في الخانة نفسها أثناء الكتابة، قبل أن تقرأه الصفحة. لوحات الحروف تكتب على مرحلتين، فيُنتظر انتهاؤها
const digits = e => {
  const i = e.target; if (e.isComposing || !i.matches?.("input,textarea") || /^(checkbox|radio|file|date|time|range|color|number)$/.test(i.type)) return;
  const dec = /decimal|numeric/.test(i.inputMode), f = v => (dec ? en(v).replace(/[٫،]/g, ".").replace(/٬/g, "") : en(v)), v = f(i.value); if (v === i.value) return;
  const a = i.selectionStart, k = a == null ? 0 : f(i.value.slice(0, a)).length; i.value = v; try { if (a != null && document.activeElement === i) i.setSelectionRange(k, k); } catch {}
  if (e.type !== "input") i.dispatchEvent(new Event("input", { bubbles: true }));
};
["input", "compositionend", "change"].forEach(k => addEventListener(k, digits, true));
addEventListener("change", onDob); addEventListener("input", onDob);
// حقل واحد: {k,l,t,v,o,req,h}
export const field = f => {
  const id = "f-" + f.k, a = `id="${id}" name="${f.k}" ${f.req ? "required" : ""}`;
  const i = f.t === "dob" ? dobIn(a, f.v) : f.t === "sel" ? `<select ${a}>${f.o.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(f.v ?? "") === String(v) ? "selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`
    : f.t === "area" ? `<textarea ${a} rows="${f.rows || 3}" maxlength="${f.max || 600}" placeholder="${esc(f.ph || "")}">${esc(f.v ?? "")}</textarea>`
    : f.t === "chk" ? `<label class="chk"><input type="checkbox" ${a} ${f.v ? "checked" : ""}><span>${esc(f.l)}</span></label>`
    : `<input ${a} type="${["num", "doc"].includes(f.t) ? "text" : f.t || "text"}" ${f.t === "num" ? 'inputmode="decimal" dir="ltr"' : f.t === "tel" ? 'dir="ltr" inputmode="tel"' : f.t === "doc" ? 'dir="ltr" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false"' : ""} value="${esc(f.v ?? "")}" placeholder="${esc(f.ph || "")}" ${f.max ? `maxlength="${f.max}"` : ""}>`;
  return `<div class="f ${f.half ? "half" : ""}">${f.t === "chk" ? "" : `<label for="${id}">${esc(f.l)}${f.req ? "" : f.opt === false ? "" : ' <i class="opt">اختياري</i>'}</label>`}${i}${f.h ? `<small>${esc(f.h)}</small>` : ""}</div>`;
};
export const vals = root => Object.fromEntries($$("[name]", root).map(e => [e.name, e.type === "checkbox" ? e.checked : e.inputMode === "decimal" ? (e.value.trim() === "" ? 0 : +en(e.value)) : en(e.value.trim())]));
export function check(root) {
  for (const e of $$("[name]", root)) {
    const w = e.closest(".dob");
    if (w && e.required && !e.value) { const s = $$("select", w), z = s.find(x => !x.value); (z || s[0]).focus(); toast(z ? "أكمل تاريخ الميلاد: اليوم والشهر والسنة" : "هذا التاريخ غير موجود. راجع اليوم والشهر", true); return false; }
    if (e.required && !e.value.trim()) { e.focus(); toast(`أكمل خانة «${e.closest(".f").querySelector("label").firstChild.textContent.trim()}»`, true); return false; }
    if (e.inputMode === "decimal" && e.value.trim() && !(+en(e.value) >= 0)) { e.focus(); toast("أدخل رقماً صحيحاً", true); return false; }
  }
  return true;
}
// يمنع الضغط المزدوج، ويعرض الخطأ إن وقع
export async function busy(b, f) {
  if (b.disabled) return;
  b.disabled = true;
  b.classList.add("wait");
  try { return await f(); } catch (e) { oops(e); } finally { b.disabled = false; b.classList.remove("wait"); }
}
export const form = (title, fields, onSave, { ok = "حفظ", top = "", onDel, del = "حذف" } = {}) => sheet(title, `${top}<div class="fs">${fields.map(field).join("")}</div><div class="row">${onDel ? `<button class="btn soft redt" data-del>${esc(del)}</button>` : ""}<button class="btn" data-ok>${esc(ok)}</button></div>`, (w, close) => {
  $("[data-ok]", w).onclick = e => check(w) && busy(e.currentTarget, async () => { if ((await onSave(vals(w), w)) !== false) close(); });
  if (onDel) $("[data-del]", w).onclick = e => busy(e.currentTarget, async () => { if ((await onDel()) !== false) close(); });
});
export const fileIn = (id, accept, t) => `<label class="btn soft fin"><input id="${id}" type="file" accept="${accept}"><span>${t}</span></label>`;
addEventListener("change", e => { if (e.target.closest?.(".fin") && e.target.files[0]) e.target.nextElementSibling.textContent = e.target.files[0].name; });
export const sw = (k, on, t, s = "") => `<div class="swr"><div class="gr"><b class="b">${t}</b>${s ? `<small>${s}</small>` : ""}</div><button type="button" class="tg" role="switch" aria-checked="${!!on}" data-tg="${k}" aria-label="${esc(t)}"></button></div>`;
export const empty = (t, b = "") => `<div class="empty"><i aria-hidden="true"></i><p>${esc(t)}</p>${b}</div>`;
export const seg = (items, on, attr = "data-seg") => `<div class="seg" role="tablist">${items.map(([k, l]) => `<button role="tab" ${attr}="${k}" aria-selected="${k === on}">${esc(l)}</button>`).join("")}</div>`;
export const tag = (t, c = "") => `<span class="tag ${c}">${esc(t)}</span>`;
export const stTag = s => tag(s, s === "منسحب" ? "bad" : s === "منقطع" || s === "احتياط" ? "warn" : "ok");

// جدول الكمبيوتر: cols = [المفتاح، العنوان، قيمة الترتيب، العرض]. الضغط على العنوان يرتّب، وعلى الصف يفتحه
const SORT = {};
export function table(el, id, cols, rows, href) {
  const draw = () => {
    const [k, d] = SORT[id] || [cols[0][0], 1], c = cols.find(x => x[0] === k) || cols[0], v = r => c[2](r) ?? "";
    const L = rows.slice().sort((a, b) => d * (typeof v(a) === "number" && typeof v(b) === "number" ? v(a) - v(b) : String(v(a)).localeCompare(String(v(b)), "ar")));
    el.innerHTML = `<div class="tw"><table class="tbl"><thead><tr>${cols.map(x => `<th aria-sort="${x[0] === k ? (d > 0 ? "ascending" : "descending") : "none"}"><button data-k="${x[0]}">${x[1]}</button></th>`).join("")}</tr></thead><tbody>${L.map(r => `<tr data-h="${esc(href(r))}">${cols.map((x, i) => `<td>${i ? (x[3] || (q => esc(x[2](q))))(r) : `<a href="#${esc(href(r))}">${(x[3] || (q => esc(x[2](q))))(r)}</a>`}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    $$("[data-k]", el).forEach(b => (b.onclick = () => { SORT[id] = [b.dataset.k, b.dataset.k === k ? -d : 1]; draw(); $(`[data-k="${b.dataset.k}"]`, el).focus(); }));
    $$("tr[data-h]", el).forEach(t => (t.onclick = e => { if (!e.target.closest("a,button")) location.hash = t.dataset.h; }));
  };
  draw();
}
