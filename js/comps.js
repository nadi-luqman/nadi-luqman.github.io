// المسابقات كما في نظام العشيرة: أقسام ومعايير، وتعبئة يومية ضمن وقت محدد، وترتيب يُحسب ويُنشر، وانضمام تلقائي أو اختياري
import { audit, batch, db, drop, get, list, newRef, ref, runTransaction, serverTimestamp, where } from "./fb.js";
import { DAY, PERIODS, PLAY_STATUS, answered, annOf, critMax, critPts, critsOn, dayMax, dayPts, dnNow, dnOf, hm, isoOf, lastAnn, lastClosed, openDay, parseA, peopleOf, publish, spanOf, standings, verAt, wdOf, winOf } from "./comp-core.js";
import { ICONS } from "./icons.js";
import { dot, go, page, swap, upOf } from "./nav.js";
import { DAYS, S, isStu, mgr, seeAll } from "./state.js";
import { $, $$, byName, cnt, en, esc, hm as h12, stamp, waLink } from "./util.js";
import { ask, busy, empty, oops, seg, sheet, sw, tag, toast } from "./ui.js";
import { can, mySections, roster } from "./sec.js";

export const CT = { yes: "تم أو لم يتم", num: "عدد", one: "اختيار إجابة واحدة", list: "اختيار أكثر من إجابة", text: "نص يكتبه الطالب", adm: "درجة يضعها المشرف" };
const CEX = { yes: "يختار الطالب تم أو لم يتم، مثل: صلاة الضحى", num: "يكتب الطالب عدداً وتُحسب نقاط كل وحدة، مثل: عدد الصفحات", one: "يختار الطالب إجابة واحدة فقط، مثل: الفجر جماعة أو منفرداً", list: "يختار الطالب كل ما ينطبق وتُجمع نقاطه، مثل: الصلوات الخمس", text: "يكتب الطالب نصاً، مثل: خاطرة من القراءة", adm: "لا يعبّئه الطالب، بل تضع درجته أنت، مثل: نتيجة مسابقة كاهوت" };
const RK0 = { on: true, me: true, pts: true, names: true, day: true, week: true, month: false, all: true, ind: true, g: false, top: 5 };
const cid = () => newRef("comps").id.toLowerCase().slice(0, 12), n2 = v => (+v || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const dm = dn => { const d = isoOf(dn); return `<bdi>${+d.slice(8)}/${+d.slice(5, 7)}</bdi>`; }, dayT = dn => `${DAYS[wdOf(dn)]} ${dm(dn)}`, dayP = dn => dayT(dn).replace(/<\/?bdi>/g, ""), T = m => `<bdi>${h12(hm(m))}</bdi> ${m % 1440 < 720 ? "ص" : "م"}`;
const _z = n => (n ? null : "0 نقطة"), lenOf = c => c.td - c.fd + 1, daysT = n => cnt(n, "يوم", "يومان", "أيام", "يوماً"), ptsT = n => _z(n) || (Number.isInteger(n) ? cnt(n, "نقطة", "نقطتان", "نقاط", "نقطة").replace("واحد", "واحدة") : `${n2(n)} نقطة`);
const ORD = ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر"], place = p => ORD[p] || `المركز ${p}`;
const phase = c => (c.st === "draft" ? "draft" : c.done ? "done" : dnNow() < c.fd ? "soon" : lastClosed(c) >= c.td ? "over" : "live");
const PH = { draft: ["مسودة", ""], soon: ["لم تبدأ", ""], live: ["جارية", "ok"], over: ["بانتظار الإعلان", "warn"], done: ["منتهية", ""] };
const phT = c => ({ draft: "لا يراها الطلاب حتى تنشرها", soon: `تبدأ ${dm(c.fd)}، ومدتها ${daysT(lenOf(c))}`, live: `اليوم ${Math.min(Math.max(dnNow(), c.fd), c.td) - c.fd + 1} من ${lenOf(c)}`, over: "انتهت التعبئة", done: "أُعلنت النتائج" })[phase(c)];
const whenT = k => (k.once ? `${dayT(k.once)} فقط` : k.w?.length && k.w.length < 7 ? k.w.slice().sort().map(d => DAYS[d]).join("، ") : "كل يوم");
const critD = k => (k.k === "num" ? `${n2(k.p)} لكل ${esc(k.u || "وحدة")}، حتى ${n2(k.mx)}` : k.k === "text" ? (k.m === "rate" ? "يقيّمها المشرف" : "نقاط ثابتة لمن كتب") : k.k === "one" || k.k === "list" ? k.o.map(o => `${esc(o.t)} ${n2(o.p)}`).join("، ") : k.k === "adm" ? "يضعها المشرف" : "");
const upto = k => (["yes"].includes(k.k) || (k.k === "text" && k.m !== "rate") ? "" : "حتى ") + n2(critMax(k));

// ---------- القراءة والحفظ ----------
// مسابقة كل النادي في comps، ومسابقة الشعبة داخل شعبتها
const col = b => (b === "all" ? "comps" : `sections/${b}/comps`), P = (c, ...x) => [col(c.b), c.id, ...x].join("/");
const byDate = l => l.sort((a, b) => b.fd - a.fd || String(a.name).localeCompare(b.name));
export const compsOn = t => t?.comps !== false;
const runs = async c => mgr() || (c.b !== "all" && !isStu() && can(await get("sections/" + c.b)));
const load = async (b, id) => { const c = await get(`${col(b)}/${id}`).catch(() => null); return c && { ...c, b }; };
export async function studentComps() {
  if (!S.term || !compsOn(S.term) || !S.me.sec) return [];
  const L = (await Promise.all(["all", S.me.sec].map(b => list(col(b), where("vis", "==", true)).then(l => l.filter(c => c.term === S.term.id).map(c => ({ ...c, b })))))).flat();
  return byDate((await Promise.all(L.map(async c => { const [f, j] = await Promise.all([get(P(c, "flags", S.num)), c.join === "opt" ? get(P(c, "joins", S.num)) : null]); if (f?.k === "out" || !PLAY_STATUS.includes(S.me.status)) return null; return { ...c, me: c.join !== "opt" || j ? "in" : c.done || lastClosed(c) >= c.td ? "late" : "opt" }; }))).filter(Boolean));
}
export const staffComps = async (secs, all, term = S.term) => byDate((await Promise.all([...(all ? ["all"] : []), ...secs.map(s => s.id)].map(b => (b === "all" && !seeAll() ? list(col(b), where("vis", "==", true)) : list(col(b))).then(l => l.map(c => ({ ...c, b, sn: secs.find(s => s.id === b)?.name || "كل النادي" })))))).flat().filter(c => !term || c.term === term.id));
const fillOf = async (c, dn, n = S.num) => { const k = `${dn}_${n}`, [f, r] = await Promise.all([get(P(c, "fills", k)), get(P(c, "rates", k))]); return { a: f ? parseA(f.a) : null, r: r ? parseA(r.r) : {}, by: f?.by }; };
// الحفظ في عملية واحدة: يفشل فوراً بلا إنترنت، فلا يُحفظ متأخراً بعد الإغلاق
async function saveFill(c, dn, a) {
  if (navigator.onLine === false) throw new Error("offline");
  const k = P(c, "fills", `${dn}_${S.num}`);
  await runTransaction(db, async t => { t.set(ref(k), { num: S.num, dn, a: JSON.stringify(a), at: serverTimestamp() }); });
  drop(k); // تنسى الذاكرة القصيرة ما قبل الحفظ، وإلا بقي أول حفظ في اليوم «لم تبدأ بعد» في الرئيسية
}
const logOp = (c, t, note = "", num = "") => ["set", P(c, "log", cid()), { t, note: String(note).replace(/<[^>]*>/g, "").slice(0, 300), num, by: S.num, byName: S.me.name, at: serverTimestamp() }];
async function save(c, patch, t, note) {
  Object.assign(c, patch);
  if ("st" in patch || "show" in patch) patch.vis = c.vis = c.st === "live" && c.show !== false;
  await batch([["upd", P(c), patch], ...(t ? [logOp(c, t, note)] : [])]);
}
async function peopleIn(c) {
  const secs = c.b === "all" ? (await list("sections", where("term", "==", c.term))).sort(byName) : [await get("sections/" + c.b)];
  const M = (await Promise.all(secs.map(s => roster(s.id).then(l => l.map(m => ({ num: m.num, name: m.name, phone: m.phone, g: s.name })))))).flat().sort(byName);
  const [st, fl, jo] = await Promise.all([Promise.all(M.map(m => get("numbers/" + m.num))), list(P(c, "flags")), list(P(c, "joins"))]);
  M.forEach((m, i) => (m.active = !!st[i]?.on));
  const flags = Object.fromEntries(fl.map(f => [f.id, f])), joins = new Set(jo.map(j => j.id));
  return { M, flags, joins, people: peopleOf(c, M, flags, joins) };
}
const dayDocs = (c, k, dn) => (dn == null ? list(P(c, k)) : list(P(c, k), where("dn", "==", dn)));
async function dayAll(c, dn) { const [f, r] = await Promise.all([dayDocs(c, "fills", dn), dayDocs(c, "rates", dn)]); return { fills: Object.fromEntries(f.map(x => [x.num, { ...x, a: parseA(x.a) }])), rates: Object.fromEntries(r.map(x => [x.num, parseA(x.r)])) }; }
const allPts = async c => Object.fromEntries((await list(P(c, "pts"))).map(x => [x.dn, x.p || {}]));
// يحسب نقاط الأيام المغلقة وينشر آخر ترتيب. recalc: أيام يُعاد حسابها، أو "all"
export async function topOf(c, n = 3) { const [{ people }, pts] = await Promise.all([peopleIn(c), allPts(c)]); return standings(people, pts, c.fd, Math.min(c.td, lastClosed(c))).ind.filter(x => x.v > 0 && x.p <= n); }
const RUN = {};
export const sync = (c, o = {}) => (RUN[c.id] = (RUN[c.id] || Promise.resolve()).catch(() => {}).then(() => doSync(c, o)));
async function doSync(c, { recalc = [], force = false } = {}) {
  if (c.st !== "live") return false;
  const lc = lastClosed(c), st = await get(P(c, "priv", "state"));
  if (lc < c.fd || (!force && !recalc.length && (st?.dn ?? -1) >= lc)) return false;
  const [{ people }, pts] = await Promise.all([peopleIn(c), allPts(c)]), ops = [];
  for (let d = c.fd; d <= lc; d++) {
    if (!(recalc === "all" || recalc.includes(d) || !pts[d])) continue;
    const { fills, rates } = await dayAll(c, d); pts[d] = {};
    for (const n of new Set([...Object.keys(fills), ...Object.keys(rates)])) pts[d][n] = dayPts(c, d, fills[n]?.a, rates[n]);
    ops.push(["set", P(c, "pts", String(d)), { dn: d, p: pts[d], at: serverTimestamp() }]);
  }
  const jobs = [lc, lc - 1].filter(d => d >= c.fd).map(d => publish(c, d, people, pts)), live = new Set();
  if (c.done) jobs.push(publish({ ...c, rk: { ...c.rk, on: true } }, c.td, people, pts, true));
  jobs.forEach(j => { if (j.rank) { live.add("rank/" + j.id); ops.push(["set", P(c, "rank", j.id), j.rank]); } for (const n in j.mine) { live.add(`mine/${j.id}_${n}`); ops.push(["set", P(c, "mine", `${j.id}_${n}`), j.mine[n]]); } });
  for (const k of ["rank", "mine"]) (await list(P(c, k))).forEach(d => live.has(`${k}/${d.id}`) || ops.push(["del", P(c, k, d.id)]));
  ops.push(["set", P(c, "priv", "state"), { dn: lc, at: serverTimestamp() }]);
  if (c.cnt !== people.length) ops.push(["upd", P(c), { cnt: (c.cnt = people.length) }]);
  await batch(ops);
  return true;
}
// يُحسب الترتيب بهدوء كلما دخل المشرف أو المدير
export async function syncAll() { if (!S.term || !compsOn(S.term) || isStu()) return; const secs = mgr() ? await list("sections", where("term", "==", S.term.id)) : (await mySections()).filter(can); for (const c of await staffComps(secs, mgr())) if (c.st === "live" && !c.done) await sync(c).catch(() => {}); }
const nextDay = c => Math.max(c.fd, lastClosed(c) + 1), started = c => c.st === "live" && dnNow() >= c.fd;
function withCrit(c, id, def, all) {
  const vers = structuredClone(c.vers || []).sort((a, b) => a.from - b.from), n = nextDay(c);
  if (!vers.length) vers.push({ from: c.fd, crit: [] });
  if (!all && !vers.some(v => v.from === n)) { vers.push({ from: n, crit: structuredClone(verAt({ ...c, vers }, n).crit) }); vers.sort((a, b) => a.from - b.from); }
  vers.filter(v => all || v.from >= n).forEach(v => { const i = v.crit.findIndex(k => k.i === id); if (!def) i >= 0 && v.crit.splice(i, 1); else if (i >= 0) v.crit[i] = def; else v.crit.push(def); });
  return vers;
}
const scope = c => (!started(c) ? Promise.resolve("all") : new Promise(res => { let a = null; const s = sheet("على أي أيام يُحسب التغيير؟", '<p>«كل الأيام» يعيد حساب المسابقة من أولها، وقد يغيّر الترتيب.</p><button class="btn mt" data-a="now">من اليوم وبعده</button><button class="btn soft mt" data-a="all">كل الأيام</button>', (w, close) => $$("[data-a]", w).forEach(b => (b.onclick = () => { a = b.dataset.a; close(); }))); new MutationObserver((_, o) => { if (!s.w.isConnected) { o.disconnect(); res(a); } }).observe(document.body, { childList: true }); }));

// ---------- القوائم ----------
const act = (c, sub, k, btn, h) => `<div class="cr ${k}"><a href="#comp/${c.b}/${c.id}"><span class="ic">${ICONS[k === "ok" ? "check" : "trophy"]}</span><div class="gr"><b>${esc(c.name)}</b><small>${sub}</small></div></a>${btn ? `<a class="btn s ${k ? "soft" : ""}" href="#comp/${c.b}/${c.id}${h}">${btn}</a>` : ""}</div>`;
async function rowOf(c) {
  if (c.done) return Date.now() - (c.doneAt || 0) < 3 * DAY ? act(c, "أُعلنت النتائج النهائية", "", "عرض", "/rank") : "";
  if (c.me === "late") return "";
  if (c.me === "opt") return act(c, "مسابقة اختيارية", "", "انضم", "");
  const od = openDay(c), dn = od ?? Math.min(dnNow(), c.td);
  if (dn < c.fd || (od == null && dnNow() > c.td)) return "";
  const L = critsOn(c, dn).filter(k => k.k !== "adm");
  if (!L.length) return act(c, "لا شيء مطلوب اليوم", "off");
  if (od == null && Date.now() < winOf(c, dn).a) return act(c, `تبدأ التعبئة ${T(c.o)}`, "off");
  const f = await fillOf(c, dn), n = L.filter(k => answered(k, f.a?.[k.i])).length;
  if (od == null) return act(c, "أُغلقت تعبئة اليوم", "off", f.a ? "عرض" : "", "/fill");
  return n >= L.length ? act(c, `اكتملت تعبئة اليوم${c.rk?.pts ? "، " + ptsT(dayPts(c, dn, f.a, f.r)) : ""}`, "ok", "تعديل", "/fill") : act(c, `${n ? `أكملت ${n} من ${L.length}` : "لم تبدأ بعد"}، تُغلق ${T(c.cl)}`, "", n ? "أكمل" : "عبّئ", "/fill");
}
// النقطة الحمراء: تعبئة مفتوحة الآن ولم تكتمل
export async function compsDot() {
  const L = await studentComps().catch(() => []), w = await Promise.all(L.map(async c => { const d = c.me === "in" && !c.done ? openDay(c) : null; if (d == null) return false; const K = critsOn(c, d).filter(k => k.k !== "adm"), f = await fillOf(c, d); return K.some(k => !answered(k, f.a?.[k.i])); }));
  S.dots.comps = w.some(Boolean); dot();
}
// رئيسية الطاقم: ما يجري الآن في مسابقاتهم، ومتى يُعلن الترتيب
export async function staffHomeComps(secs, all) {
  if (!S.term || !compsOn(S.term)) return "";
  const L = (await staffComps(secs, all)).filter(c => c.st === "live" && !c.done && phase(c) !== "soon" && (c.b !== "all" || mgr()));
  return L.length ? `<section class="card"><h2>المسابقات</h2>${L.map(c => { const lc = lastClosed(c), over = phase(c) === "over", t = over ? "انتهت التعبئة. راجع التقييم ثم أعلن النتائج" : lc >= c.fd && lc > lastAnn(c) ? `يُعلن ترتيب ${dayT(lc)} الساعة ${T(c.an)}` : openDay(c) != null ? `التعبئة مفتوحة حتى ${T(c.cl)}` : `تُفتح التعبئة ${T(c.o)}`; return `<a class="lr" href="#comp/${c.b}/${c.id}${over ? "" : "/day"}"><span class="ic">${ICONS.trophy}</span><div class="gr"><b>${esc(c.name)}</b><small>${c.b === "all" || secs.length > 1 ? esc(c.sn) + "، " : ""}${t}</small></div>${over ? tag("بانتظارك", "warn") : ""}${ICONS.chev}</a>`; }).join("")}</section>` : "";
}
// بطاقة في رئيسية الطالب: سطر لكل مسابقة
export async function homeComps() { const h = (await Promise.all((await studentComps()).filter(c => c.home !== false).map(c => rowOf(c).catch(() => "")))).filter(Boolean); return h.length ? `<section class="card"><h2>المسابقات</h2>${h.join("")}</section>` : ""; }
const cardOf = (c, extra = "") => `<a class="lr" href="#comp/${c.b}/${c.id}"><span class="ic">${ICONS.trophy}</span><div class="gr"><b>${esc(c.name)}</b><small>${c.sn ? esc(c.sn) + "، " : ""}${phT(c)}</small></div>${extra || tag(...PH[phase(c)])}${ICONS.chev}</a>`;
export async function compsTab(b, ctx, term = S.term, only) {
  if (!term) { b.innerHTML = `<div class="card">${empty("لا يوجد فصل جارٍ.")}</div>`; return; }
  if (!compsOn(term)) { b.innerHTML = `<div class="card">${empty("المسابقات غير مفعّلة في هذا الفصل.", mgr() ? `<a class="btn soft mt" href="#term/${term.id}">إعدادات الفصل</a>` : "")}</div>`; return; }
  if (isStu()) {
    const L = await studentComps(), now = L.filter(c => phase(c) !== "done"), old = L.filter(c => phase(c) === "done"), g = (t, l) => (l.length ? `<section class="card"><h2>${t}</h2>${l.map(c => cardOf(c, c.me === "in" ? "" : c.me === "opt" ? tag("انضم", "warn") : tag("لم تشارك"))).join("")}</section>` : "");
    b.innerHTML = g("الحالية", now) + g("السابقة", old) || `<div class="card">${empty("لا توجد مسابقات الآن.")}</div>`;
    return;
  }
  const secs = (mgr() || seeAll() ? await list("sections", where("term", "==", term.id)) : await mySections()).sort(byName), L = (await staffComps(secs, true, term)).filter(c => !only || c.b === only || (c.b === "all" && !mgr())), to = [...(mgr() ? [["all", "كل النادي"]] : []), ...secs.filter(can).map(s => [s.id, s.name])].filter(x => !only || x[0] === only);
  const g = (t, l) => (l.length ? `<section class="card"><h2>${t}</h2>${l.map(c => cardOf(c)).join("")}</section>` : "");
  b.innerHTML = `${to.length && term.st !== "closed" ? '<button class="btn" id="n">مسابقة جديدة</button>' : ""}${g("الحالية", L.filter(c => c.st === "live" && !c.done))}${g("المسودات", L.filter(c => c.st === "draft"))}${g("السابقة", L.filter(c => c.done))}${L.length ? "" : `<div class="card">${empty("لا توجد مسابقات بعد.")}</div>`}`;
  if ($("#n", b)) $("#n", b).onclick = () => { NEW = { to, L, term }; go("comp/new"); };
}
let NEW = null;

// ---------- صفحات المسابقة ----------
page("comp", "المسابقة", async (r, [b, id, v = "", x, y], ctx) => {
  if (b === "new") return NEW ? infoPage(r, null, ctx) : go(upOf());
  const c = await load(b, id);
  if (!c) { r.innerHTML = `<div class="card">${empty("هذه المسابقة غير متاحة الآن.")}</div>`; return; }
  if (isStu()) {
    const m = (await studentComps()).find(z => z.id === id);
    if (!m) { r.innerHTML = `<div class="card">${empty("هذه المسابقة غير متاحة الآن.")}</div>`; return; }
    return v === "fill" ? fillPage(r, m, ctx) : v === "rank" ? rankView(r, m, ctx) : aboutPage(r, m, ctx);
  }
  c.sn = b === "all" ? "كل النادي" : (await get("sections/" + b))?.name; c.ed = await runs(c);
  if (!c.ed && !seeAll()) return aboutPage(r, { ...c, me: "view" }, ctx);
  const F = { info: infoPage, crit: critPage, ce: critEdit, show: showPage, people: peoplePage, day: dayPage, one: onePage, table: tablePage, log: logPage };
  if (!c.ed && ["info", "crit", "ce", "show"].includes(v)) return managePage(r, c, ctx);
  return (F[v] || managePage)(r, c, ctx, x, y);
});
const kv = (a, b2, s = "") => `<li><div class="gr"><span class="mut">${a}</span>${s ? `<small>${s}</small>` : ""}</div><b class="b">${b2}</b></li>`;
const secsHTML = (c, dn, draw) => { const L = verAt(c, dn).crit; return (c.secs || []).map(s => [s, L.filter(k => k.s === s.i)]).filter(z => z[1].length).map(([s, l]) => draw(s, l)).join(""); };
async function aboutPage(r, c, ctx) {
  const dn = Math.min(Math.max(openDay(c) ?? dnNow(), c.fd), c.td), pts = c.showPts !== false, canRank = c.me !== "view" && (c.done || ((c.rk?.on || c.rk?.pts) && lastAnn(c) >= c.fd)), row = c.me === "in" ? await rowOf(c) : "";
  ctx.head("المسابقة", c.b === "all" ? "كل النادي" : "");
  r.innerHTML = `<section class="card"><div class="bt"><h2>${esc(c.name)}</h2>${tag(...PH[phase(c)])}</div><p class="mut sm">${phT(c)}</p>${c.about ? `<p class="mt" style="white-space:pre-line">${esc(c.about)}</p>` : ""}${c.me === "opt" ? '<button class="btn mt" id="jn">انضم إلى المسابقة</button><p class="mut sm mt">بعد الانضمام لا يمكنك الانسحاب.</p>' : c.me === "late" ? '<p class="mut mt">لم تشارك في هذه المسابقة.</p>' : ""}</section>
  ${row && phase(c) !== "done" ? `<section class="card">${row}</section>` : ""}${canRank ? `<a class="btn ${row ? "soft" : ""}" href="#comp/${c.b}/${c.id}/rank">${ICONS.trophy}${c.done ? "النتائج النهائية" : c.rk?.on ? "الترتيب" : "نقاطي"}</a>` : ""}
  <section class="card"><ul class="ls">${kv("المدة", `${dm(c.fd)} إلى ${dm(c.td)}`, daysT(lenOf(c)))}${kv("وقت التعبئة", `${T(c.o)} إلى ${T(c.cl)}`, c.cl <= c.o ? "تُغلق في اليوم التالي" : "كل يوم")}${c.rk?.on ? kv("إعلان الترتيب", T(c.an), "كل يوم، عن اليوم السابق") : ""}${c.cnt ? kv("المشاركون", c.cnt) : ""}</ul></section>
  <section class="card"><div class="bt"><h2>كيف تُحسب النقاط؟</h2>${pts ? tag(`حتى ${n2(dayMax(c, dn))} في اليوم`, "ok") : ""}</div>${secsHTML(c, dn, (s, l) => `<h3 class="sh">${esc(s.t)}</h3><ul class="ls">${l.map(k => `<li><div class="gr"><b class="b">${esc(k.t)}</b><small>${[whenT(k), pts && critD(k)].filter(Boolean).join("، ")}</small></div>${pts ? `<b>${upto(k)}</b>` : ""}</li>`).join("")}</ul>`)}</section>
  <section class="card"><h2>شروط المسابقة</h2><ul class="dots"><li>التعبئة لليوم نفسه فقط، ولا تعبئة بعد الإغلاق.</li><li>يمكنك التعديل حتى وقت الإغلاق.</li><li>اليوم الذي لا تعبّئه نقاطه صفر.</li>${(c.terms || "").split("\n").map(t => t.trim()).filter(Boolean).map(t => `<li>${esc(t)}</li>`).join("")}</ul></section>`;
  if ($("#jn", r)) $("#jn", r).onclick = async e => { const b = e.currentTarget; if (await ask("بعد الانضمام لا يمكنك الانسحاب من المسابقة. هل تنضم؟", "انضم", false)) busy(b, async () => { await batch([["set", P(c, "joins", S.num), { at: serverTimestamp() }]]); toast("انضممت إلى المسابقة"); ctx.again(); }); };
}

// نموذج التعبئة: للطالب، وللمشرف عند التصحيح والتقييم
const inputOf = (k, v, ro) => {
  const d = ro ? "disabled" : "", opt = (x, t, on, s = "") => `<button type="button" data-v="${esc(x)}" aria-pressed="${on}" ${d}>${esc(t)}${s}</button>`;
  if (k.k === "adm") return "";
  if (k.k === "yes") return `<div class="op">${opt(1, "تم", answered(k, v) && +v === 1)}${opt(0, "لم يتم", answered(k, v) && +v === 0)}</div>`;
  if (k.k === "one" || k.k === "list") return `<div class="op">${k.o.map(o => opt(o.i, o.t, k.k === "one" ? v === o.i : (v || []).includes(o.i), ` <small>${n2(o.p)}</small>`)).join("")}</div>`;
  if (k.k === "num") return `<div class="nst"><button type="button" data-s="1" aria-label="زيادة" ${d}>${ICONS.plus}</button><input inputmode="decimal" dir="ltr" value="${answered(k, v) ? esc(v) : ""}" placeholder="0" aria-label="${esc(k.t)}" ${d}><button type="button" data-s="-1" aria-label="إنقاص" ${d}><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>${k.u ? `<span class="mut">${esc(k.u)}</span>` : ""}</div>`;
  return `<textarea rows="3" maxlength="500" placeholder="اكتب هنا" aria-label="${esc(k.t)}" ${d}>${esc(v || "")}</textarea>`;
};
const byAdm = k => k.k === "adm" || (k.k === "text" && k.m === "rate");
const pill = (k, v, r) => (byAdm(k) && r === undefined && (k.k === "adm" || answered(k, v)) ? ["بانتظار التقييم", "warn"] : answered(k, v) || k.k === "adm" ? ["\u200e+" + n2(critPts(k, v, r)), critPts(k, v, r) ? "ok" : ""] : [n2(critMax(k)), ""]);
function fillForm(box, c, dn, st, { ro, rate, on }) {
  const L = critsOn(c, dn), pts = c.showPts !== false || rate;
  box.innerHTML = secsHTML(c, dn, (s, l0) => { const l = l0.filter(k => L.includes(k)); return l.length ? `<section class="card"><div class="bt"><h2>${esc(s.t)}</h2>${pts ? `<span class="mut sm" data-sec="${s.i}"></span>` : ""}</div>${l.map(k => `<div class="crw" data-k="${k.i}"><div class="bt"><div><b class="b">${esc(k.t)}</b>${critD(k) && !["one", "list"].includes(k.k) ? `<div class="mut sm">${critD(k)}</div>` : ""}</div>${pts ? '<span class="tag"></span>' : ""}</div>${inputOf(k, st.a[k.i], ro)}${rate && byAdm(k) && (k.k === "adm" || answered(k, st.a[k.i])) ? `<label class="rt"><span>الدرجة من ${n2(k.p)}</span><input inputmode="decimal" dir="ltr" data-rate value="${st.r[k.i] ?? ""}" placeholder="—"></label>` : ""}</div>`).join("")}</section>` : ""; });
  const paint = ch => {
    L.forEach(k => { const e = $(`[data-k="${k.i}"] .bt>.tag`, box); if (e) { const [t, x] = pill(k, st.a[k.i], st.r[k.i]); e.className = "tag " + x; e.textContent = t; } });
    (c.secs || []).forEach(s => { const e = $(`[data-sec="${s.i}"]`, box), l = L.filter(k => k.s === s.i); if (e) e.textContent = `${n2(l.reduce((a, k) => a + critPts(k, st.a[k.i], st.r[k.i]), 0))} من ${n2(l.reduce((a, k) => a + critMax(k), 0))}`; });
    on?.(dayPts(c, dn, st.a, st.r), ch);
  };
  L.forEach(k => {
    const w = $(`[data-k="${k.i}"]`, box), set = v => { v === undefined ? delete st.a[k.i] : (st.a[k.i] = v); paint(true); }; if (!w) return;
    $$("[data-v]", w).forEach(b => (b.onclick = () => {
      const x = b.dataset.v, l = new Set(st.a[k.i] || []);
      if (k.k === "yes") set(st.a[k.i] === +x ? undefined : +x); else if (k.k === "one") set(st.a[k.i] === x ? undefined : x); else { l.has(x) ? l.delete(x) : l.add(x); set(l.size ? [...l] : undefined); }
      $$("[data-v]", w).forEach(z => z.setAttribute("aria-pressed", k.k === "yes" ? st.a[k.i] === +z.dataset.v : k.k === "one" ? st.a[k.i] === z.dataset.v : (st.a[k.i] || []).includes(z.dataset.v)));
    }));
    const i = $(".nst input", w), put = v => { const n = v === "" ? undefined : Math.min(k.mx, Math.max(0, Math.round((parseFloat(v) || 0) * 100) / 100)); i.value = n ?? ""; set(n); };
    if (i) { i.onchange = () => put(en(i.value).replace(/[^\d.]/g, "")); i.oninput = () => paint(true); $$("[data-s]", w).forEach(b => (b.onclick = () => put(String((+en(i.value) || 0) + +b.dataset.s)))); }
    const t = $("textarea", w); if (t) t.oninput = () => set(t.value.trim() ? t.value : undefined);
    const q = $("[data-rate]", w); if (q) q.oninput = () => { const v2 = en(q.value).replace(/[^\d.]/g, ""); if (v2 === "") delete st.r[k.i]; else { st.r[k.i] = Math.min(k.p, +v2 || 0); if (+v2 > k.p) q.value = k.p; } paint(true); };
  });
  paint(false);
}
let CLK, DIRTY = null;
addEventListener("beforeunload", e => DIRTY?.() && e.preventDefault());
async function fillPage(r, c, ctx) {
  clearInterval(CLK);
  if (c.me !== "in" || c.done) { r.innerHTML = `<div class="card">${empty("التعبئة غير متاحة.")}</div>`; return; }
  const od = openDay(c), dn = od ?? Math.min(dnNow(), lastClosed(c));
  ctx.head("تعبئة اليوم", c.name);
  if (dn < c.fd) { r.innerHTML = `<div class="card">${empty("لم يبدأ وقت التعبئة بعد.")}</div>`; return; }
  const f = await fillOf(c, dn), ro = od == null, st = { a: { ...f.a }, r: f.r }, pts = c.showPts !== false;
  if (ro && !f.a) { r.innerHTML = `<div class="card">${empty("أُغلقت التعبئة لهذا اليوم.")}</div>`; return; }
  r.innerHTML = `<section class="hero"><div class="hs" style="margin-top:0"><div><b id="p"></b><span>${dayT(dn)}${pts ? `، من ${n2(dayMax(c, dn))}` : ""}</span></div><div><b id="t">${ro ? "مغلقة" : ""}</b><span>${ro ? "التعبئة" : "يُغلق بعد"}</span></div></div></section><div class="gap" id="f" style="gap:14px"></div>${ro ? "" : '<button class="btn svb" id="s">حفظ</button>'}`;
  const s = $("#s", r); let dirty = false;
  const lab = () => { if (s) { s.disabled = !dirty; s.textContent = !dirty && f.a ? "محفوظ" : "حفظ"; } };
  fillForm($("#f", r), c, dn, st, { ro, on: (p, ch) => { $("#p", r).textContent = pts ? ptsT(p) : c.name; if (ch) dirty = true; lab(); } });
  if (ro) return;
  const here = location.hash; DIRTY = () => dirty && location.hash === here; ctx.guard(() => dirty);
  s.onclick = () => busy(s, async () => { document.activeElement?.blur(); await saveFill(c, dn, st.a); f.a = { ...st.a }; dirty = false; compsDot(); toast("حُفظت تعبئة اليوم. يمكنك التعديل حتى وقت الإغلاق"); }).then(lab);
  const end = winOf(c, dn).b, p2 = n => String(n).padStart(2, "0"), tick = () => { const l = Math.floor((end - Date.now()) / 1000), e = $("#t", r); if (location.hash !== here) return clearInterval(CLK); if (l <= 0) { clearInterval(CLK); toast("أُغلقت التعبئة لهذا اليوم"); dirty = false; return ctx.again(); } const h = Math.floor(l / 3600); if (e) e.innerHTML = `<bdi>${h ? `${h}:${p2(Math.floor((l % 3600) / 60))}` : `${Math.floor(l / 60)}:${p2(l % 60)}`}</bdi>`; };
  tick(); CLK = setInterval(tick, 1000);
}
const PT = { day: "يومي", week: "أسبوعي", month: "شهري", all: "الكل" };
const spT = (c, p, dn) => { const a = spanOf(c, p, dn); return p === "day" || a === dn ? dayT(dn) : `من ${dm(a)} إلى ${dm(dn)}`; };
const rkRow = (x, me, sub) => `<li class="${me ? "me" : ""}"><span class="rk r${x.p}">${x.p}</span><div class="gr"><b class="b">${x.n ? esc(x.n) : place(x.p)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div><b><bdi>${n2(x.v)}</bdi></b></li>`;
async function rankView(r, c, ctx) {
  ctx.head(c.done ? "النتائج النهائية" : "ترتيب المسابقة", c.name);
  const la = lastAnn(c); let d = null;
  for (const x of c.done ? ["final"] : [la, la - 1]) { if (x !== "final" && x < c.fd) break; const [k, m] = await Promise.all([c.rk?.on || x === "final" ? get(P(c, "rank", String(x))).catch(() => null) : null, get(P(c, "mine", `${x}_${S.num}`)).catch(() => null)]); if (k || m) { d = { k, m, dn: k?.dn ?? m.dn }; break; } }
  if (!d) { r.innerHTML = `<div class="card">${empty("لم يُعلن الترتيب بعد.")}</div>`; return; }
  const per = PERIODS.filter(p => (d.k || d.m).per[p] && (d.k ? d.k.per[p] : true)); let p = per[0], g;
  const draw = () => {
    const R = d.k?.per[p] || {}, M = d.m?.per[p] || {}, gs = ["ind", "g"].filter(z => R[z]); if (!gs.includes(g)) g = gs[0]; const L = R[g] || [];
    r.innerHTML = `${per.length > 1 ? seg(per.map(z => [z, PT[z]]), p, "data-p") : ""}${M.v !== undefined || M.p ? `<section class="hero"><div class="hs" style="margin-top:0">${M.p ? `<div><b>${place(M.p)}</b><span>ترتيبك من ${M.n}</span></div>` : ""}${M.v !== undefined ? `<div><b><bdi>${n2(M.v)}</bdi></b><span>نقاطك</span></div>` : ""}</div></section>` : ""}${gs.length > 1 ? seg([["ind", "الطلاب"], ["g", "الشعب"]], g, "data-g") : ""}${g ? `<section class="card"><div class="bt"><h2>${g === "g" ? "ترتيب الشعب" : c.rk?.top && L.length >= c.rk.top ? `أول ${c.rk.top}` : "الترتيب"}</h2><span class="mut sm">${spT(c, p, d.dn)}</span></div>${L.length ? `<ul class="ls">${L.map(z => rkRow(z, g === "ind" && M.p === z.p && M.v === z.v && L.filter(q => q.p === z.p).length === 1, g === "g" ? "معدل الطالب" : z.r)).join("")}</ul>` : '<p class="mut mt">لا توجد نقاط بعد.</p>'}</section>` : ""}<p class="mut sm">${c.done ? "النتائج النهائية" : `آخر إعلان: ${dayT(Math.floor((annOf(c, d.dn) + 108e5) / DAY))} ${T(c.an)}`}</p>`;
    $$("[data-p]", r).forEach(b => (b.onclick = () => { p = b.dataset.p; draw(); })); $$("[data-g]", r).forEach(b => (b.onclick = () => { g = b.dataset.g; draw(); }));
  };
  draw();
}

// ---------- الإدارة ----------
const nav = (c, h, ic, t, d, x = "") => `<a class="lr" href="#comp/${c.b}/${c.id}/${h}"><span class="ic">${ICONS[ic]}</span><div class="gr"><b>${t}</b><small>${d}</small></div>${x}${ICONS.chev}</a>`;
const toggles = (r, f) => $$("[data-tg]", r).forEach(b => (b.onclick = async () => { const on = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", on); b.disabled = true; try { if ((await f(b.dataset.tg, on)) === false) b.setAttribute("aria-checked", !on); } catch (e) { b.setAttribute("aria-checked", !on); oops(e); } b.disabled = false; }));
const critN = n => cnt(n, "معيار", "معياران", "معايير", "معياراً");
async function managePage(r, c, ctx) {
  const n = nextDay(c), K = verAt(c, n).crit, p = phase(c), on = c.st === "live" && p !== "soon";
  ctx.head(c.name, c.sn); if (on && c.ed) sync(c).catch(() => {});
  r.innerHTML = `<section class="card"><div class="bt"><h2>${esc(c.name)}</h2>${tag(...PH[p])}</div><p class="mut sm">${phT(c)}</p>${c.ed && c.st === "draft" ? '<button class="btn mt" id="pub">نشر المسابقة</button>' : ""}${c.ed && p === "over" ? '<button class="btn mt" id="ann">إعلان النتائج</button>' : ""}</section>
  ${on ? `<section class="card">${nav(c, "day", "tasks", "متابعة التعبئة", "من عبّأ ومن لم يعبّئ، والتقييم والتصحيح")}${nav(c, "table", "trophy", "النقاط والترتيب", "الترتيب الكامل، للإدارة فقط")}</section>` : ""}
  ${c.ed ? `<section class="card">${nav(c, "info", "cal", "المعلومات والمواعيد", `${dm(c.fd)} إلى ${dm(c.td)}، من ${T(c.o)} إلى ${T(c.cl)}`)}${nav(c, "crit", "report", "الأقسام والمعايير", K.length ? `${critN(K.length)}، حتى ${n2(dayMax(c, n))} في اليوم` : "لا توجد معايير بعد")}${nav(c, "show", "award", "عرض الترتيب للطلاب", c.rk?.on ? "ظاهر" : "مخفي")}${nav(c, "people", "members", "المشاركون والاستثناء", c.join === "opt" ? "انضمام اختياري" : "انضمام تلقائي")}</section>
  <section class="card">${c.st === "live" ? sw("show", c.show !== false, "ظاهرة للطلاب", "إخفاؤها يوقف التعبئة أيضاً") : ""}${sw("home", c.home !== false, "إظهارها في رئيسية الطالب", "سطر التعبئة اليومية")}</section>
  <section class="card">${nav(c, "log", "audit", "سجل التعديلات", "كل تعديل ومن عمله ومتى")}</section>
  <div class="row" style="margin:0">${c.done ? '<button class="btn soft" id="un">إلغاء الإعلان</button>' : ""}<button class="btn soft redt" id="del">حذف المسابقة</button></div>` : ""}`;
  if (!c.ed) return;
  toggles(r, (k, v) => save(c, { [k]: v }, k === "show" ? (v ? "إظهار المسابقة" : "إخفاء المسابقة") : v ? "إظهار في الرئيسية" : "إخفاء من الرئيسية"));
  if ($("#pub", r)) $("#pub", r).onclick = async e => { const b = e.currentTarget; if (!K.length) return toast("أضف معياراً واحداً على الأقل قبل النشر", true); if (c.fd < dnNow()) return toast("تاريخ البداية مضى. عدّله من «المعلومات والمواعيد»", true); if (await ask("بعد النشر تظهر المسابقة لكل المشاركين. هل تنشرها؟", "نشر", false)) busy(b, async () => { await save(c, { st: "live", show: true }, "نشر المسابقة"); await save(c, { cnt: (await peopleIn(c)).people.length }); toast("نُشرت المسابقة"); ctx.again(); }); };
  if ($("#ann", r)) $("#ann", r).onclick = async e => { const b = e.currentTarget; if (await ask("ستظهر النتائج النهائية لكل المشاركين. ما لم تقيّمه بعد نقاطه صفر. هل تعلنها؟", "إعلان النتائج", false)) busy(b, async () => { await save(c, { done: true, doneAt: Date.now() }, "إعلان النتائج"); await sync(c, { force: true }); toast("أُعلنت النتائج"); ctx.again(); }); };
  if ($("#un", r)) $("#un", r).onclick = async e => { const b = e.currentTarget; if (await ask("تختفي النتائج النهائية عن الطلاب حتى تعلنها من جديد. هل تتابع؟", "إلغاء الإعلان")) busy(b, async () => { await save(c, { done: false, doneAt: 0 }, "إلغاء إعلان النتائج"); await sync(c, { force: true }); ctx.again(); }); };
  $("#del", r).onclick = async e => { const b = e.currentTarget; if (!(await ask(`حذف «${c.name}» مع كل إجاباتها ونقاطها نهائياً؟ لا يمكن التراجع.`, "حذف"))) return; busy(b, async () => { await save(c, { st: "del" }); const ops = []; for (const k of ["fills", "rates", "flags", "joins", "rank", "mine", "pts", "priv", "log"]) (await list(P(c, k))).forEach(d => ops.push(["del", P(c, k, d.id)])); await batch(ops); await batch([["del", P(c)]]); audit("حذف مسابقة " + c.name); toast("حُذفت المسابقة"); go(upOf()); }); };
}
async function infoPage(r, c, ctx) {
  const nw = !c, t = nw ? NEW.term : await get("terms/" + c.term), lock = c && c.st === "live" && dnNow() >= c.fd, d0 = Math.max(dnNow() + 1, dnOf(t.from)), v = c || { name: "", fd: d0, td: Math.min(d0 + 29, Math.max(d0, dnOf(t.to))), o: 1080, cl: 1410, an: 480, join: "auto", showPts: true };
  ctx.head(nw ? "مسابقة جديدة" : "المعلومات والمواعيد", nw ? t.name : c.name);
  const src = nw ? NEW.L : [], I = (k, l, ty, val, x = "") => `<div class="f half"><label for="${k}">${l}</label><input id="${k}" type="${ty}" value="${val}" ${x}></div>`;
  r.innerHTML = `${nw ? `<section class="card"><div class="fs">${NEW.to.length > 1 ? `<div class="f"><label for="to">لمن المسابقة؟</label><select id="to">${NEW.to.map(x => `<option value="${x[0]}">${esc(x[1])}</option>`).join("")}</select></div>` : ""}${src.length ? `<div class="f"><label for="cp">البداية</label><select id="cp"><option value="">من الصفر</option>${src.map((x, i) => `<option value="${i}">نسخ من: ${esc(x.name)}</option>`).join("")}</select></div>` : ""}<div class="f"><label for="nm">اسم المسابقة</label><input id="nm" maxlength="60" placeholder="مثل: تحدي الصلاة"></div></div></section>` : `<section class="card"><div class="fs"><div class="f"><label for="nm">اسم المسابقة</label><input id="nm" maxlength="60" value="${esc(v.name)}"></div></div></section>`}
  <section class="card"><h2>المواعيد</h2><div class="fs">${I("fd", "من تاريخ", "date", isoOf(v.fd), lock ? "disabled" : "")}${I("td", "إلى تاريخ", "date", isoOf(v.td))}${I("o", "تبدأ التعبئة", "time", hm(v.o))}${I("cl", "تُغلق", "time", hm(v.cl))}<div class="f"><label for="an">إعلان الترتيب، في اليوم التالي</label><input id="an" type="time" value="${hm(v.an)}"></div></div><p class="mut sm mt" id="ht"></p></section>
  <section class="card"><h2>الانضمام</h2><div class="mt">${seg([["auto", "تلقائي للجميع"], ["opt", "اختياري"]], v.join, "data-j")}</div><p class="mut sm mt" id="jt"></p></section>
  <section class="card"><div class="fs"><div class="f"><label for="ab">نبذة <i class="opt">تظهر للطالب</i></label><textarea id="ab" rows="3" maxlength="600">${esc(v.about)}</textarea></div><div class="f"><label for="tr">شروط إضافية <i class="opt">كل شرط في سطر</i></label><textarea id="tr" rows="3" maxlength="1500">${esc(v.terms)}</textarea></div></div>${sw("showPts", v.showPts !== false, "إظهار توزيع النقاط", "نقاط كل معيار في صفحة المسابقة والتعبئة")}</section>
  <button class="btn" id="sv">${nw ? "التالي: الأقسام والمعايير" : "حفظ"}</button>`;
  let join = v.join, pts = v.showPts !== false; toggles(r, (_, on) => void (pts = on));
  const g = k => $("#" + k, r), M = k => { const [h, m] = (g(k).value || "").split(":").map(Number); return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null; };
  const ui = () => { const a = dnOf(g("fd").value), z = dnOf(g("td").value), o = M("o"), e = M("cl"); g("ht").textContent = [z >= a && `المدة ${daysT(z - a + 1)}.`, o == null || e == null ? "" : e === o ? "التعبئة مفتوحة 24 ساعة." : e < o ? "تُغلق في اليوم التالي، وتُحسب لليوم الذي بدأت فيه." : "التعبئة لليوم نفسه فقط."].filter(Boolean).join(" "); g("jt").textContent = join === "opt" ? "تظهر للجميع، وينضم من يريد. لا يمكن للطالب الانسحاب." : "كل طالب مستمر أو مستجد في الشعبة يشارك تلقائياً بعد تفعيل حسابه."; };
  ["fd", "td", "o", "cl"].forEach(k => (g(k).onchange = ui)); $$("[data-j]", r).forEach(b => (b.onclick = () => { join = b.dataset.j; $$("[data-j]", r).forEach(x => x.setAttribute("aria-selected", x === b)); ui(); })); ui();
  if (g("cp")) g("cp").onchange = e => { const x = src[e.target.value]; if (!x) return; g("nm").value ||= x.name; g("ab").value = x.about || ""; g("tr").value = x.terms || ""; g("o").value = hm(x.o); g("cl").value = hm(x.cl); g("an").value = hm(x.an); g("td").value = isoOf(Math.min(dnOf(g("fd").value) + lenOf(x) - 1, dnOf(t.to))); ui(); };
  g("sv").onclick = e => {
    const o = { name: g("nm").value.trim(), about: g("ab").value.trim(), terms: g("tr").value.trim(), fd: lock ? c.fd : dnOf(g("fd").value), td: dnOf(g("td").value), o: M("o"), cl: M("cl"), an: M("an"), join, showPts: pts };
    const er = !o.name ? "اكتب اسم المسابقة" : !Number.isFinite(o.fd) || !Number.isFinite(o.td) ? "اختر تاريخ البداية والنهاية" : o.td < o.fd ? "تاريخ النهاية قبل البداية" : o.td > dnOf(t.to) ? `المسابقة داخل الفصل، وينتهي ${dayP(dnOf(t.to))}` : !lock && o.fd < dnNow() ? "تاريخ البداية مضى" : lock && o.td < lastClosed(c) ? `لا يمكن أن تنتهي قبل ${dayP(lastClosed(c))}، فأيامها حُسبت` : [o.o, o.cl, o.an].includes(null) ? "اختر أوقات التعبئة والإعلان" : "";
    if (er) return toast(er, true);
    o.ce = o.cl <= o.o ? o.cl + 1440 : o.cl;
    busy(e.currentTarget, async () => {
      if (nw) {
        const x = src[g("cp")?.value], b = g("to")?.value || NEW.to[0][0], id = newRef("comps").id, cr = x ? verAt(x, x.td).crit.map(k => (k.once ? { ...k, once: 0 } : k)) : [], n = { ...o, term: t.id, st: "draft", show: true, vis: false, home: true, done: false, rk: { ...RK0, g: b === "all", ...(x?.rk || {}) }, secs: x?.secs || [{ i: cid(), t: "المعايير" }], vers: [{ from: o.fd, crit: cr }], trash: [], by: S.num };
        await batch([["set", `${col(b)}/${id}`, n], logOp({ b, id }, "إنشاء المسابقة", x ? "نسخ من: " + x.name : "")]); swap(`#comp/${b}/${id}`); return go(`comp/${b}/${id}/crit`);
      }
      if (!started(c) && c.vers.length === 1) o.vers = [{ ...c.vers[0], from: o.fd }];
      await save(c, o, "تعديل المعلومات", `${dayP(o.fd)} إلى ${dayP(o.td)}، ${hm(o.o)} إلى ${hm(o.cl)}`); if (started(c)) sync(c, { force: true }); toast("حُفظت المعلومات"); history.back();
    });
  };
}
async function applyCrit(c, patch, t, note, sc) { await save(c, patch, t, note); if (sc === "all" && started(c)) await sync(c, { recalc: "all" }); toast("تم الحفظ"); }
function critPage(r, c, ctx) {
  const n = nextDay(c), K = verAt(c, n).crit, secs = c.secs || []; ctx.head("الأقسام والمعايير", c.name);
  r.innerHTML = `<p class="mut sm">أعلى نقاط ممكنة في اليوم: <b>${n2(dayMax(c, n))}</b></p>${secs.map(s => { const l = K.filter(k => k.s === s.i); return `<section class="card"><div class="bt"><h2>${esc(s.t)}</h2><button class="link" data-sec="${s.i}">تعديل القسم</button></div>${l.map(k => `<a class="lr" href="#comp/${c.b}/${c.id}/ce/${k.i}"><div class="gr"><b>${esc(k.t)}</b><small>${CT[k.k]}، ${k.once === 0 ? "اختر يومه" : whenT(k)}</small></div>${tag(upto(k), "ok")}${ICONS.chev}</a>`).join("")}<a class="btn soft mt" href="#comp/${c.b}/${c.id}/ce/new/${s.i}">إضافة معيار</a></section>`; }).join("")}
  <button class="btn soft" id="ns">قسم جديد</button>${c.trash?.length ? `<section class="card"><h2>معايير محذوفة</h2><ul class="ls">${c.trash.map((k, i) => `<li><div class="gr">${esc(k.t)}<small>${CT[k.k]}</small></div><button class="btn soft s" data-rs="${i}">استرجاع</button></li>`).join("")}</ul></section>` : ""}${K.length ? `<a class="btn" href="#comp/${c.b}/${c.id}">تم</a>` : ""}`;
  const edit = s => sheet(s ? "تعديل القسم" : "قسم جديد", `<div class="f"><label for="sn">اسم القسم</label><input id="sn" maxlength="40" value="${esc(s?.t)}" placeholder="مثل: الصلاة"></div><div class="row">${s && secs.length > 1 ? '<button class="btn soft redt" id="sd">حذف</button>' : ""}<button class="btn" id="so">حفظ</button></div>`, (w, close) => {
    $("#so", w).onclick = e => { const t = $("#sn", w).value.trim(); if (!t) return toast("اكتب اسم القسم", true); busy(e.currentTarget, async () => { await save(c, { secs: s ? secs.map(x => (x === s ? { ...s, t } : x)) : [...secs, { i: cid(), t }] }, s ? "تعديل قسم" : "إضافة قسم", t); close(); ctx.again(); }); };
    if ($("#sd", w)) $("#sd", w).onclick = async () => { const l = K.filter(k => k.s === s.i); close(); if (!(await ask(`حذف قسم «${s.t}»${l.length ? " مع معاييره؟ يمكنك استرجاعها لاحقاً" : "؟"}`, "حذف"))) return; const sc = l.length ? await scope(c) : "all"; if (!sc) return; let vers = c.vers; l.forEach(k => (vers = withCrit({ ...c, vers }, k.i, null, sc === "all"))); await applyCrit(c, { vers, secs: vers.some(v => v.crit.some(k => k.s === s.i)) ? secs : secs.filter(x => x !== s), trash: [...(c.trash || []), ...l.map(k => ({ ...k, sn: s.t }))] }, "حذف قسم", s.t, sc).catch(oops); ctx.again(); };
  });
  $("#ns", r).onclick = () => edit(); $$("[data-sec]", r).forEach(b => (b.onclick = () => edit(secs.find(s => s.i === b.dataset.sec))));
  $$("[data-rs]", r).forEach(b => (b.onclick = async () => { const k = c.trash[b.dataset.rs], sc = await scope(c); if (!sc) return; busy(b, async () => { await applyCrit(c, { vers: withCrit(c, k.i, k, sc === "all"), trash: c.trash.filter(x => x !== k), ...(secs.some(s => s.i === k.s) ? {} : { secs: [...secs, { i: k.s, t: k.sn || "قسم" }] }) }, "استرجاع معيار", k.t, sc); ctx.again(); }); }));
}
function critEdit(r, c, ctx, id, sec) {
  const L = verAt(c, nextDay(c)).crit, k0 = id === "new" ? null : L.find(k => k.i === id), k = k0 ? structuredClone(k0) : { i: cid(), s: sec || c.secs[0].i, t: "", k: "yes", p: 10 }; k.o ||= [];
  if (id !== "new" && !k0) return critPage(r, c, ctx);
  let when = k.once !== undefined ? "once" : k.w?.length ? "w" : "all"; ctx.head(k0 ? "تعديل معيار" : "معيار جديد", c.name);
  r.innerHTML = `<section class="card"><div class="fs"><div class="f"><label for="ct">المعيار</label><input id="ct" maxlength="80" value="${esc(k.t)}" placeholder="مثل: صلاة الفجر"></div><div class="f"><label for="ck">طريقة التعبئة</label><select id="ck">${Object.entries(CT).map(([x, t]) => `<option value="${x}" ${x === k.k ? "selected" : ""}>${t}</option>`).join("")}</select><small id="ch"></small></div></div><div id="cf"></div></section><section class="card"><h2>يُطلب في</h2><div class="mt">${seg([["all", "كل يوم"], ["w", "أيام معيّنة"], ["once", "يوم واحد"]], when, "data-w0")}</div><div id="cd"></div></section><button class="btn" id="cs">حفظ</button>${k0 ? '<button class="btn soft redt" id="cx">حذف المعيار</button>' : ""}`;
  const g = x => $("#" + x, r), N = (x, l, v) => `<div class="f half"><label for="${x}">${l}</label><input id="${x}" inputmode="decimal" dir="ltr" value="${v ?? ""}"></div>`, num = x => Math.max(0, +en(g(x)?.value ?? "") || 0);
  const read = () => { if (g("cp")) k.p = num("cp"); if (k.k === "num" && g("cm")) { k.mx = num("cm"); k.u = g("cu").value.trim(); g("cq").textContent = `أعلى نقاط من هذا المعيار: ${n2(k.p * k.mx)}`; } };
  const F = () => {
    const b = g("cf"); g("ch").textContent = CEX[k.k];
    if (k.k === "yes") b.innerHTML = `<div class="fs">${N("cp", "النقاط", k.p)}</div>`;
    else if (k.k === "adm") b.innerHTML = `<div class="fs">${N("cp", "أعلى درجة", k.p)}</div>`;
    else if (k.k === "num") b.innerHTML = `<div class="fs"><div class="f"><label for="cu">الوحدة <i class="opt">اختياري</i></label><input id="cu" maxlength="20" value="${esc(k.u)}" placeholder="مثل: صفحة"></div>${N("cp", "نقاط كل وحدة", k.p)}${N("cm", "أعلى عدد يُحسب", k.mx ?? 20)}</div><p class="mut sm mt" id="cq"></p>`;
    else if (k.k === "text") { b.innerHTML = `<div class="mt">${seg([["rate", "يقيّمها المشرف"], ["fix", "نقاط ثابتة"]], k.m === "fix" ? "fix" : "rate", "data-m0")}</div><div class="fs">${N("cp", k.m === "fix" ? "النقاط لمن كتب" : "أعلى نقاط", k.p)}</div>`; $$("[data-m0]", b).forEach(x => (x.onclick = () => { read(); k.m = x.dataset.m0; F(); })); }
    else {
      while (k.o.length < 2) k.o.push({ i: cid().slice(0, 6), t: "", p: k.o.length ? 5 : 10 });
      b.innerHTML = `<div class="f"><label>الخيارات ونقاطها</label>${k.o.map((o, i) => `<div class="opr"><input data-t="${i}" maxlength="40" value="${esc(o.t)}" placeholder="${k.k === "one" ? "مثل: جماعة" : "مثل: الظهر"}" aria-label="الخيار ${i + 1}"><input data-p="${i}" inputmode="decimal" dir="ltr" value="${o.p}" aria-label="نقاطه"><button class="ib" data-d="${i}" aria-label="حذف الخيار">${ICONS.x}</button></div>`).join("")}<button class="btn soft mt" id="co">إضافة خيار</button></div>`;
      $$("[data-t]", b).forEach(e => (e.oninput = () => (k.o[e.dataset.t].t = e.value))); $$("[data-p]", b).forEach(e => (e.oninput = () => (k.o[e.dataset.p].p = Math.max(0, +en(e.value) || 0)))); $$("[data-d]", b).forEach(e => (e.onclick = () => { if (k.o.length <= 2) return toast("يلزم خياران على الأقل", true); k.o.splice(e.dataset.d, 1); F(); })); g("co").onclick = () => { if (k.o.length < 20) { k.o.push({ i: cid().slice(0, 6), t: "", p: 5 }); F(); } };
    }
    $$("#cp,#cm,#cu", b).forEach(e => (e.oninput = read)); read();
  };
  const D2 = () => { const b = g("cd"); if (when === "all") b.innerHTML = ""; else if (when === "w") { k.w ||= []; b.innerHTML = `<div class="op">${[6, 0, 1, 2, 3, 4, 5].map(i => `<button data-w="${i}" aria-pressed="${k.w.includes(i)}">${DAYS[i]}</button>`).join("")}</div>`; $$("[data-w]", b).forEach(e => (e.onclick = () => { const i = +e.dataset.w; k.w = k.w.includes(i) ? k.w.filter(x => x !== i) : [...k.w, i]; e.setAttribute("aria-pressed", k.w.includes(i)); })); } else b.innerHTML = `<div class="f"><label for="c1">التاريخ</label><input id="c1" type="date" min="${isoOf(c.fd)}" max="${isoOf(c.td)}" value="${k.once ? isoOf(k.once) : ""}"></div>`; };
  g("ck").onchange = e => { k.k = e.target.value; F(); }; $$("[data-w0]", r).forEach(b => (b.onclick = () => { when = b.dataset.w0; $$("[data-w0]", r).forEach(x => x.setAttribute("aria-selected", x === b)); D2(); })); F(); D2();
  g("cs").onclick = async e => {
    const btn = e.currentTarget; read(); const o = { i: k.i, s: k.s, t: g("ct").value.trim(), k: k.k };
    if (["yes", "num", "text", "adm"].includes(k.k)) o.p = k.p; if (k.k === "num") Object.assign(o, { mx: k.mx, u: k.u || "" }); if (k.k === "text") o.m = k.m === "fix" ? "fix" : "rate"; if (["one", "list"].includes(k.k)) o.o = k.o.map(x => ({ i: x.i, t: x.t.trim(), p: +x.p || 0 })); if (when === "w") o.w = k.w || []; if (when === "once") o.once = g("c1").value ? dnOf(g("c1").value) : 0;
    const er = !o.t ? "اكتب اسم المعيار" : o.o?.some(x => !x.t) ? "اكتب نص كل خيار" : !(critMax(o) > 0) ? "النقاط يجب أن تكون أكثر من صفر" : when === "w" && !o.w.length ? "اختر يوماً واحداً على الأقل" : when === "once" && !(o.once >= c.fd && o.once <= c.td) ? "اختر تاريخاً ضمن مدة المسابقة" : "";
    if (er) return toast(er, true);
    const sc = await scope(c); if (!sc) return;
    // تغيير طريقة التعبئة يجعله معياراً جديداً، فالإجابات القديمة لا تناسبه
    busy(btn, async () => { let vers; if (k0 && k0.k !== o.k) { o.i = cid(); vers = withCrit({ ...c, vers: withCrit(c, k0.i, null, sc === "all") }, o.i, o, sc === "all"); } else vers = withCrit(c, o.i, o, sc === "all"); await applyCrit(c, { vers }, k0 ? "تعديل معيار" : "إضافة معيار", o.t, sc); history.back(); });
  };
  if (g("cx")) g("cx").onclick = async () => { if (!(await ask(`حذف معيار «${k0.t}»؟ يمكنك استرجاعه لاحقاً.`, "حذف"))) return; const sc = await scope(c); if (!sc) return; await applyCrit(c, { vers: withCrit(c, k0.i, null, sc === "all"), trash: [...(c.trash || []), { ...k0, sn: c.secs.find(s => s.i === k0.s)?.t || "" }] }, "حذف معيار", k0.t, sc).then(() => history.back(), oops); };
}
function showPage(r, c, ctx) {
  const k = (c.rk = { ...RK0, ...c.rk }); ctx.head("عرض الترتيب للطلاب", c.name);
  r.innerHTML = `<section class="card">${sw("on", k.on, "إظهار صفحة الترتيب")}${sw("me", k.me, "الطالب يرى ترتيبه", "مثل: الثالث من 11")}${sw("pts", k.pts, "الطالب يرى مجموع نقاطه")}${sw("names", k.names, "إظهار الأسماء", "بدونها تظهر النقاط فقط")}</section><section class="card"><h2>الفترات</h2>${sw("day", k.day, "يومي")}${sw("week", k.week, "أسبوعي", "من السبت إلى الجمعة")}${sw("month", k.month, "شهري")}${sw("all", k.all, "المسابقة كاملة", "المجموع منذ البداية")}</section>${c.b === "all" ? `<section class="card"><h2>الترتيب حسب</h2>${sw("ind", k.ind, "الطلاب")}${sw("g", k.g, "الشعب", "بمعدل نقاط الطالب")}</section>` : ""}<section class="card"><h2>كم يظهر؟</h2><div class="mt">${seg([["3", "أول 3"], ["5", "أول 5"], ["10", "أول 10"], ["0", "الجميع"]], String(k.top), "data-n")}</div></section>`;
  const put = async (x, v) => { const rk = { ...c.rk, [x]: v }; if (!rk.ind && !rk.g) return toast("اختر الطلاب أو الشعب على الأقل", true), false; if (!PERIODS.some(p => rk[p])) return toast("اختر فترة واحدة على الأقل", true), false; await save(c, { rk }, "عرض الترتيب"); if (started(c)) sync(c, { force: true }).catch(oops); };
  toggles(r, put); $$("[data-n]", r).forEach(b => (b.onclick = () => { $$("[data-n]", r).forEach(x => x.setAttribute("aria-selected", x === b)); put("top", +b.dataset.n).catch(oops); }));
}
const FL = { "": "مشارك", norank: "خارج الترتيب", out: "مستثنى" };
async function peoplePage(r, c, ctx) {
  ctx.head("المشاركون والاستثناء", c.name); const d = await peopleIn(c);
  const st = m => (d.flags[m.num]?.k === "out" ? ["مستثنى", "bad"] : !m.active ? ["لم يفعّل حسابه", ""] : c.join === "opt" && !d.joins.has(m.num) ? ["لم ينضم", ""] : d.flags[m.num]?.k === "norank" ? ["خارج الترتيب", "warn"] : ["مشارك", "ok"]);
  r.innerHTML = `<section class="card"><div class="k3" style="margin:0"><div><b>${d.people.length}</b><span>يشارك</span></div><div><b>${d.M.filter(m => d.flags[m.num]?.k === "out").length}</b><span>مستثنى</span></div><div><b>${d.M.filter(m => !m.active).length}</b><span>لم يفعّل</span></div></div><p class="mut sm mt"><b>مستثنى:</b> لا تظهر له المسابقة أبداً. <b>خارج الترتيب:</b> يعبّئ ويرى نقاطه، ولا يظهر في الترتيب.</p></section><section class="card">${d.M.map(m => `<button class="lr" data-m="${m.num}" ${c.ed ? "" : "disabled"}><div class="gr"><b>${esc(m.name)}</b>${c.b === "all" ? `<small>${esc(m.g)}</small>` : ""}</div>${tag(...st(m))}</button>`).join("") || empty("لا يوجد طلاب بعد.")}</section>`;
  $$("[data-m]", r).forEach(b => (b.onclick = () => { const m = d.M.find(x => x.num === b.dataset.m); let k = d.flags[m.num]?.k || ""; sheet(m.name, `<div class="mt">${seg(Object.entries(FL).map(([a, t]) => [a || "in", t]), k || "in", "data-f")}</div><div class="row"><button class="btn" id="fo">حفظ</button></div>`, (w, close) => { $$("[data-f]", w).forEach(z => (z.onclick = () => { k = z.dataset.f === "in" ? "" : z.dataset.f; $$("[data-f]", w).forEach(q => q.setAttribute("aria-selected", q === z)); })); $("#fo", w).onclick = e => busy(e.currentTarget, async () => { await batch([k ? ["set", P(c, "flags", m.num), { k, at: serverTimestamp() }] : ["del", P(c, "flags", m.num)], logOp(c, FL[k], "", m.num)]); if (started(c)) sync(c, { force: true }).catch(() => {}); close(); ctx.again(); }); }); }));
}
async function dayPage(r, c, ctx, x) {
  const od = openDay(c), dn = x ? +x : od ?? Math.max(c.fd, lastClosed(c)), [d, f] = await Promise.all([peopleIn(c), dayAll(c, dn)]), due = critsOn(c, dn), rt = due.filter(byAdm), fillable = due.filter(k => k.k !== "adm"), done = d.people.filter(p => f.fills[p.num]), not = fillable.length ? d.people.filter(p => !f.fills[p.num]) : [], pend = d.people.filter(p => rt.some(k => (k.k === "adm" || answered(k, f.fills[p.num]?.a[k.i])) && f.rates[p.num]?.[k.i] === undefined)), adm = due.filter(k => k.k === "adm"), days = [];
  for (let i = Math.min(c.td, dnNow()); i >= c.fd; i--) days.push(i);
  ctx.head("متابعة التعبئة", c.name); const open = dn === od, ph = n => d.M.find(m => m.num === n)?.phone, H = n => `#comp/${c.b}/${c.id}/one/${dn}/${n}`;
  r.innerHTML = `<select id="dy" aria-label="اليوم">${days.map(i => `<option value="${i}" ${i === dn ? "selected" : ""}>${dayP(i)}${i === dnNow() ? " (اليوم)" : ""}</option>`).join("")}</select><section class="card"><div class="k3" style="margin:0"><div><b>${done.length}</b><span>عبّأ</span></div><div><b>${not.length}</b><span>لم يعبّئ</span></div><div><b>${pend.length}</b><span>بانتظار التقييم</span></div></div></section>
  ${adm.length && c.ed ? adm.map(k => `<button class="btn" data-adm="${k.i}">إدخال درجات «${esc(k.t)}»</button>`).join("") : ""}
  ${pend.filter(p => f.fills[p.num]).length ? `<section class="card"><h2>بانتظار تقييمك</h2>${pend.filter(p => f.fills[p.num]).map(p => `<a class="lr" href="${H(p.num)}"><div class="gr"><b>${esc(p.name)}</b></div>${ICONS.chev}</a>`).join("")}</section>` : ""}
  ${not.length ? `<section class="card"><h2>لم يعبّئوا${open ? " بعد" : ""}</h2><ul class="ls">${not.map(p => `<li><a class="gr" style="color:inherit;text-decoration:none" href="${H(p.num)}"><b class="b">${esc(p.name)}</b></a>${open && ph(p.num) ? `<a class="btn soft s" target="_blank" rel="noopener" href="${esc(waLink(ph(p.num), `السلام عليكم ورحمة الله\nتذكير لـ${p.name.split(" ")[0]} بتعبئة «${c.name}» لليوم قبل الساعة ${h12(hm(c.cl))}.\nنادي لقمان التربوي`))}">${ICONS.wa}تذكير</a>` : ""}</li>`).join("")}</ul></section>` : ""}
  ${done.length ? `<section class="card"><h2>عبّؤوا</h2>${done.map(p => `<a class="lr" href="${H(p.num)}"><div class="gr"><b>${esc(p.name)}</b><small>${f.fills[p.num].by ? "صُحّحت من الإدارة" : fillable.every(k => answered(k, f.fills[p.num].a[k.i])) ? "أكمل" : "لم يكمل"}</small></div><b><bdi>${n2(dayPts(c, dn, f.fills[p.num].a, f.rates[p.num]))}</bdi></b>${ICONS.chev}</a>`).join("")}</section>` : ""}${d.people.length ? "" : `<div class="card">${empty("لا يوجد مشاركون بعد. يشارك الطالب بعد تفعيل حسابه.")}</div>`}`;
  $("#dy", r).onchange = e => { swap(`#comp/${c.b}/${c.id}/day/${e.target.value}`); dispatchEvent(new HashChangeEvent("hashchange")); };
  $$("[data-adm]", r).forEach(b => (b.onclick = () => { const k = adm.find(z => z.i === b.dataset.adm); sheet(k.t, `<p class="mut sm">الدرجة من ${n2(k.p)}. اترك الخانة فارغة لمن لم يشارك.</p>${d.people.map(p => `<div class="bt" style="padding:7px 0"><label for="g${p.num}" style="flex:1">${esc(p.name)}${c.b === "all" ? ` <span class="mut sm">${esc(p.g)}</span>` : ""}</label><input id="g${p.num}" data-n="${p.num}" inputmode="decimal" dir="ltr" style="width:88px" value="${f.rates[p.num]?.[k.i] ?? ""}"></div>`).join("")}<div class="row"><button class="btn" id="go">حفظ الدرجات</button></div>`, (w, close) => { $("#go", w).onclick = e => { const ops = []; for (const i of $$("[data-n]", w)) { const v = en(i.value.trim()), o = f.rates[i.dataset.n] || {}; if (v && !(+v >= 0 && +v <= k.p)) { i.focus(); return toast(`الدرجة من 0 إلى ${n2(k.p)}`, true); } if (String(o[k.i] ?? "") === v) continue; const nx = { ...o }; v ? (nx[k.i] = +v) : delete nx[k.i]; ops.push(["set", P(c, "rates", `${dn}_${i.dataset.n}`), { num: i.dataset.n, dn, r: JSON.stringify(nx), at: serverTimestamp(), by: S.num }]); } busy(e.currentTarget, async () => { if (ops.length) { await batch([...ops, logOp(c, "إدخال درجات", `${k.t}، ${dayP(dn)}`)]); if (dn <= lastClosed(c)) await sync(c, { recalc: [dn] }); } toast("حُفظت الدرجات"); close(); ctx.again(); }); }; }); }));
}
async function onePage(r, c, ctx, dx, n) {
  const dn = +dx, m = (await peopleIn(c)).M.find(z => z.num === n), f = await fillOf(c, dn, n), shut = dn <= lastClosed(c), st = { a: { ...f.a }, r: { ...f.r } }, a0 = JSON.stringify(st.a), r0 = JSON.stringify(st.r); ctx.head(m?.name || "الطالب", dayP(dn));
  r.innerHTML = `<section class="hero"><div class="hs" style="margin-top:0"><div><b id="p"></b><span>من ${n2(dayMax(c, dn))}</span></div></div></section><p class="mut sm">${!c.ed ? "للاطلاع فقط." : shut ? "تصحيحك يُحفظ باسمك في سجل التعديلات." : "التعبئة ما زالت مفتوحة. يمكنك التقييم الآن، والتصحيح بعد الإغلاق."}</p><div class="gap" id="f" style="gap:14px"></div>${c.ed ? '<button class="btn svb" id="s" disabled>حفظ</button>' : ""}`;
  const s = $("#s", r); fillForm($("#f", r), c, dn, st, { ro: !(c.ed && shut), rate: c.ed, on: (p, ch) => { $("#p", r).textContent = ptsT(p); if (ch && s) s.disabled = false; } });
  if (s) s.onclick = () => busy(s, async () => { const k = `${dn}_${n}`, ops = []; if (JSON.stringify(st.a) !== a0) ops.push(["set", P(c, "fills", k), { num: n, dn, a: JSON.stringify(st.a), at: serverTimestamp(), by: S.num }], logOp(c, "تصحيح إجابات", dayP(dn), n)); if (JSON.stringify(st.r) !== r0) ops.push(["set", P(c, "rates", k), { num: n, dn, r: JSON.stringify(st.r), at: serverTimestamp(), by: S.num }], logOp(c, "تقييم", dayP(dn), n)); await batch(ops); if (shut) await sync(c, { recalc: [dn] }); toast("تم الحفظ"); history.back(); });
}
async function tablePage(r, c, ctx) {
  ctx.head("النقاط والترتيب", c.name); if (c.ed) await sync(c).catch(() => {}); const [d, pts] = await Promise.all([peopleIn(c), allPts(c)]), lc = lastClosed(c); let p = "all", g = "ind";
  if (lc < c.fd) { r.innerHTML = `<div class="card">${empty("يظهر الترتيب بعد إغلاق أول يوم.")}</div>`; return; }
  const draw = () => { const s = standings(d.people, pts, spanOf(c, p, lc), lc), off = d.people.filter(m => m.off); r.innerHTML = `${seg(Object.entries(PT), p, "data-p")}${c.b === "all" ? seg([["ind", "الطلاب"], ["g", "الشعب"]], g, "data-g") : ""}<section class="card"><div class="bt"><h2>الترتيب</h2><span class="mut sm">${spT(c, p, lc)}</span></div><ul class="ls">${(g === "ind" ? s.ind.map(x => rkRow({ p: x.p, n: x.name, v: x.v }, false, c.b === "all" ? x.g : "")) : s.g.map(x => rkRow({ p: x.p, n: x.k, v: x.v }, false, "معدل الطالب"))).join("")}</ul></section>${off.length ? `<section class="card"><h2>خارج الترتيب</h2><ul class="ls">${off.map(m => `<li><div class="gr">${esc(m.name)}</div><b>${n2(s.t[m.num])}</b></li>`).join("")}</ul></section>` : ""}`; $$("[data-p]", r).forEach(b => (b.onclick = () => { p = b.dataset.p; draw(); })); $$("[data-g]", r).forEach(b => (b.onclick = () => { g = b.dataset.g; draw(); })); };
  draw();
}
async function logPage(r, c, ctx) { ctx.head("سجل التعديلات", c.name); const [L, d] = await Promise.all([list(P(c, "log")), peopleIn(c)]); r.innerHTML = `<section class="card">${L.length ? `<ul class="ls">${L.sort((a, b) => (b.at?.seconds || 0) - (a.at?.seconds || 0)).slice(0, 80).map(x => `<li><div class="gr"><b class="b">${esc(x.t)}${x.num ? `: ${esc(d.M.find(m => m.num === x.num)?.name || x.num)}` : ""}</b>${x.note ? `<small>${esc(x.note)}</small>` : ""}<small>${esc(x.byName)}، ${stamp(x.at)}</small></div></li>`).join("")}</ul>` : empty("لا توجد تعديلات بعد.")}</section>`; }

