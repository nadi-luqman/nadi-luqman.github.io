// برنامج اللقاء: تشيك المشرف على المحاور، وجدول التصوير للإعلام
// x/run: التشيك، للمشرف والإدارة فقط. x/photo: اقتراح المشرف للتصوير. x/shoot: قرار الإعلام. لا يقرأ الطالب أياً منها
import { deleteField, get, list, set, upd, where } from "./fb.js";
import { ICONS } from "./icons.js";
import { page } from "./nav.js";
import { KIND, S, isMedia, mgr } from "./state.js";
import { $, $$, addDays, byName, cnt, dayN, dm, esc, hm, inDays, meetList, mins, span, toHM, today } from "./util.js";
import { busy, empty, form, oops, tag, toast } from "./ui.js";
import { whereH } from "./student.js";
import { fx, work } from "./fix.js";

export const keyOf = (x, i) => x.i || "k" + i; // المحاور القديمة بلا معرّف تُعرف بترتيبها
const now = () => new Date().toTimeString().slice(0, 5), doc = (sid, d) => get(`sections/${sid}/x/${d}`).catch(() => null);
// كتابة حقل داخل مستند قد لا يكون موجوداً بعد
const put = async (sid, d, have, mid, key, v, more = {}) => { const p = `sections/${sid}/x/${d}`; if (have) await upd(p, { [`m.${mid}.${key}`]: v === null ? deleteField() : v, ...more }); else await set(p, { m: v === null ? {} : { [mid]: { [key]: v } }, ...more }); };
const over = m => m.d < today() || (m.d === today() && now() > m.t);
// التشيك لمشرف الشعبة يوم اللقاء واليوم الذي يليه، وبعدها للمدير بوضع التصحيح
const open = (sec, m) => work(sec) && m.d <= today() && (mgr() || addDays(m.d, 1) >= today());
export async function runData(sid) { const [run, photo, shoot] = await Promise.all([doc(sid, "run"), doc(sid, "photo"), doc(sid, "shoot")]); return { run, photo, shoot }; }
// ما نُفّذ من محاور اللقاءات الماضية
export const runRate = (M, run) => { let n = 0, ok = 0; for (const m of M) (m.tp || []).forEach((x, i) => { n++; if (run?.m?.[m.id]?.[keyOf(x, i)]?.ok) ok++; }); return { n, ok }; };

