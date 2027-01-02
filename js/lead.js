// الإدارة: الفصول والشعب، والأعضاء والطلبات، والأدوار والإعدادات، ومتابعة المشرفين
import { Timestamp, add, audit, batch, db, deleteField, get, increment, limit, list, orderBy, ref, runTransaction, clearCache, serverTimestamp, set, upd, where } from "./fb.js";
import { ICONS } from "./icons.js";
import { SIDE, go, page, wide } from "./nav.js";
import { DEFAULTS, GRADES, IDK, ROLES, S, SST, STATUS, has, isStu, mgr, seeAll } from "./state.js";
import { $, $$, actKey, addDays, appKey, buildMeets, byName, cnt, dayN, dm, dmy, esc, hisTask, meetList, money, netOf, normId, phone9, stamp, stats, today, uid, waLink } from "./util.js";
import { ask, busy, empty, fileIn, form, sw, oops, seg, sheet, stTag, table, tag, toast } from "./ui.js";
import { stintsCard } from "./student.js";
import { bindReply, msgRow, mySections, saveSchedule, schedule } from "./sec.js";
import { compsTab } from "./comps.js";
import { runRate } from "./run.js";
import { openReqs } from "./reqs.js";
import { QE, QG } from "./hifz.js";

export const people = () => list("people");
export const terms = async () => (await list("terms")).sort((a, b) => b.from.localeCompare(a.from));
const TST = { draft: ["تجهيز", "warn"], open: ["جارٍ", "ok"], closed: ["منتهٍ", ""] };
const row = (h, ic, t, d, x = "") => `<a class="lr" href="#${h}"><span class="ic">${ICONS[ic]}</span><div class="gr"><b>${t}</b><small>${d}</small></div>${x}${ICONS.chev}</a>`;

// كل ما يخص دور صاحب الحساب. تستعمله صفحة الإدارة في الهاتف، والقائمة الجانبية في الكمبيوتر
export async function leadGroups(side) {
  const [n, m, mine, rq] = await Promise.all([has("reg") || seeAll() ? list("apps", where("st", "==", "new")).then(l => l.length) : 0, seeAll() ? list("msgs", orderBy("at", "desc"), limit(40)).then(l => l.filter(x => !x.seen).length) : 0, mySections(), has("reg") || seeAll() ? openReqs().then(l => l.length) : 0]);
  const t = S.term, on = k => t && t[k] !== false, multi = mine.length > 1 || seeAll(), it = (h, ic, t, d, x = "") => ({ h, ic, t, d, x });
  const secG = s => [multi ? esc(s.name) : side ? esc(s.name) : "شعبتي: " + esc(s.name), [it(`sec/${s.id}/meets`, "meetings", "اللقاءات والحضور", "تسجيل الحضور والمحاور والجدول"), side && it("grid/" + s.id, "attendance", "جدول الحضور", ""), it(`sec/${s.id}/st`, "members", "الطلاب", "السجل والملاحظات والتواصل"), it(`sec/${s.id}/tasks`, "tasks", "المهام", "إضافة المهام واعتمادها"), it(`plan/${s.term}/${s.id}`, "plan", "خطة الفصل", "القيمة والسورة لكل أسبوع"), it(`quran/${s.id}`, "notes", "متابعة الحفظ", "تسميع كل طالب ومستواه"), it(`report/${s.id}/all`, "report", "التقارير", "أسبوعي وشهري وللفصل كله"), it(`sec/${s.id}/msgs`, "announce", "رسائل الأهل", "ما وصل للمشرف"), !seeAll() && on("comps") && it(`comps/${s.term}/${s.id}`, "trophy", "المسابقات", "المعايير والتعبئة والترتيب"), !seeAll() && on("honor") && it("honor/" + s.id, "award", "لوحة الشرف", "المتميزون في الحضور والمهام")]];
  return [
    seeAll() && ["الفصل", [t && it("term/" + t.id, "plan", side ? "الفصل والشعب" : esc(t.name), "الشعب والخطة والمسابقات والرسوم والتنبيهات", side ? "" : tag("جارٍ", "ok")), t && it("supatt/" + t.id, "attendance", "حضور المشرفين", "التسجيل، والمشرف البديل"), t && it("shoot/" + t.id, "cam", "جدول التصوير", "محاور كل الشعب، وما سيصوّره الإعلام"), t && it("qall/" + t.id, "notes", "متابعة الحفظ", "تقدم كل الشعب في المطلوب"), t && it("reports/" + t.id, "report", "التقارير", "النادي والحضور والحفظ والمالية وغيرها"), ...(side && t ? [it("plan/" + t.id, "cal", "خطة الفصل"), on("comps") && it("comps/" + t.id, "trophy", "المسابقات"), on("honor") && it("honor", "award", "لوحة الشرف"), it("sups/" + t.id, "overview", "التزام المشرفين")] : []), it("terms", "copy", t ? "كل الفصول" : "الفصول", t ? "الفصل القادم والأرشيف" : "أنشئ الفصل وجهّز شعبه")]],
    ...mine.sort(byName).map(secG),
    mine.length && !seeAll() && ["", [t && it("reports/" + t.id, "report", "تقارير الحضور والحفظ", "لشعبك، بصورة وPDF وExcel"), it("mine", "overview", "التزامي كمشرف", "حضورك وكتابة المحاور")]],
    ["الأعضاء", [(seeAll() || has("reg")) && it("apps", "apps", "طلبات التسجيل", "مراجعة وقبول واحتياط", n ? tag(n, "bad") : ""), (seeAll() || has("reg")) && it("reqs", "edit", "طلبات تعديل البيانات", "ما طلب الأعضاء تعديله", rq ? tag(rq, "bad") : ""), (seeAll() || has("reg") || has("finance")) && it("people", "members", "الأعضاء", "الطلاب والمشرفون والإداريون"), seeAll() && it("msgs", "notes", "ملاحظات الأهل", "ما وصل للإدارة", m ? tag(m, "bad") : "")]],
    ["المالية", [((has("finance") && !seeAll()) || (side && seeAll() && t)) && it(t ? "fees/" + t.id : "fees", "fees", "الأقساط", "المطلوب والمدفوع والمتبقي"), (seeAll() || has("finance")) && it("fund", "fund", "صندوق النادي", "الوارد والصادر والرصيد"), !seeAll() && has("finance") && t && it("rep/fin/" + t.id, "report", "تقرير المالية", "الأقساط وحركة الصندوق")]],
    has("media") && !seeAll() && ["الإعلام", [t && it("shoot/" + t.id, "cam", "جدول التصوير", "لقاءات الشعب ومحاورها وأماكنها"), !side && it("ann", "ann", "الإعلانات", "لكل النادي أو لشعبة")]],
    ["النظام", has("admin") ? [it("roles", "roles", "الأدوار", "من يملك أي صلاحية"), it("backup", "copy", "النسخ الاحتياطي", "تنزيل نسخة كاملة أو استعادتها"), it("audit", "audit", "سجل العمليات", "المالية والحذف والأدوار")] : []],
  ].filter(Boolean).map(([h, l]) => [h, l.filter(Boolean)]).filter(g => g[1].length);
}
SIDE.f = leadGroups;
page("lead", "الإدارة", async r => {
  const G = await leadGroups();
  r.innerHTML = G.map(([h, l]) => `<section class="card">${h ? `<h2 class="gh">${h}</h2>` : ""}${l.map(i => row(i.h, i.ic, i.t, i.d, i.x)).join("")}</section>`).join("") || `<div class="card">${empty("لم تُسند إليك شعبة أو صلاحية بعد.")}</div>`;
});

