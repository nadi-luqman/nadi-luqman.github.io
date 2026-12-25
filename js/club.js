// الأنشطة، والمسابقات، ولوحة الشرف
import { audit, batch, del, get, increment, list, newRef, serverTimestamp, set, upd, where } from "./fb.js";
import { ICONS } from "./icons.js";
import { go, page } from "./nav.js";
import { S, canLead, has, isStu, mgr, seeAll } from "./state.js";
import { $, $$, D, addDays, byName, cnt, dayN, dm, dmy, esc, meetList, money, span, stats, today, waLink } from "./util.js";
import { ask, busy, check, empty, field, form, seg, sheet, tag, toast } from "./ui.js";
import { dayBox, taskList } from "./student.js";
import { can, loadSec, mySections, roster } from "./sec.js";
import { shrink } from "./image.js";
const fin = () => has("finance"), first = n => n.split(" ")[0];
const termSecs = async () => (S.term ? (await list("sections", where("term", "==", S.term.id))).sort(byName) : []);
// الشعب التي يراها الحساب: الطالب شعبته، والمشرف شعبه، والإدارة كلها
const scope = async () => (isStu() ? (S.me.sec ? [await get("sections/" + S.me.sec)] : []) : seeAll() ? termSecs() : canLead() && !(await mySections()).length ? [] : mySections());
let TAB = "acts";
page("club", "الأنشطة", async (r, [tab], ctx) => {
  TAB = tab || TAB;
  ctx.head({ acts: "الأنشطة", comps: "المسابقات", honor: "لوحة الشرف" }[TAB]);
  r.innerHTML = seg([["acts", "الأنشطة"], ["comps", "المسابقات"], ["honor", "لوحة الشرف"]], TAB) + '<div id="b" class="gap" style="gap:14px"></div>';
  $$("[data-seg]", r).forEach(b => (b.onclick = () => { TAB = b.dataset.seg; history.replaceState(null, "", "#club/" + TAB); ctx.again(); }));
  await { acts, comps, honor }[TAB]($("#b", r), ctx);
});

