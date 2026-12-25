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
  const k = e => e.key === "Escape" && close();
  document.addEventListener("keydown", k);
  w.addEventListener("click", e => (e.target === w || e.target.closest("[data-x]")) && close());
  document.body.append(w);
  onReady?.(w, close);
  return { w, close };
}
export const ask = (text, ok = "تأكيد", bad = true) => new Promise(r => {
  let ans = false;
  const s = sheet("تأكيد", `<p class="q">${esc(text)}</p><div class="row"><button class="btn soft" data-x>إلغاء</button><button class="btn ${bad ? "red" : ""}" data-ok>${esc(ok)}</button></div>`, (w, close) => { $("[data-ok]", w).onclick = () => { ans = true; close(); r(true); }; });
  new MutationObserver((_, o) => { if (!s.w.isConnected) { o.disconnect(); if (!ans) r(false); } }).observe(document.body, { childList: true });
});
// حقل واحد: {k,l,t,v,o,req,h}
export const field = f => {
  const id = "f-" + f.k, a = `id="${id}" name="${f.k}" ${f.req ? "required" : ""}`;
  const i = f.t === "sel" ? `<select ${a}>${f.o.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(f.v ?? "") === String(v) ? "selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`
    : f.t === "area" ? `<textarea ${a} rows="${f.rows || 3}" maxlength="${f.max || 600}" placeholder="${esc(f.ph || "")}">${esc(f.v ?? "")}</textarea>`
    : f.t === "chk" ? `<label class="chk"><input type="checkbox" ${a} ${f.v ? "checked" : ""}><span>${esc(f.l)}</span></label>`
    : `<input ${a} type="${f.t === "num" ? "text" : f.t || "text"}" ${f.t === "num" ? 'inputmode="decimal" dir="ltr"' : f.t === "tel" ? 'dir="ltr" inputmode="tel"' : ""} value="${esc(f.v ?? "")}" placeholder="${esc(f.ph || "")}" ${f.max ? `maxlength="${f.max}"` : ""}>`;
  return `<div class="f ${f.half ? "half" : ""}">${f.t === "chk" ? "" : `<label for="${id}">${esc(f.l)}${f.req ? "" : f.opt === false ? "" : ' <i class="opt">اختياري</i>'}</label>`}${i}${f.h ? `<small>${esc(f.h)}</small>` : ""}</div>`;
};
export const vals = root => Object.fromEntries($$("[name]", root).map(e => [e.name, e.type === "checkbox" ? e.checked : e.inputMode === "decimal" ? (e.value.trim() === "" ? 0 : +en(e.value)) : en(e.value.trim())]));
export function check(root) {
  for (const e of $$("[name]", root)) {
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