// ---------- الفصول ----------
page("terms", "الفصول والشعب", async (r, _, ctx) => {
  const T = await terms();
  r.innerHTML = `${mgr() ? '<button class="btn" id="nt">فصل جديد</button>' : ""}<section class="card">${T.length ? T.map(t => `<a class="lr" href="#term/${t.id}"><div class="gr"><b>${esc(t.name)}</b><small><bdi>${dmy(t.from)}</bdi> إلى <bdi>${dmy(t.to)}</bdi></small></div>${tag(...TST[t.st])}${ICONS.chev}</a>`).join("") : empty("ابدأ بإنشاء أول فصل.")}</section>`;
  if (mgr()) $("#nt", r).onclick = () => newTerm(T);
});
const DISC = [["pct", "نسبة %"], ["amt", "مبلغ د.أ"]], ALERTS = [["run", "غياب متتالٍ"], ["abs", "غياب خلال الفصل"], ["exc", "غياب بعذر"], ["late", "تأخر"], ["early", "مغادرة مبكرة"]];
const PARTS = [["comps", "المسابقات", "أقسام ومعايير وتعبئة يومية وترتيب"], ["honor", "لوحة الشرف", "المتميزون في كل شعبة"]];
const infoF = t => [{ k: "name", l: "اسم الفصل", req: 1, v: t?.name, max: 60 }, { k: "from", l: "البداية", t: "date", req: 1, v: t?.from, half: 1 }, { k: "to", l: "النهاية", t: "date", req: 1, v: t?.to, half: 1 }, { k: "hol", l: "أيام العطل", t: "area", rows: 2, v: (t?.hol || []).join("\n"), ph: "2027-02-20", h: "تاريخ في كل سطر. تُلغى لقاءاته في كل الشعب." }];
const infoV = v => { if (v.to <= v.from) return toast("نهاية الفصل يجب أن تكون بعد بدايته", true), null; const hol = v.hol.split(/[\s،,]+/).filter(Boolean); if (hol.some(d => !/^\d{4}-\d\d-\d\d$/.test(d))) return toast("اكتب العطل بهذا الشكل: 2027-02-20", true), null; return { name: v.name, from: v.from, to: v.to, hol }; };
const feeF = t => [{ k: "fee", l: "رسوم الفصل (د.أ)", t: "num", req: 1, v: t?.fee ?? "", half: 1 }, { k: "grace", l: "مهلة الدفعة الواحدة (أيام)", t: "num", req: 1, v: t?.grace ?? 7, half: 1 }, { k: "sk", l: "خصم الإخوة", t: "sel", req: 1, v: t?.sib?.k, o: DISC, half: 1 }, { k: "sv", l: "قيمة الخصم", t: "num", v: t?.sib?.v ?? 0, half: 1 }];
const feeV = v => ({ fee: v.fee, grace: v.grace, sib: { k: v.sk, v: v.sv } });
const setTerm = t => { if (S.term?.id === t.id) { S.term = { ...S.term, ...t }; S.set = { ...S.set, alerts: { ...DEFAULTS.alerts, ...t.alerts } }; } };
// فصل جديد: يأخذ إعدادات آخر فصل، ويمكن نسخ شعبه
function newTerm(T) {
  const last = T[0];
  form("فصل جديد", [...infoF(), ...feeF(last), ...(last ? [{ k: "copy", l: `نسخ شعب «${last.name}» وجداولها بلا طلاب`, t: "chk", v: true }] : [])], async v => {
    const d = infoV(v); if (!d) return false;
    Object.assign(d, feeV(v), { alerts: { ...DEFAULTS.alerts, ...last?.alerts }, comps: last?.comps !== false, honor: last?.honor !== false, qe: last?.qe || QE });
    const id = uid(), ops = [["set", "terms/" + id, { ...d, st: "draft" }]];
    if (v.copy) for (const s of await list("sections", where("term", "==", last.id))) { const sid = uid() + ops.length, n = { term: id, name: s.name, grades: s.grades || "", cap: s.cap || 0, sups: s.sups || [], staff: s.staff || [], supNames: s.supNames || "", sub: { num: "" }, days: s.days || [], link: s.link || "", place: s.place || "", map: s.map || "", open: false }; ops.push(["set", "sections/" + sid, n], ["set", `sections/${sid}/x/meets`, { m: buildMeets(d, n) }], ["set", `sections/${sid}/x/tasks`, { t: {} }]); }
    await batch(ops); toast("أُنشئ الفصل"); go("term/" + id);
  });
}
const editInfo = (t, again) => form("المعلومات والمواعيد", infoF(t), async v => {
  const d = infoV(v); if (!d) return false;
  const ops = [["upd", "terms/" + t.id, d]];
  if (d.from !== t.from || d.to !== t.to) for (const s of await list("sections", where("term", "==", t.id))) { const x = await get(`sections/${s.id}/x/meets`); ops.push(["set", `sections/${s.id}/x/meets`, { m: buildMeets({ ...t, ...d }, s, x?.m || {}, t.st === "open" && today() > d.from ? today() : d.from) }]); }
  if (d.from !== t.from) for (const f of await list("fees", where("term", "==", t.id))) ops.push(["upd", "fees/" + f.id, { due: addDays(d.from, t.grace ?? 7) }]);
  await batch(ops); setTerm({ ...t, ...d }); toast("حُفظت المعلومات"); again();
});
const editFees = (t, again) => form("الرسوم والخصم", feeF(t), async v => {
  const d = feeV(v), ops = [["upd", "terms/" + t.id, d]];
  if (d.grace !== (t.grace ?? 7)) for (const f of await list("fees", where("term", "==", t.id))) ops.push(["upd", "fees/" + f.id, { due: addDays(t.from, d.grace) }]);
  await batch(ops); setTerm({ ...t, ...d }); toast("حُفظت الرسوم"); again();
}, { top: '<p class="mut sm">تنطبق الرسوم الجديدة على من يُوزَّع بعد الآن. من وُزِّع سابقاً يُعدَّل من صفحة أقساطه.</p>' });
const editAlerts = (t, again) => form("التنبيهات", ALERTS.map(([k, l]) => ({ k, l, t: "num", req: 1, v: { ...DEFAULTS.alerts, ...t.alerts }[k], half: 1 })), async v => { if (Object.values(v).some(n => n < 1)) return toast("أقل عدد هو 1", true), false; await upd("terms/" + t.id, { alerts: v }); setTerm({ ...t, alerts: v }); toast("حُفظت التنبيهات"); again(); }, { top: '<p class="mut sm">بعد كم مرة يظهر التنبيه للمشرف وللأهل؟</p>' });
const editQe = (t, again) => form("تقدير التسميع", ["a", "b", "c"].map((k, i) => ({ k, l: `${QG[k]}: حتى كم خطأ؟`, t: "num", req: 1, v: (t.qe || QE)[i] })), async v => { const L = [v.a, v.b, v.c]; if (L.some(n => !Number.isInteger(n)) || L[0] >= L[1] || L[1] >= L[2]) return toast("يجب أن يزيد عدد الأخطاء من تقدير إلى الذي بعده", true), false; await upd("terms/" + t.id, { qe: L }); setTerm({ ...t, qe: L }); toast("حُفظ التقدير"); again(); }, { top: '<p class="mut sm">ما زاد على ذلك تقديره «مقبول». يظهر التقدير للمشرف اقتراحاً، ويستطيع تغييره.</p>' });
page("term", "الفصل", async (r, [tid], ctx) => {
  const Q = list("sections", where("term", "==", tid)).then(l => l.sort(byName));
  const [t, secs, P, reg, cnts] = await Promise.all([get("terms/" + tid), Q, people(), get("settings/reg"), Q.then(l => Promise.all(l.map(s => list(`sections/${s.id}/st`).then(z => z.filter(x => x.on !== false)))))]), stu = P.filter(p => p.type === "stu");
  const inS = new Set(cnts.flat().map(x => x.num)), free = stu.filter(p => !inS.has(p.num) && !["منسحب", "احتياط"].includes(p.status)).sort(byName), ed = mgr() && t.st !== "closed";
  ctx.head(t.name, TST[t.st][0]);
  const A = { ...DEFAULTS.alerts, ...t.alerts }, setR = (id, ic, h, d) => `<button class="lr" id="${id}" ${ed ? "" : "disabled"}><span class="ic">${ICONS[ic]}</span><div class="gr"><b>${h}</b><small>${d}</small></div>${ed ? ICONS.chev : ""}</button>`;
  r.innerHTML = `<section class="hero"><div class="hh"><div><h2>${esc(t.name)}</h2><p><bdi>${dmy(t.from)}</bdi> إلى <bdi>${dmy(t.to)}</bdi></p></div><span class="tag hgt">${TST[t.st][0]}</span></div><div class="hs"><div><b>${inS.size}</b><span>طالب</span></div><div><b>${secs.length}</b><span>شعبة</span></div><div><b><bdi>${t.fee}</bdi></b><span>الرسوم (د.أ)</span></div></div></section>
  ${ed && free.length && secs.length ? `<div class="al warn"><span style="flex:1">${cnt(free.length, "طالب", "طالبان", "طلاب", "طالباً")} بلا شعبة</span><button class="btn s" id="as">توزيع</button></div>` : ""}
  <section class="card"><div class="bt"><h2>الشعب</h2>${ed ? '<button class="btn s" id="ns">شعبة جديدة</button>' : ""}</div>${secs.length ? secs.map((s, i) => { const n = cnts[i].length, full = s.cap && n >= s.cap; return `<div class="lr"><a class="gr" style="text-decoration:none;color:inherit" href="#sec/${s.id}"><b>${esc(s.name)}</b><small>${esc(s.supNames || "بلا مشرف")}${s.grades ? "، " + esc(s.grades) : ""}</small></a>${tag(s.cap ? `${n} من ${s.cap}` : n, full ? "bad" : "ok")}${ed ? `<button class="ib flat" data-s="${s.id}" aria-label="تعديل ${esc(s.name)}">${ICONS.edit}</button>` : ""}</div>`; }).join("") : empty("أضف شعب الفصل ومشرفيها.")}</section>
  <section class="card"><h2 class="gh">محتوى الفصل</h2>${row(`plan/${tid}`, "plan", "خطة الفصل", "القيمة والسورة لكل أسبوع")}${row(`hifz/${tid}`, "notes", "المطلوب من الحفظ", t.mem?.length ? `${cnt(t.mem.length, "سورة", "سورتان", "سور", "سورة").replace("واحد", "واحدة")} خلال الفصل` : "السور المطلوبة خلال الفصل")}${t.comps !== false ? row(`comps/${tid}`, "trophy", "المسابقات", "لكل النادي أو لشعبة") : ""}${t.honor !== false && t.st === "open" ? row("honor", "award", "لوحة الشرف", "المتميزون في كل شعبة") : ""}${row(`fees/${tid}`, "fees", "الأقساط", "المطلوب والمدفوع والمتبقي")}${t.st !== "draft" ? row(`supatt/${tid}`, "attendance", "حضور المشرفين", "التسجيل، والمشرف البديل") : ""}${row(`sups/${tid}`, "overview", "التزام المشرفين", "الحضور والمحاور وتسجيل الطلاب")}</section>
  <section class="card"><h2 class="gh">إعدادات الفصل</h2>${setR("ei", "cal", "المعلومات والمواعيد", t.hol?.length ? cnt(t.hol.length, "يوم عطلة", "يوما عطلة", "أيام عطلة", "يوم عطلة").replace("عطلة واحد", "عطلة واحد") : "لا عطل")}${setR("ef", "fund", "الرسوم والخصم", `${money(t.fee)}، ومهلة ${cnt(t.grace ?? 7, "يوم", "يومان", "أيام", "يوماً")}`)}${setR("ea", "warn", "التنبيهات", `غياب متتالٍ ${A.run}، غياب ${A.abs}، بعذر ${A.exc}، تأخر ${A.late}، مغادرة ${A.early}`)}${setR("eq", "award", "تقدير التسميع", (t.qe || QE).map((n, i) => `${QG["abc"[i]]} حتى ${n}`).join("، "))}${ed ? PARTS.map(([k, h, d]) => sw(k, t[k] !== false, h, d)).join("") : ""}${ed && t.st === "open" ? sw("reg", reg?.open !== false, "استقبال طلبات التسجيل", "إيقافه يغلق نموذج «تسجيل طالب» في صفحة الدخول") : ""}</section>
  ${mgr() && t.st === "draft" ? '<button class="btn" id="op">بدء الفصل</button><p class="mut sm">عند البدء ينتهي الفصل الجاري، وتظهر الشعب لمشرفيها وطلابها.</p>' : ""}${mgr() && t.st === "open" ? '<button class="btn soft redt" id="cl">إنهاء الفصل</button>' : ""}`;
  const staff = P.filter(p => p.type === "staff").sort(byName);
  const secForm = s => form(s ? "تعديل الشعبة" : "شعبة جديدة", [{ k: "name", l: "اسم الشعبة", req: 1, v: s?.name, max: 40 }, { k: "sup", l: "المشرف", t: "sel", v: s?.sups?.[0], o: [["", "يُحدَّد لاحقاً"], ...staff.map(p => [p.num, p.name])] }, { k: "as", l: "مساعد المشرف", t: "sel", v: (s?.staff || []).find(n => !s.sups.includes(n)), o: [["", "بلا مساعد"], ...staff.map(p => [p.num, p.name])] }, { k: "grades", l: "الصفوف", v: s?.grades, max: 60, half: 1 }, { k: "cap", l: "السعة", t: "num", v: s?.cap || "", half: 1, h: "للتنبيه فقط" }], async v => {
    if (v.sup && v.sup === v.as) return toast("اختر مساعداً غير المشرف", true), false;
    const nm = n => staff.find(p => p.num === n)?.name, sh = n => { const a = nm(n).split(/\s+/); return a.length > 1 ? a[0] + " " + a.at(-1) : a[0]; };
    const d = { name: v.name, grades: v.grades, cap: v.cap, sups: v.sup ? [v.sup] : [], staff: [v.sup, v.as].filter(Boolean), supNames: v.sup ? sh(v.sup) : "" };
    if (s) { await upd("sections/" + s.id, d); toast("حُفظت الشعبة"); return ctx.again(); }
    const id = uid(), full = { ...d, id, term: tid, sub: { num: "" }, days: [], link: "", open: t.st === "open" };
    delete full.id;
    await batch([["set", "sections/" + id, full], ["set", `sections/${id}/x/meets`, { m: {} }], ["set", `sections/${id}/x/tasks`, { t: {} }]]);
    toast("أُضيفت الشعبة"); await ctx.again(); schedule({ sec: { ...full, id }, term: t, x: { m: {} } }, ctx.again);
  }, s ? { del: "حذف الشعبة", onDel: async () => {
    const R = await list(`sections/${s.id}/st`), x = await get(`sections/${s.id}/x/meets`);
    if (R.length || Object.values(x?.m || {}).some(m => m.done)) return toast("في الشعبة طلاب أو سجلات. لا يمكن حذفها", true), false;
    if (!(await ask(`حذف شعبة «${s.name}»؟`, "حذف"))) return false;
    await batch([["del", `sections/${s.id}/x/meets`], ["del", `sections/${s.id}/x/tasks`], ["del", "sections/" + s.id]]); audit("حذف شعبة " + s.name); ctx.again();
  } } : {});
  if (ed) { $("#ei", r).onclick = () => editInfo(t, ctx.again); $("#ef", r).onclick = () => editFees(t, ctx.again); $("#ea", r).onclick = () => editAlerts(t, ctx.again); $("#eq", r).onclick = () => editQe(t, ctx.again); $$("[data-tg]", r).forEach(b => (b.onclick = () => busy(b, async () => { const v = b.getAttribute("aria-checked") !== "true"; if (b.dataset.tg === "reg") { await set("settings/reg", { open: v }); toast(v ? "فُتح التسجيل" : "أُغلق التسجيل"); return ctx.again(); } await upd("terms/" + tid, { [b.dataset.tg]: v }); setTerm({ ...t, [b.dataset.tg]: v }); toast(v ? "فُعّل في هذا الفصل" : "أُخفي من هذا الفصل"); ctx.again(); }))); $("#ns", r).onclick = () => secForm(); $$("[data-s]", r).forEach(b => (b.onclick = () => secForm(secs.find(s => s.id === b.dataset.s)))); }
  if ($("#as", r)) $("#as", r).onclick = () => sheet("توزيع الطلاب", `<div class="f"><label for="ts">إلى شعبة</label><select id="ts">${secs.map((s, i) => `<option value="${s.id}">${esc(s.name)} (${cnts[i].length})</option>`).join("")}</select></div><div class="bt mt"><b id="n">لم تحدد أحداً</b><button class="link" id="al">تحديد الكل</button></div>${free.map(p => `<label class="chk"><input type="checkbox" value="${p.num}"><span>${esc(p.name)}${p.grade ? ` <span class="mut sm">الصف ${esc(p.grade)}</span>` : ""}</span></label>`).join("")}<div class="row"><button class="btn" id="go">إضافة إلى الشعبة</button></div>`, (w, close) => {
    const C = () => $$("input:checked", w), up = () => ($("#n", w).textContent = C().length ? `حددت ${C().length}` : "لم تحدد أحداً");
    w.addEventListener("change", up);
    $("#al", w).onclick = () => { const a = $$("input[type=checkbox]", w), on = a.some(i => !i.checked); a.forEach(i => (i.checked = on)); up(); };
    $("#go", w).onclick = e => { const pick = C().map(i => i.value); if (!pick.length) return toast("حدد الطلاب أولاً", true); busy(e.currentTarget, async () => { const s = secs.find(x => x.id === $("#ts", w).value), i = secs.indexOf(s); if (s.cap && cnts[i].length + pick.length > s.cap && !(await ask(`يتجاوز العدد سعة «${s.name}» (${s.cap}). هل تتابع؟`, "متابعة", false))) return; await assign(t, s, free.filter(p => pick.includes(p.num))); close(); toast("تم التوزيع"); ctx.again(); }); };
  });
  if ($("#op", r)) $("#op", r).onclick = async e => {
    const b = e.currentTarget;
    if (!secs.length) return toast("أضف شعبة واحدة على الأقل", true);
    const cur = (await terms()).find(x => x.st === "open");
    if (!(await ask(cur ? `سينتهي «${cur.name}» ويبدأ «${t.name}». هل تتابع؟` : `بدء «${t.name}»؟`, "بدء الفصل", false))) return;
    busy(b, async () => {
      const ops = cur ? await closeOps(cur, P) : [], moved = new Set();
      secs.forEach((s, i) => { ops.push(["upd", "sections/" + s.id, { open: true }]); cnts[i].forEach(x => { moved.add(x.num); ops.push(["upd", "people/" + x.num, { sec: s.id }]); }); });
      ops.push(["upd", "terms/" + tid, { st: "open" }]);
      await batch(ops); audit("بدء الفصل " + t.name); location.reload();
    });
  };
  if ($("#cl", r)) $("#cl", r).onclick = async e => { const b = e.currentTarget; if (await ask("بعد الإنهاء يبقى الفصل للاطلاع فقط، وتبقى الأقساط المتأخرة على أصحابها. هل تتابع؟", "إنهاء الفصل")) busy(b, async () => { await batch([...(await closeOps(t, P)), ["upd", "terms/" + tid, { st: "closed" }]]); audit("إنهاء الفصل " + t.name); location.reload(); }); };
});
async function closeOps(t, P) {
  const S0 = await list("sections", where("term", "==", t.id)), ids = new Set(S0.map(s => s.id));
  return [["upd", "terms/" + t.id, { st: "closed" }], ...S0.map(s => ["upd", "sections/" + s.id, { open: false, sub: { num: "" } }]), ...P.filter(p => ids.has(p.sec)).map(p => ["upd", "people/" + p.num, { sec: "", prev: p.sec, ...(p.status === "مستجد" ? { status: "مستمر" } : {}) }])];
}
// إضافة طلاب إلى شعبة: سجلهم فيها، ورسوم الفصل عليهم
// ما سجّله في شعبته السابقة من الفصل نفسه، يُحفظ معه عند النقل: الحضور والمهام والملاحظات الظاهرة للأهل
async function carry(t, p, s, from) {
  const [F, sec] = await Promise.all([get(`sections/${from}/st/${p.num}`), get("sections/" + from)]);
  if (!F || sec?.term !== t.id || t.st !== "open") return { q: F?.q || {} };
  const z = F.out?.d || today(), [x, tk, nt] = await Promise.all([get(`sections/${from}/x/meets`), get(`sections/${from}/x/tasks`), list(`sections/${from}/notes`, where("num", "==", p.num))]), r = {}, m = {};
  for (const M of meetList(x, t.hol)) if (F.r?.[M.id]) { r[M.id] = F.r[M.id]; m[M.id] = [M.d, M.k]; }
  const kt = Object.entries(tk?.t || {}).map(([id, k]) => ({ id, ...k })).filter(k => k.due <= z && hisTask(k, F)).map(k => ({ n: k.n, ok: F.k?.[k.id] === "ok" })), bare = ({ s, n, sup, a, z }) => ({ s, n, sup, a, z });
  const prev = (F.prev || []).map(y => (y.s === s.id || y.s === from ? bare(y) : y));
  prev.push({ s: from, n: sec.name, sup: sec.supNames || "", a: F.in > t.from ? F.in : t.from, z, r, m, kt, nt: nt.filter(n => n.vis === "out").map(n => ({ t: n.t, by: n.byName || "", d: n.d })) });
  return { q: F.q || {}, prev };
}
export async function assign(t, s, L) {
  const have = new Set((await list("fees", where("term", "==", t.id))).map(f => f.num)), ops = [];
  for (const p of L) {
    const from = p.sec || p.prev; // يُنقل سجل الحفظ معه من شعبته السابقة
    const old = await get(`sections/${s.id}/st/${p.num}`), d = { num: p.num, name: p.name, grade: p.grade || "", phone: p.phone || "", on: true };
    const { q, prev } = from && from !== s.id ? await carry(t, p, s, from) : { q: {} }, more = { in: today(), ...(prev ? { prev } : {}) };
    ops.push(old ? ["upd", `sections/${s.id}/st/${p.num}`, { ...d, ...(old.on === false ? more : {}), out: deleteField(), q: { ...q, ...old.q } }] : ["set", `sections/${s.id}/st/${p.num}`, { ...d, ...more, r: {}, k: {}, q }]);
    if (t.st === "open") ops.push(["upd", "people/" + p.num, { sec: s.id }]);
    if (!have.has(p.num)) ops.push(["set", `fees/${t.id}_${p.num}`, { term: t.id, termName: t.name, num: p.num, name: p.name, base: t.fee, disc: { k: "amt", v: 0 }, dnote: "", net: t.fee, plan: [], due: addDays(t.from, t.grace ?? 7), paid: 0 }]);
  }
  await batch(ops);
}