// ---------- بطاقة البرنامج للمشرف ----------
export function runCard(sec, m, X, title) {
  const R = X.run?.m?.[m.id] || {}, P = X.photo?.m?.[m.id] || {}, C = X.shoot?.m?.[m.id] || {}, ed = open(sec, m), past = m.d <= today(), end = over(m), T = m.tp || [], ok = T.filter((x, i) => R[keyOf(x, i)]?.ok).length;
  return `<section class="card run" data-run="${sec.id}|${m.id}"><div class="bt"><h2>${title || "برنامج اللقاء"}</h2>${past && T.length ? `<span class="tag ${ok === T.length ? "ok" : end ? "warn" : ""}" data-n>${ok} من ${T.length}</span>` : ""}</div>${T.map((x, i) => {
    const k = keyOf(x, i), r = R[k] || {}, live = m.d === today() && now() >= x.f && now() < x.t;
    return `<div class="rn ${live ? "live" : ""} ${r.ok ? "ok" : ""}">${past ? `<button class="ck" role="checkbox" aria-checked="${!!r.ok}" aria-label="تم: ${esc(x.n)}" data-ck="${k}" ${ed ? "" : "disabled"}>${ICONS.check}</button>` : ""}<div class="gr"><b>${esc(x.n)}</b><small>${span(x.f, x.t)}${live ? "، الآن" : ""}</small>${x.x ? `<small class="rx">${esc(x.x)}</small>` : ""}${C[k] ? `<small class="shc">${ICONS.cam}الإعلام سيصوّر هذا المحور</small>` : k in P ? `<small class="shp">${ICONS.cam}مقترح للتصوير${P[k] ? ": " + esc(P[k]) : ""}</small>` : ""}${end && !r.ok ? `<small class="no">لم يتم${r.why ? ": " + esc(r.why) : ""}${r.mv ? "، نُقل إلى لقاء لاحق" : ""}</small>${ed ? `<span class="rl"><button class="link" data-why="${k}">${r.why ? "تعديل السبب" : "كتابة السبب"}</button>${r.mv ? "" : `<button class="link" data-mvn="${k}">نقله إلى اللقاء القادم</button>`}</span>` : ""}` : ""}</div></div>`;
  }).join("")}</section>`;
}
// secs: {[sid]: {sec, meets, X}}
export function bindRun(root, secs, again) {
  const at = b => { const [sid, mid] = b.closest("[data-run]").dataset.run.split("|"), g = secs[sid], m = g.meets.find(x => x.id === mid); return { sid, mid, g, m, R: ((g.X.run ||= null), g.X.run?.m?.[mid] || {}) }; };
  const save = async (o, key, v) => { await put(o.sid, "run", o.g.X.run, o.mid, key, v, await fx(o.g.sec, "run", o.mid, `${dayN(o.m.d)} ${dm(o.m.d)}`)); const r = (o.g.X.run ||= { m: {} }); ((r.m ||= {})[o.mid] ||= {})[key] = v; };
  root.addEventListener("click", async e => {
    const c = e.target.closest("[data-ck]"), w = e.target.closest("[data-why]"), v = e.target.closest("[data-mvn]");
    if (c && !c.disabled) {
      const o = at(c), k = c.dataset.ck, was = o.R[k] || {}, on = !was.ok; c.disabled = true; c.setAttribute("aria-checked", on);
      try { await save(o, k, { ...was, ok: on, by: S.num }); redraw(c, o); } catch (x) { c.setAttribute("aria-checked", !on); c.disabled = false; oops(x); }
    }
    if (w) { const o = at(w), k = w.dataset.why; form("سبب عدم تنفيذ المحور", [{ k: "why", l: "السبب", v: o.R[k]?.why, max: 120, ph: "مثل: ضاق الوقت" }], async f => { await save(o, k, { ...(o.R[k] || {}), ok: false, why: f.why }); toast("حُفظ السبب"); redraw(w, o); }); }
    if (v) busy(v, async () => {
      const o = at(v), k = v.dataset.mvn, i = o.m.tp.findIndex((x, i) => keyOf(x, i) === k), x = o.m.tp[i], n = o.g.meets.find(z => !z.off && z.d > o.m.d && z.d >= today());
      if (!n) return toast("لا يوجد لقاء قادم في هذا الفصل", true);
      const tp = n.tp || [], f = tp.at(-1)?.t || n.f, t = toHM(Math.min(mins("23:59"), mins(f) + mins(x.t) - mins(x.f)));
      await upd(`sections/${o.sid}/x/meets`, { [`m.${n.id}.tp`]: [...tp, { i: "m" + Date.now().toString(36), n: x.n, x: x.x || "", f, t }] });
      await save(o, k, { ...(o.R[k] || {}), ok: false, mv: n.id }); toast(`أُضيف إلى لقاء ${dayN(n.d)} ${dm(n.d)}`); again();
    });
  });
  const redraw = (el, o) => { const c = el.isConnected ? el.closest("[data-run]") : $(`[data-run="${o.sid}|${o.mid}"]`, root); if (c) c.outerHTML = runCard(o.g.sec, o.m, o.g.X, $("h2", c).textContent); };
  // المحور الجاري يتحرك مع الساعة
  const t = setInterval(() => { if (!root.isConnected) return clearInterval(t); $$("[data-run]", root).forEach(c => { const [sid, mid] = c.dataset.run.split("|"), g = secs[sid], m = g?.meets.find(x => x.id === mid); if (m?.d === today() && !$(".mdl")) c.outerHTML = runCard(g.sec, m, g.X, $("h2", c).textContent); }); }, 60000);
}
// رئيسية المشرف: برنامج اليوم، وما بقي من لقاء أمس
export function homeRun(sec, meets, X, multi) {
  const td = meets.filter(m => m.d === today() && !m.off && m.tp?.length), y = meets.filter(m => m.d === addDays(today(), -1) && !m.off && m.tp?.length && m.tp.some((x, i) => { const r = X.run?.m?.[m.id]?.[keyOf(x, i)]; return !r?.ok && !r?.why && !r?.mv; }));
  return [...td.map(m => runCard(sec, m, X, "برنامج اليوم" + (multi ? "، " + esc(sec.name) : ""))), ...y.map(m => runCard(sec, m, X, "أكمل تشيك لقاء أمس" + (multi ? "، " + esc(sec.name) : "")))].join("");
}