// ---------- الأنشطة ----------
const AST = { open: ["التسجيل مفتوح", "ok"], shut: ["أُغلق التسجيل", ""], done: ["انتهى", ""], off: ["ملغى", "warn"] };
const full = a => a.cap && a.n >= a.cap;
const live = a => a.st === "open" && today() <= a.close;
const aTag = a => (a.st === "open" && today() > a.close ? AST.shut : a.st === "open" && full(a) ? ["اكتملت المقاعد", "warn"] : AST[a.st]);
const seats = a => (a.cap ? `المقاعد ${a.n} من ${a.cap}` : cnt(a.n, "مسجّل", "مسجّلان", "مسجّلين", "مسجّلاً"));
const actLink = a => `<a class="card" style="display:block;color:inherit;text-decoration:none" href="#act/${a.id}">${a.img ? `<img class="ai" src="${esc(a.img)}" alt="">` : ""}<div class="mr">${dayBox(a)}<div><h2>${esc(a.t)}</h2><div class="mut sm">${[a.place && esc(a.place), a.fee ? money(a.fee) : "مجاني", seats(a)].filter(Boolean).join("، ")}</div></div></div><div class="mt">${tag(...aTag(a))}</div></a>`;
async function acts(b, ctx) {
  const L = (await list("acts")).sort((x, y) => x.d.localeCompare(y.d)), t = today(), up = L.filter(a => a.d >= t && a.st !== "done"), old = L.filter(a => !up.includes(a)).reverse();
  b.innerHTML = `${mgr() ? '<button class="btn" id="n">نشاط جديد</button>' : ""}${up.map(actLink).join("") || `<div class="card">${empty("لا توجد أنشطة قادمة.")}</div>`}${old.length ? `<h2 class="h2">الأنشطة السابقة</h2>${old.map(actLink).join("")}` : ""}`;
  if (mgr()) $("#n", b).onclick = () => actForm(null, ctx);
}
function actForm(a, ctx) {
  const s = form(a ? "تعديل النشاط" : "نشاط جديد", [
    { k: "t", l: "اسم النشاط", req: 1, v: a?.t, max: 80 }, { k: "b", l: "التفاصيل", t: "area", rows: 4, max: 1500, v: a?.b, ph: "البرنامج، وما يُحضره الطالب" },
    { k: "d", l: "التاريخ", t: "date", req: 1, v: a?.d }, { k: "f", l: "من", t: "time", req: 1, v: a?.f || "10:00", half: 1 }, { k: "e", l: "إلى", t: "time", req: 1, v: a?.e || "13:00", half: 1 }, { k: "place", l: "المكان", v: a?.place, max: 80 },
    { k: "fee", l: "الرسوم (د.أ)", t: "num", v: a?.fee ?? 0, half: 1, h: "صفر يعني مجاني" }, { k: "cap", l: "عدد المقاعد", t: "num", v: a?.cap ?? 0, half: 1, h: "صفر يعني بلا حد" }, { k: "close", l: "آخر يوم للتسجيل", t: "date", req: 1, v: a?.close },
  ], async (v, w) => {
    if (v.e <= v.f) return toast("وقت النهاية يجب أن يكون بعد البداية", true), false;
    if (v.close > v.d) return toast("آخر يوم للتسجيل يجب ألا يتجاوز يوم النشاط", true), false;
    if (a && v.cap && v.cap < a.n) return toast(`المسجّلون ${a.n}. لا يمكن أن تكون المقاعد أقل`, true), false;
    const f = $("#im", w).files[0], d = { ...v, cap: Math.floor(v.cap), z: D(v.close).setHours(23, 59, 59), img: f ? await shrink(f) : $("#rmi", w)?.checked ? "" : a?.img || "" };
    if (a) await upd("acts/" + a.id, d); else await set("acts/" + newRef("acts").id, { ...d, st: "open", n: 0, by: S.num });
    toast(a ? "حُفظ التعديل" : "نُشر النشاط"); ctx.again();
  }, { ok: a ? "حفظ" : "نشر" });
  $(".fs", s.w).insertAdjacentHTML("beforeend", `<div class="f"><label for="im">صورة الإعلان <i class="opt">اختياري</i></label><input id="im" type="file" accept="image/*"><small>صور عامة فقط، بلا صور للطلاب.</small>${a?.img ? '<label class="chk"><input type="checkbox" id="rmi"><span>إزالة الصورة الحالية</span></label>' : ""}</div>`);
}
const RST = { ok: ["مسجّل", "ok"], wait: ["احتياط", "warn"], out: ["منسحب", ""] };
page("act", "النشاط", async (r, [id], ctx) => {
  const a = await get("acts/" + id);
  if (!a) { r.innerHTML = `<div class="card">${empty("لم يعد هذا النشاط موجوداً.")}</div>`; return; }
  ctx.head(a.t, `${dayN(a.d)} ${dmy(a.d)}`);
  const path = `acts/${id}/reg/${S.num}`, me = isStu() ? await get(path) : null, on = me && me.st !== "out";
  const stars = n => `<div class="str" role="radiogroup" aria-label="التقييم">${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="${i === n}" aria-label="${i} من 5" data-r="${i}" class="${i <= n ? "on" : ""}">${ICONS.star}</button>`).join("")}</div>`;
  let h = `<section class="card">${a.img ? `<img class="ai" src="${esc(a.img)}" alt="">` : ""}<div class="bt"><h2>${esc(a.t)}</h2>${tag(...aTag(a))}</div>${a.b ? `<p class="mt" style="white-space:pre-line">${esc(a.b)}</p>` : ""}<ul class="ls">${[["الموعد", `${dayN(a.d)} <bdi>${dm(a.d)}</bdi>، ${span(a.f, a.e)}`], ["المكان", esc(a.place)], ["الرسوم", a.fee ? money(a.fee) : "مجاني"], ["المقاعد", a.cap ? `${a.n} من ${a.cap}` : "بلا حد"], ["آخر يوم للتسجيل", `<bdi>${dm(a.close)}</bdi>`]].filter(x => x[1]).map(x => `<li><div class="gr mut">${x[0]}</div><b class="b">${x[1]}</b></li>`).join("")}</ul></section>`;
  if (isStu()) {
    if (on) h += `<div class="al ${me.st === "ok" ? "ok" : "warn"}">${me.st === "ok" ? "أنت مسجّل في هذا النشاط." : "أنت على قائمة الاحتياط. سنخبرك عند توفر مقعد."}</div>`;
    if (me?.st === "ok" && a.fee && a.st !== "off") h += `<p class="mut sm">${(me.paid || 0) >= a.fee ? "رسوم النشاط مدفوعة." : `رسوم النشاط ${money(a.fee)}، والمدفوع ${money(me.paid)}. تُسلَّم للنادي.`}</p>`;
    if (live(a)) h += on ? '<button class="btn soft redt" id="out">إلغاء التسجيل</button>' : `<button class="btn" id="in">${full(a) ? "التسجيل في قائمة الاحتياط" : "التسجيل في النشاط"}</button>`;
    if (a.st === "done" && me?.came) h += `<section class="card"><h2>كيف كان النشاط؟</h2>${stars(me.rate || 0)}<textarea id="say" rows="3" maxlength="400" placeholder="ملاحظتك للنادي، وهي اختيارية" aria-label="ملاحظتك">${esc(me.say || "")}</textarea><button class="btn mt" id="rt">${me.rate ? "تعديل التقييم" : "إرسال التقييم"}</button></section>`;
  }
  let R = [], M = [];
  if (seeAll() || fin()) {
    [R, M] = await Promise.all([list(`acts/${id}/reg`), list("fund", where("act", "==", id))]);
    R.sort((x, y) => (x.at?.seconds || 0) - (y.at?.seconds || 0));
    const ok = R.filter(x => x.st === "ok"), wait = R.filter(x => x.st === "wait"), rated = R.filter(x => x.rate), inn = M.filter(x => x.k === "in").reduce((s, x) => s + x.a, 0), out = M.filter(x => x.k === "out").reduce((s, x) => s + x.a, 0), free = wait.length && a.st === "open" && !full(a);
    const line = x => `<li><div class="gr"><b class="b">${esc(x.name)}</b>${a.fee && x.st === "ok" ? `<small>${(x.paid || 0) >= a.fee ? "دفع الرسوم" : `دفع ${money(x.paid)} من ${money(a.fee)}`}</small>` : ""}</div>${x.st === "ok" && fin() && a.fee && (x.paid || 0) < a.fee ? `<button class="btn soft s" data-pay="${x.num}">دفعة</button>` : ""}${x.st === "ok" && mgr() && a.d <= today() ? `<label class="chk"><input type="checkbox" data-came="${x.num}" ${x.came ? "checked" : ""}><span>حضر</span></label>` : x.st === "wait" && mgr() ? `<button class="btn s" data-up="${x.num}">تثبيت</button>` : ""}</li>`;
    h += `${free ? `<div class="al ok">توفر مقعد. أول قائمة الاحتياط: ${esc(wait[0].name)}</div>` : ""}
    <section class="card"><div class="bt"><h2>المسجّلون</h2>${tag(ok.length, "ok")}</div>${ok.length ? `<ul class="ls">${ok.map(line).join("")}</ul>` : '<p class="mut mt">لا يوجد مسجّلون بعد.</p>'}</section>
    ${wait.length ? `<section class="card"><div class="bt"><h2>الاحتياط</h2>${tag(wait.length, "warn")}</div><ul class="ls">${wait.map(line).join("")}</ul></section>` : ""}
    <section class="card"><h2>مالية النشاط</h2><div class="k3"><div><b>${money(inn)}</b><span>الوارد</span></div><div><b>${money(out)}</b><span>المصروف</span></div><div><b>${money(inn - out)}</b><span>الصافي</span></div></div>${M.length ? `<ul class="ls">${M.sort((x, y) => y.d.localeCompare(x.d)).map(x => `<li><div class="gr">${esc(x.t)}<small><bdi>${dmy(x.d)}</bdi></small></div><b style="color:var(${x.k === "in" ? "--acc" : "--bad"})"><bdi>${x.k === "in" ? "+" : "−"}${money(x.a)}</bdi></b>${fin() ? `<button class="link" data-xm="${x.id}">حذف</button>` : ""}</li>`).join("")}</ul>` : ""}${fin() ? '<button class="btn soft mt" id="ex">تسجيل مصروف</button>' : ""}</section>
    ${rated.length ? `<section class="card"><div class="bt"><h2>التقييم</h2><b>${(rated.reduce((s, x) => s + x.rate, 0) / rated.length).toFixed(1)} من 5</b></div><p class="mut sm">${cnt(rated.length, "تقييم", "تقييمان", "تقييمات", "تقييماً")}</p><ul class="ls">${rated.filter(x => x.say).map(x => `<li><div class="gr">${esc(x.say)}<small>${esc(x.name)}، ${x.rate} من 5</small></div></li>`).join("")}</ul></section>` : ""}
    ${mgr() ? `<div class="row" style="margin:0"><button class="btn soft" id="ed">تعديل</button><button class="btn soft" id="ss">حالة النشاط</button></div>` : ""}`;
  }
  r.innerHTML = h;
  const base = "acts/" + id, reg = n => `${base}/reg/${n}`;
  if ($("#in", r)) $("#in", r).onclick = async e => {
    const b = e.currentTarget;
    if (!(await ask(`التسجيل في «${a.t}»${a.fee ? `، ورسومه ${money(a.fee)}` : ""}؟`, "تسجيل", false))) return;
    busy(b, async () => {
      const join = st => batch([["merge", path, { num: S.num, name: S.me.name, sec: S.me.sec || "", st, at: serverTimestamp() }], ...(st === "ok" ? [["upd", base, { n: increment(1) }]] : [])]);
      // قد يُحجز آخر مقعد في اللحظة نفسها، فينتقل الطلب إلى الاحتياط
      let st = full(a) ? "wait" : "ok";
      try { await join(st); } catch (x) { if (st === "wait" || x.code !== "permission-denied") throw x; await join((st = "wait")); }
      toast(st === "ok" ? "تم تسجيلك" : "أُضفت إلى قائمة الاحتياط"); ctx.again();
    });
  };
  if ($("#out", r)) $("#out", r).onclick = async e => { const b = e.currentTarget; if (await ask("هل تريد إلغاء تسجيلك؟ قد يأخذ المقعد غيرك.", "إلغاء التسجيل")) busy(b, async () => { await batch([["upd", path, { st: "out", at: serverTimestamp() }], ...(me.st === "ok" ? [["upd", base, { n: increment(-1) }]] : [])]); toast("أُلغي التسجيل"); ctx.again(); }); };
  let rate = me?.rate || 0;
  $$("[data-r]", r).forEach(b => (b.onclick = () => { rate = +b.dataset.r; $$("[data-r]", r).forEach(x => { x.classList.toggle("on", +x.dataset.r <= rate); x.setAttribute("aria-checked", +x.dataset.r === rate); }); }));
  if ($("#rt", r)) $("#rt", r).onclick = e => (rate ? busy(e.currentTarget, async () => { await upd(path, { rate, say: $("#say", r).value.trim() }); toast("شكراً، وصل تقييمك"); ctx.again(); }) : toast("اختر عدد النجوم أولاً", true));
  $$("[data-came]", r).forEach(i => (i.onchange = () => upd(reg(i.dataset.came), { came: i.checked }).catch(() => { i.checked = !i.checked; toast("تعذّر الحفظ", true); })));
  $$("[data-up]", r).forEach(b => (b.onclick = async () => { if (full(a) && !(await ask("المقاعد مكتملة. هل تضيفه فوق العدد؟", "تثبيت", false))) return; busy(b, async () => { await batch([["upd", reg(b.dataset.up), { st: "ok" }], ["upd", base, { n: increment(1), ...(full(a) ? { cap: a.cap + 1 } : {}) }]]); toast("ثُبّت التسجيل"); ctx.again(); }); }));
  $$("[data-pay]", r).forEach(b => (b.onclick = () => { const x = R.find(y => y.num === b.dataset.pay); form("دفعة نشاط", [{ k: "a", l: "المبلغ (د.أ)", t: "num", req: 1, v: a.fee - (x.paid || 0), half: 1 }, { k: "d", l: "التاريخ", t: "date", req: 1, v: today(), half: 1 }], async v => { if (!v.a) return toast("أدخل المبلغ", true), false; await batch([["set", "fund/" + newRef("fund").id, { k: "in", a: v.a, d: v.d, t: `${a.t}: ${x.name}`, act: id, num: x.num, by: S.num }], ["upd", reg(x.num), { paid: increment(v.a) }]]); audit(`دفعة نشاط ${money(v.a)} من ${x.name}`); toast("سُجّلت الدفعة ودخلت الصندوق"); ctx.again(); }); }));
  if ($("#ex", r)) $("#ex", r).onclick = () => form("مصروف النشاط", [{ k: "t", l: "البيان", req: 1, max: 80 }, { k: "a", l: "المبلغ (د.أ)", t: "num", req: 1, half: 1 }, { k: "d", l: "التاريخ", t: "date", req: 1, v: today(), half: 1 }], async v => { if (!v.a) return toast("أدخل المبلغ", true), false; await set("fund/" + newRef("fund").id, { k: "out", a: v.a, d: v.d, t: `${a.t}: ${v.t}`, act: id, by: S.num }); audit(`مصروف نشاط ${money(v.a)}: ${v.t}`); toast("سُجّل المصروف"); ctx.again(); });
  $$("[data-xm]", r).forEach(b => (b.onclick = async () => { const x = M.find(y => y.id === b.dataset.xm); if (await ask(`حذف «${x.t}» بمبلغ ${money(x.a)}؟`, "حذف")) busy(b, async () => { await batch([["del", "fund/" + x.id], ...(x.num ? [["upd", reg(x.num), { paid: increment(-x.a) }]] : [])]); audit(`حذف حركة نشاط ${money(x.a)}: ${x.t}`); toast("حُذفت الحركة"); ctx.again(); }); }));
  if ($("#ed", r)) $("#ed", r).onclick = () => actForm(a, ctx);
  if ($("#ss", r)) $("#ss", r).onclick = () => form("حالة النشاط", [{ k: "st", l: "الحالة", t: "sel", req: 1, v: a.st, o: [["open", "التسجيل مفتوح"], ["shut", "إغلاق التسجيل"], ["done", "انتهى النشاط، ويُفتح التقييم لمن حضر"], ["off", "ملغى"]] }], async v => { await upd(base, { st: v.st }); toast("حُفظت الحالة"); ctx.again(); }, { del: "حذف النشاط", onDel: async () => { if (M.length) return toast("للنشاط حركات مالية. احذفها أو اجعله ملغى", true), false; if (!(await ask(`حذف «${a.t}» وكل التسجيلات فيه؟`, "حذف"))) return false; await batch([...R.map(x => ["del", reg(x.num)]), ["del", base]]); audit("حذف نشاط " + a.t); go("club/acts"); } });
});

// ---------- المسابقات ----------
// مسابقة النادي في comps، ومسابقة الشعبة داخل شعبتها. الدرجات منفصلة فلا يراها الطلاب إلا بعد نشر الترتيب
const cBase = s => (s === "all" ? "" : `sections/${s}/`);
const rank = L => { const S2 = L.slice().sort((a, b) => b.p - a.p || byName(a, b)); let r = 0, last = null; return S2.map((x, i) => { if (x.p !== last) { r = i + 1; last = x.p; } return { ...x, r }; }); };
export const rankList = L => `<ul class="ls">${L.map(x => `<li><span class="rk r${x.r}">${x.r}</span><div class="gr"><b class="b">${esc(x.name)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ""}</div>${x.p != null ? `<b><bdi>${x.p}</bdi></b>` : ""}</li>`).join("")}</ul>`;
async function comps(b, ctx) {
  const secs = await scope(), L = (await Promise.all([list("comps").then(l => l.map(c => ({ ...c, at: "all" }))), ...secs.map(s => list(`sections/${s.id}/comps`).then(l => l.map(c => ({ ...c, at: s.id, sn: s.name }))))])).flat().sort((x, y) => (x.st === y.st ? y.d.localeCompare(x.d) : x.st === "open" ? -1 : 1));
  const to = [...(mgr() ? [["all", "كل النادي"]] : []), ...secs.filter(s => !isStu() && can(s)).map(s => [s.id, s.name])];
  b.innerHTML = `${to.length && !isStu() ? '<button class="btn" id="n">مسابقة جديدة</button>' : ""}${L.length ? L.map(c => `<a class="card" style="display:block;color:inherit;text-decoration:none" href="#comp/${c.at}/${c.id}"><div class="bt"><h2>${esc(c.t)}</h2>${tag(c.st === "open" ? "جارية" : "انتهت", c.st === "open" ? "ok" : "")}</div><p class="mut sm">${c.at === "all" ? "كل النادي" : esc(c.sn)}${c.end ? `، حتى <bdi>${dm(c.end)}</bdi>` : ""}</p>${c.top?.length ? `<p class="mt"><b>${c.st === "open" ? "المتصدر" : "الفائز"}:</b> ${c.top.filter(x => x.r === 1).map(x => esc(x.name)).join("، ")}</p>` : ""}</a>`).join("") : `<div class="card">${empty("لا توجد مسابقات بعد.")}</div>`}`;
  if ($("#n", b)) $("#n", b).onclick = () => compForm(null, to, ctx);
}
const compForm = (c, to, ctx) => form(c ? "تعديل المسابقة" : "مسابقة جديدة", [{ k: "t", l: "اسم المسابقة", req: 1, v: c?.t, max: 80 }, { k: "b", l: "الشرح", t: "area", max: 1000, v: c?.b, ph: "المطلوب، وطريقة الفوز" }, ...(c ? [] : [{ k: "at", l: "لمن؟", t: "sel", req: 1, o: to }, ...(mgr() ? [{ k: "kind", l: "التنافس بين", t: "sel", req: 1, o: [["ind", "الطلاب"], ["sec", "الشعب (لمسابقة كل النادي)"]] }] : [])]), { k: "end", l: "آخر موعد", t: "date", v: c?.end }], async v => {
  const { at, ...d } = v;
  if (c) { await upd(`${cBase(c.at)}comps/${c.id}`, d); toast("حُفظ التعديل"); return ctx.again(); }
  if (d.kind === "sec" && at !== "all") return toast("التنافس بين الشعب يكون لكل النادي", true), false;
  const id = newRef("comps").id;
  await set(`${cBase(at)}comps/${id}`, { ...d, kind: d.kind || "ind", st: "open", d: today(), top: [], by: S.num }); toast("نُشرت المسابقة"); go(`comp/${at}/${id}`);
});
page("comp", "المسابقة", async (r, [at, id], ctx) => {
  const c = await get(`${cBase(at)}comps/${id}`);
  if (!c) { r.innerHTML = `<div class="card">${empty("لم تعد هذه المسابقة موجودة.")}</div>`; return; }
  const sec = at === "all" ? null : await get("sections/" + at), ed = mgr() || (sec && !isStu() && can(sec)), sc = !ed && !seeAll() ? {} : (await get(`${cBase(at)}scores/${id}`).catch(() => null))?.p || {};
  ctx.head(c.t, sec ? sec.name : "كل النادي");
  let P = [];
  if (!isStu() && (ed || seeAll())) {
    const secs = at === "all" ? await termSecs() : [];
    P = c.kind === "sec" ? secs.map(s => ({ num: s.id, name: s.name })) : at === "all" ? (await list("people", where("type", "==", "stu"))).filter(p => p.sec).map(p => ({ num: p.num, name: p.name, s: secs.find(s => s.id === p.sec)?.name })) : (await roster(at)).map(p => ({ num: p.num, name: p.name }));
    P.sort(byName);
  }
  const R = rank(P.filter(p => sc?.[p.num] != null).map(p => ({ ...p, p: sc[p.num] })));
  r.innerHTML = `<section class="card"><div class="bt"><h2>${esc(c.t)}</h2>${tag(c.st === "open" ? "جارية" : "انتهت", c.st === "open" ? "ok" : "")}</div>${c.b ? `<p class="mt" style="white-space:pre-line">${esc(c.b)}</p>` : ""}${c.end ? `<p class="mut sm mt">آخر موعد <bdi>${dmy(c.end)}</bdi></p>` : ""}</section>
  <section class="card"><h2>${c.st === "open" ? "الترتيب المنشور" : "الفائزون"}</h2>${c.top?.length ? rankList(c.top) : '<p class="mut mt">لم يُنشر الترتيب بعد.</p>'}</section>
  ${ed || seeAll() ? `<section class="card"><div class="bt"><h2>الدرجات</h2>${ed ? `<button class="btn soft s" id="sc">إدخال الدرجات</button>` : ""}</div>${R.length ? rankList(R) : '<p class="mut mt">لم تُدخل درجات بعد.</p>'}<p class="mut sm mt">لا يرى الطلاب هذه القائمة، بل الترتيب المنشور فقط.</p></section>` : ""}
  ${ed ? `<button class="btn" id="pb">${c.st === "open" ? "نشر الترتيب" : "تعديل النتائج المنشورة"}</button><button class="btn soft" id="ed">تعديل المسابقة</button>` : ""}`;
  if (!ed) return;
  $("#sc", r).onclick = () => { if (!P.length) return toast("لا يوجد مشاركون بعد", true); sheet("إدخال الدرجات", `<p class="mut sm">اترك الخانة فارغة لمن لم يشارك.</p><div class="ls">${P.map(p => `<div class="bt" style="padding:7px 0"><label for="p${p.num}" style="flex:1">${esc(p.name)}${p.s ? ` <span class="mut sm">${esc(p.s)}</span>` : ""}</label><input id="p${p.num}" data-p="${p.num}" inputmode="decimal" dir="ltr" style="width:92px" value="${sc[p.num] ?? ""}"></div>`).join("")}</div><div class="row"><button class="btn" id="sv">حفظ الدرجات</button></div>`, (w, close) => {
    $("#sv", w).onclick = e => {
      const p = {}; for (const i of $$("[data-p]", w)) { const x = i.value.trim(); if (!x) continue; if (!(+x >= 0)) { i.focus(); return toast("أدخل رقماً صحيحاً", true); } p[i.dataset.p] = +x; }
      busy(e.currentTarget, async () => { await set(`${cBase(at)}scores/${id}`, { p, by: S.num }); toast("حُفظت الدرجات"); close(); ctx.again(); });
    };
  }); };
  $("#pb", r).onclick = () => (R.length ? form("نشر الترتيب", [{ k: "n", l: "كم مركزاً يظهر للطلاب؟", t: "sel", req: 1, v: c.n || 3, o: [[3, "أول 3"], [5, "أول 5"], [10, "أول 10"], [999, "الجميع"]] }, { k: "pts", l: "إظهار الدرجات", t: "chk", v: c.pts }, { k: "end", l: "إنهاء المسابقة وإعلان الفائزين", t: "chk", v: c.st === "done" }], async v => { await upd(`${cBase(at)}comps/${id}`, { top: R.filter(x => x.r <= +v.n).map(x => ({ r: x.r, name: x.name, ...(x.s ? { s: x.s } : {}), ...(v.pts ? { p: x.p } : {}) })), n: +v.n, pts: v.pts, st: v.end ? "done" : "open" }); toast("نُشر الترتيب"); ctx.again(); }, { ok: "نشر" }) : toast("أدخل الدرجات أولاً", true));
  $("#ed", r).onclick = () => { const s = compForm({ ...c, at }, [], ctx); $(".row", s.w).insertAdjacentHTML("afterbegin", '<button class="btn soft redt" id="dl">حذف</button>'); $("#dl", s.w).onclick = async e => { const b = e.currentTarget; if (await ask(`حذف مسابقة «${c.t}»؟`, "حذف")) busy(b, async () => { await batch([["del", `${cBase(at)}comps/${id}`], ["del", `${cBase(at)}scores/${id}`]]); audit("حذف مسابقة " + c.t); s.close(); go("club/comps"); }); }; };
});

// ---------- لوحة الشرف ----------
const CR = { all: "الحضور والمهام معاً", att: "الحضور", tasks: "المهام" }, PER = { t: "الفصل كله", m: "هذا الشهر" };
export function honorOf(L, R, T, { crit, per }) {
  const from = per === "m" ? today().slice(0, 8) + "01" : "0", M = L.meets.filter(m => m.d >= from && m.d <= today()), K = T.filter(k => k.due >= from && k.due <= today());
  const s = R.map(x => {
    const o = stats(x, M), mine = K.filter(k => !k.to?.length || k.to.includes(x.num)), full = M.filter(m => x.r?.[m.id] === "p").length;
    // التأخر والمغادرة المبكرة تُحسب ثلاثة أرباع لقاء، والغياب بعذر لا يؤثر
    const a = o.base ? (full + (o.came - full) * 0.75) / o.base : null, t = mine.length ? mine.filter(k => x.k?.[k.id] === "ok").length / mine.length : null;
    const v = crit === "att" ? a : crit === "tasks" ? t : a == null ? t : t == null ? a : (a + t) / 2;
    return { num: x.num, name: x.name, p: v == null ? null : Math.round(v * 1000) / 10 };
  }).filter(x => x.p);
  return rank(s);
}
export const honorCard = (h, name = "") => `<section class="card"><div class="bt"><h2>لوحة الشرف${name ? "، " + esc(name) : ""}</h2>${ICONS.award}</div><p class="mut sm">أول ${h.n} في ${h.crit === "all" ? "الحضور والمهام" : CR[h.crit]}، ${PER[h.per]}</p>${rankList(h.list.map(x => ({ r: x.r, name: x.name })))}</section>`;
async function honor(b, ctx) {
  const secs = await scope(), H = await Promise.all(secs.map(s => get(`sections/${s.id}/x/honor`)));
  b.innerHTML = secs.map((s, i) => `${H[i]?.list?.length ? honorCard(H[i], isStu() ? "" : s.name) : `<section class="card"><h2>${esc(s.name)}</h2><p class="mut mt">لم تُنشر لوحة الشرف بعد.</p></section>`}${!isStu() && can(s) ? `<button class="btn soft" data-h="${i}">${H[i]?.list?.length ? "تحديث لوحة" : "نشر لوحة"} ${esc(s.name)}</button>` : ""}`).join("") || `<div class="card">${empty("لا توجد شعبة لعرض لوحتها.")}</div>`;
  $$("[data-h]", b).forEach(e => (e.onclick = async () => {
    const s = secs[e.dataset.h], h = H[e.dataset.h] || { n: 3, crit: "all", per: "t" }, [L, R, tk] = await Promise.all([loadSec(s.id), roster(s.id), get(`sections/${s.id}/x/tasks`)]), T = taskList(tk);
    const w = form("لوحة الشرف", [{ k: "n", l: "العدد", t: "sel", req: 1, v: h.n, half: 1, o: [[3, "أول 3"], [5, "أول 5"], [10, "أول 10"]] }, { k: "per", l: "المدة", t: "sel", req: 1, v: h.per, half: 1, o: Object.entries(PER) }, { k: "crit", l: "المعيار", t: "sel", req: 1, v: h.crit, o: Object.entries(CR) }], async v => { const l = honorOf(L, R, T, v).filter(x => x.r <= +v.n); if (!l.length) return toast("لا توجد سجلات كافية بعد", true), false; await set(`sections/${s.id}/x/honor`, { n: +v.n, per: v.per, crit: v.crit, d: today(), list: l.map(({ r, name, num }) => ({ r, name, num })) }); toast("نُشرت لوحة الشرف"); ctx.again(); }, { ok: "نشر" }).w;
    $(".fs", w).insertAdjacentHTML("afterend", '<div id="pv" class="mt"></div>');
    const pv = () => { const g = k => $(`[name=${k}]`, w).value, l = honorOf(L, R, T, { crit: g("crit"), per: g("per") }).filter(x => x.r <= +g("n")); $("#pv", w).innerHTML = l.length ? `<b>معاينة</b>${rankList(l.map(x => ({ ...x, p: x.p + "%" })))}<p class="mut sm">النسبة تظهر لك فقط.</p>` : '<p class="mut">لا توجد سجلات كافية بعد.</p>'; };
    w.addEventListener("change", pv); pv();
  }));
}