// ---------- الأعضاء ----------
const newNum = type => runTransaction(db, async tx => {
  const R = ref("meta/nums"), d = (await tx.get(R)).data() || {}, k = type === "stu" ? "stu" : "staff", n = Math.max(d[k] || 0, type === "stu" ? 1000 : 0) + 1;
  if (k === "staff" && n > 999) throw new Error("full");
  tx.set(R, { [k]: n }, { merge: true });
  return String(n).padStart(4, "0");
});
export async function savePerson(num, type, v, old) {
  const key = await actKey(num, v.phone, v.dob, v.nid), nid = normId(v.nid), st = type === "stu";
  const pub = { num, name: v.name, type, phone: v.phone, p9: phone9(v.phone), status: v.status || (st ? "مستجد" : "مستمر"), ...(st ? { grade: v.grade || "" } : {}) };
  const prv = { dob: v.dob, idk: v.idk, nid, city: v.city || "", key, ...(st ? { school: v.school || "", who: v.who || "", phone2: v.phone2 || "" } : { spec: v.spec || "", job: v.job || "" }) };
  const ops = old ? [["upd", "people/" + num, pub], ["merge", "private/" + num, prv]] : [["set", "people/" + num, { ...pub, roles: [], sec: "", joined: today() }], ["set", "private/" + num, prv], ["set", "numbers/" + num, { gen: 0, on: false }]];
  if (old?.key && old.key !== key) ops.push(["del", "activations/" + old.key]);
  ops.push(["set", "activations/" + key, { num }]);
  if (old && st && old.sec) ops.push(["upd", `sections/${old.sec}/st/${num}`, { name: v.name, grade: v.grade || "", phone: v.phone }]);
  // الاسم مكتوب أيضاً على أقساطه
  if (old && mgr() && old.name !== undefined && old.name !== v.name) for (const f of await list("fees", where("num", "==", num)).catch(() => [])) ops.push(["upd", "fees/" + f.id, { name: v.name }]);
  await batch(ops);
}
const pf = (type, p = {}) => type === "stu"
  ? [{ k: "name", l: "الاسم الرباعي", req: 1, v: p.name, max: 80 }, { k: "dob", l: "تاريخ الميلاد", t: "dob", req: 1, v: p.dob }, { k: "idk", l: "نوع الوثيقة", t: "sel", req: 1, o: IDK, v: p.idk, half: 1 }, { k: "nid", l: "رقم الوثيقة", req: 1, t: "doc", v: p.nid, max: 20, half: 1 }, { k: "grade", l: "الصف", t: "sel", req: 1, o: [["", "اختر الصف"], ...GRADES], v: p.grade, half: 1 }, { k: "school", l: "المدرسة", v: p.school, req: 1, half: 1 }, { k: "city", l: "مكان السكن", v: p.city, req: 1 }, { k: "phone", l: "هاتف التواصل", t: "tel", req: 1, v: p.phone, half: 1 }, { k: "who", l: "الهاتف لمن؟", t: "sel", req: 1, o: ["الأب", "الأم", "الطالب", "غيرهم"], v: p.who, half: 1 }, { k: "phone2", l: "هاتف الطالب", t: "tel", v: p.phone2 }]
  : [{ k: "name", l: "الاسم الرباعي", req: 1, v: p.name, max: 80 }, { k: "dob", l: "تاريخ الميلاد", t: "dob", req: 1, v: p.dob }, { k: "idk", l: "نوع الوثيقة", t: "sel", req: 1, o: IDK, v: p.idk, half: 1 }, { k: "nid", l: "رقم الوثيقة", req: 1, t: "doc", v: p.nid, max: 20, half: 1 }, { k: "phone", l: "الهاتف", t: "tel", req: 1, v: p.phone }, { k: "city", l: "مكان السكن", v: p.city, half: 1 }, { k: "spec", l: "التخصص", v: p.spec, half: 1 }, { k: "job", l: "الوظيفة ومكانها", v: p.job }];