// ---------- جدول التصوير ----------
let W0 = "", SQ = "", SF = {};
const weekA = d => addDays(d, -((new Date(d + "T12:00").getDay() + 1) % 7));
export async function shootData(t, secs0) {
  const secs = secs0 || (await list("sections", where("term", "==", t.id))).sort(byName);
  return Promise.all(secs.map(async s => { const [x, photo, shoot] = await Promise.all([get(`sections/${s.id}/x/meets`), doc(s.id, "photo"), doc(s.id, "shoot")]); return { s, photo, shoot, meets: meetList(x, t.hol) }; }));
}
// ما تغيّر بعد أن اختاره الإعلام: الوقت أو التاريخ أو الحذف أو الإلغاء
const items = (g, m) => {
  const P = g.photo?.m?.[m.id] || {}, C = g.shoot?.m?.[m.id] || {}, L = (m.tp || []).map((x, i) => { const k = keyOf(x, i), c = C[k]; return { k, x, sug: k in P, note: P[k] || "", c, ch: c && (c.f !== x.f || c.t !== x.t || c.d !== m.d) }; });
  const gone = Object.entries(C).filter(([k]) => !L.some(l => l.k === k)).map(([k, c]) => ({ k, x: { n: c.n, f: c.f, t: c.t }, c, gone: 1, ch: 1 }));
  return [...L, ...gone].map(l => (m.off && l.c ? { ...l, ch: 1 } : l));
};
export const shootAlerts = G => G.flatMap(g => g.meets.filter(m => m.d >= today()).flatMap(m => items(g, m).filter(l => l.ch).map(l => ({ g, m, l }))));
const chT = (l, m) => (m.off ? "أُلغي اللقاء" : l.gone ? "حذف المشرف هذا المحور" : l.c.d !== m.d ? `تغيّر الموعد. كان ${dayN(l.c.d)} ${dm(l.c.d)}` : `تغيّر الوقت. كان ${hm(l.c.f)} – ${hm(l.c.t)}`);
page("shoot", "جدول التصوير", async (r, [tid], ctx) => {
  const t = tid ? await get("terms/" + tid) : S.term;
  if (!t) { r.innerHTML = `<div class="card">${empty("لا يوجد فصل جارٍ.")}</div>`; return; }
  const ed = t.st === "open" && isMedia(), G = await shootData(t), first = weekA(t.from), lastW = weekA(t.to), cur = weekA(today() < t.from ? t.from : today() > t.to ? t.to : today());
  // إن انتهت لقاءات هذا الأسبوع يُفتح أسبوع اللقاء القادم
  const nx = G.flatMap(g => g.meets.filter(m => !m.off && m.d >= today()).map(m => m.d)).sort()[0];
  if (!W0 || W0 < first || W0 > lastW) W0 = nx && weekA(nx) > cur ? weekA(nx) : cur;
  ctx.head("جدول التصوير", t.name);
  const FL = [["k", "المحاور", [["sug", "مقترح للتصوير"], ["me", "سأصوّرها"]]], ["s", "الشعبة", G.map(g => [g.s.id, g.s.name])], ["m", "نوع اللقاء", [["in", "وجاهي"], ["on", "إلكتروني"]]]];
  r.innerHTML = `<div class="card bt wkb"><button class="btn soft s" id="pv">السابق</button><b id="wl"></b><button class="btn soft s" id="nx">التالي</button></div><div class="fsr"><input id="q" type="search" placeholder="ابحث في المحاور، مثل: استراحة" aria-label="بحث" value="${esc(SQ)}"><button class="btn soft" id="ft">${ICONS.filter}فلتر</button></div><div class="card fch" id="fc" hidden></div><div id="d" class="gap"></div>`;
  const draw = () => {
    const z = addDays(W0, 6), act = FL.filter(f => SF[f[0]] && f[2].some(o => o[0] === SF[f[0]])), v = k => act.some(f => f[0] === k) && SF[k];
    $("#wl", r).innerHTML = `${W0 === cur && today() >= t.from ? "هذا الأسبوع" : "الأسبوع"} <bdi>${dm(W0)}</bdi> إلى <bdi>${dm(z)}</bdi>`; $("#pv", r).disabled = W0 <= first; $("#nx", r).disabled = W0 >= lastW;
    const L = G.filter(g => !v("s") || g.s.id === v("s")).flatMap(g => g.meets.filter(m => m.d >= W0 && m.d <= z && (!v("m") || m.k === v("m"))).map(m => ({ g, m, all: items(g, m) }))).map(o => ({ ...o, L: o.all.filter(l => (!SQ || `${l.x.n} ${l.x.x || ""}`.includes(SQ)) && (!v("k") || (v("k") === "sug" ? l.sug : l.c))) })).filter(o => o.L.length || (!SQ && !v("k") && !o.m.off)).sort((a, b) => (a.m.d + a.m.f).localeCompare(b.m.d + b.m.f)), days = [...new Set(L.map(o => o.m.d))], c = $("#fc", r);
    c.hidden = !act.length; if (act.length) { c.innerHTML = `<span class="gr">${act.map(f => esc(f[2].find(o => o[0] === SF[f[0]])[1])).join("، ")}</span><button class="link" id="fx">إلغاء الفلتر</button>`; $("#fx", c).onclick = () => { SF = {}; draw(); }; }
    $("#d", r).innerHTML = days.map(d => `<h2 class="h2">${dayN(d)} <bdi>${dm(d)}</bdi>${d >= today() ? ` <small class="mut">${inDays(d)}</small>` : ""}</h2><div class="shg">${L.filter(o => o.m.d === d).map(({ g, m, all, L }) => `<section class="card"><div class="bt"><h2>${esc(g.s.name)}</h2>${m.off ? tag("ملغى", "warn") : tag(KIND[m.k])}</div><p class="mut sm">${span(m.f, m.t)}${g.s.supNames ? "، المشرف " + esc(g.s.supNames) : ""}</p>${whereH(m, g.s)}${L.map(l => `<div class="rn ${m.d === today() && now() >= l.x.f && now() < l.x.t ? "live" : ""}"><div class="gr"><b>${esc(l.x.n)}</b><small>${span(l.x.f, l.x.t)}</small>${l.x.x ? `<small class="rx">${esc(l.x.x)}</small>` : ""}${l.sug ? `<small class="shp">${ICONS.cam}يقترحه المشرف${l.note ? ": " + esc(l.note) : ""}</small>` : ""}${l.ch ? `<small class="no">${chT(l, m)}</small>` : ""}</div>${ed && m.d >= today() ? (l.ch ? `<button class="btn soft s" data-seen="${g.s.id}|${m.id}|${l.k}">${l.gone || m.off ? "إزالة" : "علمت"}</button>` : `<button class="btn s ${l.c ? "" : "soft"}" aria-pressed="${!!l.c}" data-sh="${g.s.id}|${m.id}|${l.k}">${l.c ? ICONS.check : ICONS.cam}سأصوّر</button>`) : l.c ? tag("للتصوير", "ok") : ""}</div>`).join("") || `<p class="mut mt">${all.length ? "" : "لم يكتب المشرف المحاور بعد."}</p>`}</section>`).join("")}</div>`).join("") || `<div class="card">${empty(SQ || act.length ? "لا توجد نتائج في هذا الأسبوع." : "لا توجد لقاءات في هذا الأسبوع.")}</div>`;
  };
  draw();
  $("#pv", r).onclick = () => { W0 = addDays(W0, -7); draw(); }; $("#nx", r).onclick = () => { W0 = addDays(W0, 7); draw(); }; $("#q", r).oninput = e => { SQ = e.target.value.trim(); draw(); };
  $("#ft", r).onclick = () => form("فلتر", FL.map(([k, l, o]) => ({ k, l, t: "sel", opt: false, v: SF[k] || "", o: [["", "الكل"], ...o] })), async f => { SF = Object.fromEntries(Object.entries(f).filter(x => x[1])); draw(); }, { ok: "عرض" });
  $("#d", r).addEventListener("click", async e => {
    const b = e.target.closest("[data-sh],[data-seen]"); if (!b || b.disabled) return;
    const [sid, mid, k] = (b.dataset.sh || b.dataset.seen).split("|"), g = G.find(x => x.s.id === sid), m = g.meets.find(x => x.id === mid), l = items(g, m).find(x => x.k === k), v = (b.dataset.sh ? l.c : l.gone || m.off) ? null : { f: l.x.f, t: l.x.t, d: m.d, n: l.x.n, by: S.num };
    await busy(b, async () => { await put(sid, "shoot", g.shoot, mid, k, v); const x = (g.shoot ||= { m: {} }), M = ((x.m ||= {})[mid] ||= {}); v ? (M[k] = v) : delete M[k]; }); draw();
  });
});
// رئيسية الإعلام: ما اختاره للتصوير قريباً، وما تغيّر منه
export async function shootHome() {
  if (!S.term) return "";
  const G = await shootData(S.term), A = shootAlerts(G), L = G.flatMap(g => g.meets.filter(m => m.d >= today() && !m.off && m.d <= addDays(today(), 7)).flatMap(m => items(g, m).filter(l => l.c && !l.gone).map(l => ({ g, m, l })))).sort((a, b) => (a.m.d + a.l.x.f).localeCompare(b.m.d + b.l.x.f)), td = G.flatMap(g => g.meets.filter(m => m.d === today() && !m.off));
  return `${A.length ? `<a class="al warn" style="text-decoration:none" href="#shoot/${S.term.id}">${ICONS.warn}<span>تغيّر موعد ${cnt(A.length, "محور", "محورين", "محاور", "محوراً")} ${A.length > 1 ? "اخترتها" : "اخترته"} للتصوير</span></a>` : ""}<section class="card"><div class="bt"><h2>التصوير خلال أسبوع</h2>${td.length ? tag(`اليوم ${cnt(td.length, "لقاء", "لقاءان", "لقاءات", "لقاءً")}`, "ok") : ""}</div>${L.slice(0, 8).map(({ g, m, l }) => `<a class="lr" href="#shoot/${S.term.id}"><div class="gr"><b>${esc(l.x.n)}</b><small>${dayN(m.d)} <bdi>${dm(m.d)}</bdi>، ${span(l.x.f, l.x.t)}، ${esc(g.s.name)}</small></div>${ICONS.chev}</a>`).join("") || '<p class="mut mt">لم تختر محاور للتصوير بعد.</p>'}<a class="btn mt" href="#shoot/${S.term.id}">جدول التصوير</a></section>`;
}