const okPerson = v => (normId(v.nid).length < 5 ? "تأكد من رقم الوثيقة" : v.phone.replace(/\D/g, "").length < 9 ? "تأكد من رقم الهاتف" : "");
let PT = "stu", PQ = "", PF = {};
const accT = p => (p.on ? tag("مفعّل", "ok") : tag("غير مفعّل", "warn"));
const waBtn = p => { const l = `${p.on ? "واتساب" : "إرسال رسالة التفعيل إلى"} ${p.name}`; return p.phone ? `<a class="ib flat" target="_blank" rel="noopener" ${p.on ? "" : `data-wa="${p.num}"`} title="${p.on ? "واتساب" : "إرسال رسالة التفعيل"}" aria-label="${esc(l)}" href="${esc(waLink(p.phone, p.on ? "السلام عليكم ورحمة الله\n" : waWelcome(p)))}">${ICONS.wa}</a>` : ""; };
page("people", "الأعضاء", async (r, _, ctx) => {
  const acc = seeAll() || has("reg"), main = !ctx.side, W = wide() && main;
  const [P0, SL, NL] = await Promise.all([people().then(l => l.sort(byName)), main && S.term ? list("sections", where("term", "==", S.term.id)).then(l => l.sort(byName)).catch(() => []) : [], main && acc ? list("numbers").catch(() => null) : null]), SN = Object.fromEntries(SL.map(s => [s.id, s.name])), on = NL && Object.fromEntries(NL.map(n => [n.id, !!n.on])), P = P0.map(p => ({ ...p, on: on?.[p.num] })), stu = PT === "stu", sent = p => (!p.on && p.wa ? `أُرسل ${dm(p.wa)}` : "");
  r.innerHTML = `${seg([["stu", "الطلاب"], ["staff", "المشرفون والإداريون"]], PT)}${mgr() || (has("reg") && stu) ? `<button class="btn" id="np">${stu ? "إضافة طالب" : "إضافة مشرف أو إداري"}</button>` : ""}<div class="fsr"><input id="q" type="search" placeholder="ابحث بالاسم أو الرقم" aria-label="بحث" value="${esc(PQ)}">${main ? `<button class="btn soft" id="ft">${ICONS.filter}فلتر</button>` : ""}</div><div class="card fch" id="fc" hidden></div><section class="card ${W ? "ct" : ""}" id="l"></section>`;
  const FL = [on && ["acc", "الحساب", [["on", "مفعّل"], ["off", "غير مفعّل"]], (p, v) => (v === "on") === !!p.on], ...(stu ? [["sec", "الشعبة", [...SL.map(s => [s.id, s.name]), ["none", "بلا شعبة"]], (p, v) => (v === "none" ? !SN[p.sec] : p.sec === v)], ["grade", "الصف", GRADES.filter(g => P.some(p => p.grade === g)).map(g => [g, g]), (p, v) => p.grade === v], ["st", "الحالة", STATUS.map(x => [x, x]), (p, v) => p.status === v]] : [["role", "الدور", [["sup", "مشرف بلا دور إداري"], ...Object.entries(ROLES).map(([k, x]) => [k, x[0]])], (p, v) => (v === "sup" ? !p.roles?.length : p.roles?.includes(v))]])].filter(Boolean);
  const draw = () => {
    const act = main ? FL.filter(f => PF[f[0]] && f[2].some(o => o[0] === PF[f[0]])) : [], l = P.filter(p => p.type === PT && act.every(f => f[3](p, PF[f[0]])) && (!PQ || p.name.includes(PQ) || p.num.includes(PQ))), c = $("#fc", r);
    c.hidden = !act.length; if (act.length) c.innerHTML = `<span class="gr">${act.map(f => esc(f[2].find(o => o[0] === PF[f[0]])[1])).join("، ")} <b>(<bdi>${l.length}</bdi>)</b></span><button class="link" id="fx">إلغاء الفلتر</button>`;
    if (act.length) $("#fx", c).onclick = () => { PF = {}; draw(); };
    if (W && l.length) table($("#l", r), "people-" + PT, [["name", "الاسم", p => p.name], ["num", "الرقم", p => +p.num, p => `<bdi>${p.num}</bdi>`], stu ? ["grade", "الصف", p => GRADES.indexOf(p.grade), p => esc(p.grade || "—")] : ["role", "الدور", p => (p.roles || []).map(x => ROLES[x]?.[0]).join("، ") || "مشرف"], ...(stu ? [["sec", "الشعبة", p => SN[p.sec] || "بلا شعبة"]] : []), ["phone", "الهاتف", p => p.phone, p => `<bdi>${esc(p.phone)}</bdi>`], ...(stu ? [["st", "الحالة", p => STATUS.indexOf(p.status), p => stTag(p.status)]] : []), ...(on ? [["acc", "الحساب", p => (p.on ? 1 : p.wa ? 0.5 : 0), p => `<span class="acc">${accT(p)}${sent(p) ? `<small>${sent(p)}</small>` : ""}${waBtn(p)}</span>`]] : [])], l, p => "person/" + p.num);
    else $("#l", r).innerHTML = l.length ? l.map(p => { const x = `<div class="gr"><b>${esc(p.name)}</b><small><bdi>${p.num}</bdi>${p.grade ? "، الصف " + esc(p.grade) : ""}${p.roles?.length ? "، " + p.roles.map(x => ROLES[x]?.[0]).join("، ") : ""}${sent(p) ? "، " + sent(p) : ""}</small></div>${on && ["مستجد", "مستمر"].includes(p.status) ? accT(p) : stTag(p.status)}`; return on ? `<div class="cr"><a href="#person/${p.num}">${x}</a>${waBtn(p)}</div>` : `<a class="lr" href="#person/${p.num}">${x}${ICONS.chev}</a>`; }).join("") : empty("لا توجد نتائج.");
  };
  draw();
  // يُحفظ يوم فتح رسالة التفعيل، حتى لا تُرسل مرتين
  $("#l", r).addEventListener("click", e => { const a = e.target.closest("[data-wa]"), p = a && P.find(x => x.num === a.dataset.wa); if (p && (mgr() || (has("reg") && p.type === "stu"))) { p.wa = today(); upd("people/" + p.num, { wa: p.wa }).catch(() => {}); setTimeout(draw, 400); } });
  $("#q", r).oninput = e => { PQ = e.target.value.trim(); draw(); };
  $$("[data-seg]", r).forEach(b => (b.onclick = () => { PT = b.dataset.seg; PF = PF.acc ? { acc: PF.acc } : {}; ctx.again(); }));
  if (ctx.side) $("#np", r)?.remove();
  if ($("#ft", r)) $("#ft", r).onclick = () => form("فلتر", FL.map(([k, l, o]) => ({ k, l, t: "sel", opt: false, v: PF[k] || "", o: [["", "الكل"], ...o] })), async v => { PF = Object.fromEntries(Object.entries(v).filter(x => x[1])); draw(); }, { ok: "عرض" });
  if ($("#np", r)) $("#np", r).onclick = () => form(PT === "stu" ? "طالب جديد" : "مشرف أو إداري جديد", pf(PT), async v => { const b = okPerson(v); if (b) return toast(b, true), false; const num = await newNum(PT); await savePerson(num, PT, v); toast(`أُضيف برقم ${num}`); go("person/" + num); });
});
page("person", "ملف العضو", async (r, [num], ctx) => {
  const full = seeAll() || has("reg"), PP = get("people/" + num);
  const [p, q, n, F, sib, cur] = await Promise.all([PP, full ? get("private/" + num) : null, get("numbers/" + num), seeAll() || has("finance") ? list("fees", where("num", "==", num)).catch(() => []) : [], PP.then(p => (p.type === "stu" ? sibs(p) : [])),
    PP.then(p => (p.sec && seeAll() ? Promise.all([get(`sections/${p.sec}/st/${num}`), get("sections/" + p.sec), get(`sections/${p.sec}/x/meets`)]) : null))]), stu = p.type === "stu", ed = mgr() || (has("reg") && stu);
  ctx.head(p.name, `الرقم ${num}`);
  const kv = (a, b) => (b ? `<li><div class="gr mut">${a}</div><b class="b"><bdi>${esc(b)}</bdi></b></li>` : "");
  r.innerHTML = `<section class="card"><div class="bt"><h2>${stu ? "طالب" : (p.roles || []).map(x => ROLES[x]?.[0]).join("، ") || "مشرف"}</h2>${stTag(p.status)}</div><ul class="ls">${kv("الصف", p.grade)}${kv("المدرسة", q?.school)}${kv("تاريخ الميلاد", q?.dob && dmy(q.dob))}${kv(q?.idk || "رقم الوثيقة", q?.nid)}${kv("السكن", q?.city)}${kv("هاتف التواصل" + (q?.who ? ` (${q.who})` : ""), p.phone)}${kv("هاتف الطالب", q?.phone2)}${kv("التخصص", q?.spec)}${kv("الوظيفة", q?.job)}${kv("تاريخ التسجيل", p.joined && dmy(p.joined))}${kv("الحساب", n?.on ? "مفعّل" : `غير مفعّل${p.wa ? `، أُرسلت الرسالة ${dm(p.wa)}` : ""}`)}</ul>
  <div class="row"><a class="btn soft" href="tel:${esc(p.phone)}">${ICONS.phone}اتصال</a>${n?.on ? `<a class="btn soft" target="_blank" rel="noopener" href="${esc(waLink(p.phone, "السلام عليكم ورحمة الله\n"))}">${ICONS.wa}واتساب</a>` : `<a class="btn soft" target="_blank" rel="noopener" id="wn" href="${esc(waLink(p.phone, waWelcome(p)))}">${ICONS.wa}رسالة التفعيل</a>`}</div>${ed ? '<div class="row"><button class="btn" id="ed">تعديل البيانات</button></div>' : ""}</section>
  ${sib.length ? `<section class="card"><h2>إخوته في النادي</h2>${sib.map(x => `<a class="lr" href="#person/${x.num}"><div class="gr"><b>${esc(x.name)}</b></div>${ICONS.chev}</a>`).join("")}</section>` : ""}
  ${p.sec && seeAll() ? `<a class="btn soft" href="#stu/${p.sec}/${num}">حضوره وملاحظاته</a>` : ""}${cur?.[0] ? stintsCard(cur[0], cur[1], meetList(cur[2], S.term?.hol)) : ""}${F.length ? `<section class="card"><h2>الأقساط</h2>${F.map(f => `<a class="lr" href="#fee/${f.id}"><div class="gr"><b>${esc(f.termName)}</b><small>دفع ${money(f.paid)} من ${money(f.net)}</small></div>${ICONS.chev}</a>`).join("")}</section>` : ""}
  ${mgr() ? `<section class="card"><h2>إدارة الحساب</h2>${stu ? '<button class="lr" id="stt"><div class="gr"><b>تغيير الحالة</b><small>مستمر، منقطع، منسحب، احتياط</small></div></button>' : ""}${p.sec ? '<button class="lr" id="mv"><div class="gr"><b>نقل أو إخراج من الشعبة</b><small>ينتقل معه حضوره وحفظه، ويبقى سجل كل شعبة</small></div></button>' : ""}${n?.on ? '<button class="lr" id="rs"><div class="gr"><b>إعادة تعيين كلمة السر</b><small>يفعّل حسابه من جديد ببياناته</small></div></button>' : ""}</section>` : ""}`;
  if ($("#wn", r) && ed) $("#wn", r).addEventListener("click", () => upd("people/" + num, { wa: today() }).catch(() => {}));
  if (ed) $("#ed", r).onclick = () => form("تعديل البيانات", pf(p.type, { ...p, ...q }), async v => { const b = okPerson(v); if (b) return toast(b, true), false; await savePerson(num, p.type, { ...v, status: p.status }, { ...q, sec: p.sec, name: p.name }); toast("حُفظ التعديل"); ctx.again(); });
  if ($("#stt", r)) $("#stt", r).onclick = () => form("حالة الطالب", [{ k: "s", l: "الحالة", t: "sel", req: 1, o: STATUS, v: p.status }], async v => {
    const out = ["منسحب", "احتياط"].includes(v.s) && p.sec, ops = [["upd", "people/" + num, { status: v.s, ...(v.s === "منسحب" ? { left: today() } : {}), ...(out ? { sec: "", prev: p.sec } : {}) }]];
    if (out) ops.push(["upd", `sections/${p.sec}/st/${num}`, { on: false, phone: "", out: { d: today(), st: v.s } }]);
    await batch(ops); toast(v.s === "منسحب" ? "حُفظت الحالة. راجع أقساطه" : "حُفظت الحالة"); ctx.again();
  });
  if ($("#mv", r)) $("#mv", r).onclick = async () => { const L = (await list("sections", where("term", "==", S.term.id))).sort(byName); form("نقل الطالب", [{ k: "s", l: "الشعبة", t: "sel", req: 0, v: p.sec, o: [["", "بلا شعبة"], ...L.map(s => [s.id, s.name])] }], async v => { if (v.s === p.sec) return; const old = await get(`sections/${p.sec}/st/${num}`); await batch([...(old ? [["upd", `sections/${p.sec}/st/${num}`, { on: false, phone: "", out: { d: today(), to: v.s, n: L.find(s => s.id === v.s)?.name || "" } }]] : []), ["upd", "people/" + num, { sec: v.s, prev: p.sec }]]); if (v.s) await assign(S.term, L.find(s => s.id === v.s), [p]); toast("تم النقل"); ctx.again(); }); };
  if ($("#rs", r)) $("#rs", r).onclick = async e => { const b = e.currentTarget; if (await ask("سيُلغى دخوله الحالي، ويفعّل حسابه من جديد ببياناته. هل تتابع؟", "إعادة التعيين")) busy(b, async () => { const u = await list("users", where("num", "==", num)); await batch([["upd", "numbers/" + num, { gen: increment(1), on: false }], ...u.map(x => ["del", "users/" + x.id])]); audit("إعادة تعيين حساب " + num); toast("تمت إعادة التعيين"); ctx.again(); }); };
});
export const sibs = async p => (p?.phone ? (await list("people", where("p9", "==", phone9(p.phone)))).filter(x => x.type === "stu" && x.num !== p.num) : []);
const site = () => location.origin + location.pathname.replace(/index\.html$/, "");
export const waWelcome = p => p.type === "staff"
  ? `السلام عليكم ورحمة الله\nأهلاً بك في نادي لقمان التربوي.\nرقمك في نادي لقمان التربوي: ${p.num}\nلتفعيل حسابك:\n1. افتح الرابط: ${site()}\n2. اضغط «فعّل حسابك».\n3. أدخل رقمك وهاتفك وتاريخ ميلادك ورقم وثيقتك، ثم اختر كلمة سر.`
  : `السلام عليكم ورحمة الله\nأهلاً بكم في نادي لقمان التربوي.\nرقم ${p.name.split(" ")[0]} في نادي لقمان التربوي: ${p.num}\nلتفعيل الحساب:\n1. افتحوا الرابط: ${site()}\n2. اضغطوا «فعّل حسابك».\n3. أدخلوا الرقم وهاتف التواصل وتاريخ الميلاد ورقم الوثيقة، ثم اختاروا كلمة سر.\nالحساب نفسه للطالب وأهله.`;

// ---------- الطلبات ----------
let AF = "new";
page("apps", "طلبات التسجيل", async (r, _, ctx) => {
  const A = (await list("apps")).sort((a, b) => (b.at?.seconds || 0) - (a.at?.seconds || 0)), L = A.filter(a => a.st === AF), ed = mgr() || has("reg"), P = L.length ? (await Promise.all([...Array(Math.ceil(L.length / 30)).keys()].flatMap(i => { const c = L.slice(i * 30, i * 30 + 30), u = f => [...new Set(c.map(f))]; return [list("people", where("name", "in", u(a => a.name))), list("people", where("p9", "in", u(a => phone9(a.phone))))]; }))).flat().filter((p, i, a) => a.findIndex(x => x.num === p.num) === i) : [];
  r.innerHTML = seg([["new", `جديدة (${A.filter(a => a.st === "new").length})`], ["wait", "الاحتياط"], ["no", "المرفوضة"]], AF) + (L.length ? L.map(a => { const dup = P.find(p => p.name === a.name), sib = P.filter(p => p.type === "stu" && p.p9 === phone9(a.phone)); return `<section class="card"><h2>${esc(a.name)}</h2>${dup ? `<div class="al warn mt">يوجد عضو بالاسم نفسه، رقمه <bdi>${dup.num}</bdi></div>` : ""}<ul class="ls">${[["الصف", a.grade], ["المدرسة", a.school], ["تاريخ الميلاد", dmy(a.dob)], [a.idk, a.nid], ["السكن", a.city], [`هاتف ${a.who}`, a.phone], ["هاتف الطالب", a.phone2], ["إخوته", sib.map(s => s.name).join("، ")]].filter(x => x[1]).map(x => `<li><div class="gr mut">${esc(x[0])}</div><b class="b"><bdi>${esc(x[1])}</bdi></b></li>`).join("")}</ul>${ed ? `<div class="row">${AF !== "no" ? `<button class="btn soft redt" data-a="no|${a.id}">رفض</button>` : ""}${AF === "new" ? `<button class="btn soft" data-a="wait|${a.id}">احتياط</button>` : ""}<button class="btn" data-a="ok|${a.id}">قبول</button></div>` : ""}</section>`; }).join("") : `<div class="card">${empty(AF === "new" ? "لا توجد طلبات جديدة." : "القائمة فارغة.")}</div>`);
  $$("[data-seg]", r).forEach(b => (b.onclick = () => { AF = b.dataset.seg; ctx.again(); }));
  $$("[data-a]", r).forEach(b => (b.onclick = async () => {
    const [k, id] = b.dataset.a.split("|"), a = A.find(x => x.id === id);
    if (k === "no" && !(await ask(`رفض طلب ${a.name}؟`, "رفض"))) return;
    busy(b, async () => {
      if (k !== "ok") { await batch([["upd", "apps/" + id, { st: k }], ["set", "appStatus/" + a.key, { st: k, at: serverTimestamp() }]]); toast(k === "wait" ? "نُقل إلى الاحتياط" : "رُفض الطلب"); return ctx.again(); }
      const num = await newNum("stu");
      await savePerson(num, "stu", a);
      await batch([["del", "apps/" + id], ["set", "appStatus/" + a.key, { st: "ok", num, at: serverTimestamp() }]]);
      toast(`قُبل برقم ${num}`);
      sheet("قُبل الطالب", `<p>رقم ${esc(a.name)} في نادي لقمان التربوي:</p><p class="big"><bdi>${num}</bdi></p><div class="row"><a class="btn" target="_blank" rel="noopener" href="${esc(waLink(a.phone, waWelcome({ name: a.name, num })))}">${ICONS.wa}إرساله للأهل</a></div>`);
      const keep = $(".mdl"); await ctx.again(); if (keep && !keep.isConnected) document.body.append(keep);
    });
  }));
});
page("msgs", "ملاحظات الأهل", async (r, _, ctx) => {
  const M = await list("msgs", orderBy("at", "desc"), limit(100));
  r.innerHTML = `<section class="card">${M.length ? `<ul class="ls">${M.map(m => msgRow(m, mgr())).join("")}</ul>` : empty("لا توجد ملاحظات.")}</section>`;
  bindReply(r, M, "msgs", ctx);
  if (mgr()) M.filter(m => !m.seen).forEach(m => upd("msgs/" + m.id, { seen: true }).catch(() => {}));
});

// ---------- متابعة المشرفين ----------
export async function supStats(term, P) {
  const secs = await list("sections", where("term", "==", term.id)), t = today(), out = {};
  const X = await Promise.all(secs.map(s => Promise.all([get(`sections/${s.id}/x/meets`), get(`sections/${s.id}/x/run`).catch(() => null), Promise.all((s.staff || []).map(n => get(`staffAtt/${term.id}_${n}`)))])));
  for (const [i, s] of secs.entries()) {
    const [x, run, att] = X[i], M = meetList(x, term.hol).filter(m => !m.off && m.d < t), rr = runRate(M, run);
    (s.staff || []).forEach((n, i) => { const o = (out[n] ||= { num: n, name: P?.find(p => p.num === n)?.name || S.me.name, secs: [], n: 0, tp: 0, done: 0, on: 0, came: 0, reg: 0, late: 0, rn: 0, rk: 0 }); o.secs.push(s.name); o.rn += rr.n; o.rk += rr.ok; for (const m of M) { o.n++; if (m.tp?.length) o.tp++; if (m.done) o.done++; if (m.done && m.savedOn && m.savedOn <= addDays(m.d, 1)) o.on++; const a = att[i]?.r?.[`${s.id}_${m.id}`]; if (a) { o.reg++; if ("pl".includes(a)) o.came++; if (a === "l") o.late++; } } });
  }
  return Object.values(out);
}
export const supCard = o => { const b = (l, a, n) => `<div class="mt"><div class="bt"><span>${l}</span><b><bdi>${n ? Math.round((a / n) * 100) + "%" : "—"}</bdi></b></div><div class="bar"><i style="width:${n ? (a / n) * 100 : 0}%"></i></div></div>`; return `<section class="card"><h2>${esc(o.name)}</h2><p class="mut sm">${esc(o.secs.join("، "))}، ${cnt(o.n, "لقاء مضى", "لقاءان مضيا", "لقاءات مضت", "لقاءً مضى")}</p>${b("حضور المشرف", o.came, o.reg)}${b("كتابة المحاور", o.tp, o.n)}${b("تنفيذ المحاور", o.rk || 0, o.rn || 0)}${b("تسجيل حضور الطلاب", o.done, o.n)}${o.late ? `<p class="mut sm mt">تأخر ${o.late === 1 ? "مرة" : o.late === 2 ? "مرتين" : o.late + " مرات"}</p>` : ""}</section>`; };
page("sups", "التزام المشرفين", async (r, [tid], ctx) => {
  const T = tid ? await get("terms/" + tid) : S.term;
  if (T) ctx.head("التزام المشرفين", T.name);
  if (!T) { r.innerHTML = `<div class="card">${empty("لا يوجد فصل جارٍ.")}</div>`; return; }
  const secs = await list("sections", where("term", "==", T.id)), P = (await Promise.all([...new Set(secs.flatMap(s => s.staff || []))].map(n => get("people/" + n)))).filter(Boolean), L = await supStats(T, P);
  r.innerHTML = `<a class="btn soft" href="#supatt/${T.id}">${ICONS.attendance}حضور المشرفين</a>${L.length ? L.map(supCard).join("") : `<div class="card">${empty("لم يُعيَّن مشرفون بعد.")}</div>`}`;
});

page("comps", "المسابقات", async (r, [tid, sid], ctx) => { if (isStu()) return compsTab(r, ctx); const t = tid ? await get("terms/" + tid) : S.term; if (!t) return compsTab(r, ctx, null); ctx.head("المسابقات", sid ? (await get("sections/" + sid)).name : t.name); return compsTab(r, ctx, t, sid); });
// ---------- النظام ----------
page("roles", "الأدوار", async (r, _, ctx) => {
  const P = (await people()).filter(p => p.type === "staff").sort(byName);
  r.innerHTML = `<section class="card">${P.map(p => `<button class="lr" data-p="${p.num}"><div class="gr"><b>${esc(p.name)}</b><small>${(p.roles || []).map(x => ROLES[x]?.[0]).join("، ") || "بلا أدوار إدارية"}</small></div>${ICONS.chev}</button>`).join("")}</section><p class="mut sm">الإشراف على شعبة يُحدَّد من صفحة الشعبة، ويمكن جمعه مع أي دور.</p>`;
  $$("[data-p]", r).forEach(b => (b.onclick = () => { const p = P.find(x => x.num === b.dataset.p); form(p.name, Object.entries(ROLES).map(([k, x]) => ({ k, l: `${x[0]}: ${x[1]}`, t: "chk", v: p.roles?.includes(k) })), async v => { const R = Object.keys(ROLES).filter(k => v[k]); if (p.num === S.num && !R.includes("admin")) return toast("لا يمكنك إزالة دور مدير النظام عن نفسك", true), false; await upd("people/" + p.num, { roles: R }); audit(`أدوار ${p.name}: ${R.map(k => ROLES[k][0]).join("، ") || "بلا"}`); toast("حُفظت الأدوار"); ctx.again(); }); }));
});
page("audit", "سجل العمليات", async r => { const L = await list("audit", orderBy("at", "desc"), limit(100)); r.innerHTML = `<section class="card">${L.length ? `<ul class="ls">${L.map(x => `<li><div class="gr">${esc(x.t)}<small>${esc(x.name)}، ${stamp(x.at)}</small></div></li>`).join("")}</ul>` : empty("السجل فارغ.")}</section>`; });

// نسخة كاملة في ملف واحد على جهاز المدير
page("backup", "النسخ الاحتياطي", async r => {
  let last = ""; try { last = localStorage.getItem("lq_bk") || ""; } catch {}
  r.innerHTML = `<section class="card"><h2>نسخة كاملة</h2><p>ملف واحد فيه الأعضاء والفصول والحضور والمالية. احفظه في مكان خاص، ففيه بيانات الطلاب.</p>${last ? `<p class="mut sm mt">آخر نسخة من هذا الجهاز: <bdi>${dmy(last)}</bdi></p>` : ""}<button class="btn mt" id="b">تنزيل النسخة</button></section><section class="card"><h2>استعادة نسخة</h2><p>تُعيد بيانات الملف كما كانت يوم حفظه. ما أُضيف بعد ذلك اليوم يبقى، وما تغيّر يعود إلى حاله القديم.</p><div class="mt">${fileIn("rf", ".json,application/json", "اختيار ملف النسخة")}</div><button class="btn soft redt mt" id="rb">استعادة</button></section>`;
  $("#rb", r).onclick = async e => {
    const b = e.currentTarget, f = $("#rf", r).files[0];
    if (!f) return toast("اختر ملف النسخة أولاً", true);
    let j; try { j = JSON.parse(await f.text()); } catch {}
    const L = Object.entries(j?.data || {});
    if (!L.length || !j.data["people/" + S.num]?.roles?.includes("admin")) return toast("هذا الملف ليس نسخة صحيحة من نادي لقمان التربوي", true);
    if (!(await ask(`استعادة ${L.length} سجلاً من نسخة ${dmy(j.at.slice(0, 10))}؟ لا يمكن التراجع عن ذلك.`, "استعادة"))) return;
    busy(b, async () => { const back = v => (v && typeof v === "object" ? (Array.isArray(v) ? v.map(back) : "seconds" in v ? new Timestamp(v.seconds, v.nanoseconds || 0) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, back(x)]))) : v), fid = {};
      // سجلات المشرفين لا تُكتب إلا بسبب، والسبب هنا هو الاستعادة. وسجلات التصحيح نفسها لا تُعدَّل
      for (const [k] of L) { const s = k.match(/^sections\/([^/]+)\/(st|x)\//)?.[1]; if (s && !fid[s]) fid[s] = (await add(`sections/${s}/fix`, { k: "", ref: "", t: "", why: `استعادة نسخة ${dmy(j.at.slice(0, 10))}`, by: S.num, n: S.me.name, d: today(), at: serverTimestamp() })).id; }
      await batch(L.filter(([k]) => !/^sections\/[^/]+\/fix\//.test(k)).map(([k, v]) => { const s = k.match(/^sections\/([^/]+)\/(st\/|x\/(run|shoot)$)/)?.[1]; return ["set", k, { ...back(v), ...(s ? { fix: fid[s] } : {}) }]; })); audit("استعادة نسخة " + j.at.slice(0, 10)); toast(`استُعيد ${L.length} سجلاً`); setTimeout(() => location.reload(), 900); });
  };
  $("#b", r).onclick = e => busy(e.currentTarget, async () => {
    const out = {}, take = async c => { for (const { id, ...d } of await list(c)) out[`${c}/${id}`] = d; };
    for (const c of ["settings", "meta", "reqs", "people", "private", "numbers", "activations", "users", "apps", "terms", "sections", "msgs", "staffAtt", "fees", "pays", "fund", "ann", "audit", "appStatus", "plans", "comps", "acts"]) await take(c);
    for (const k of Object.keys(out).filter(k => /^sections\/[^/]+$/.test(k))) for (const c of ["x", "st", "fix", "notes", "msgs", "ann", "comps"]) await take(`${k}/${c}`);
    for (const k of Object.keys(out).filter(k => /(^|\/)comps\/[^/]+$/.test(k))) for (const c of ["fills", "rates", "flags", "joins", "pts", "rank", "mine", "priv", "log"]) await take(`${k}/${c}`);
    for (const k of Object.keys(out).filter(k => /^acts\/[^/]+$/.test(k))) await take(`${k}/reg`);
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ at: new Date().toISOString(), data: out })], { type: "application/json" })); a.download = `luqman-backup-${today()}.json`; a.click();
    try { localStorage.setItem("lq_bk", today()); } catch {}
    toast(`حُفظت ${Object.keys(out).length} سجل`);
  });
});
