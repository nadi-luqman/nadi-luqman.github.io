// الشعبة: اللقاءات والمحاور والحضور والمهام والطلاب والرسائل
import { audit, batch, deleteField, get, list, orderBy, limit, serverTimestamp, set, upd, where, del, add } from "./fb.js";
import { ICONS } from "./icons.js";
import { go, page, swap, wide } from "./nav.js";
import { CAME, DAYS, KIND, S, SST, ST, mgr, seeAll } from "./state.js";
import { $, $$, D, addDays, alertsOf, buildMeets, byName, cnt, dayN, dm, esc, hisTask, hm, inDays, okUrl, meetList, mins, nextMeet, span, stamp, statsAll, toHM, today, uid, waLink } from "./util.js";
import { ask, busy, check, empty, field, form, oops, seg, sheet, table, tag, toast, vals } from "./ui.js";
import { dayBox, heroTop, recCard, stintsCard, taskList, whereH } from "./student.js";
import { planOf, weekOf, weekPlan } from "./plan.js";
import { bindRun, homeRun, keyOf, runCard, runData } from "./run.js";
import { bindFix, fixBar, fixNote, fixes, fx, mine, work } from "./fix.js";
import { QG, errT, hifzCtx, qForm, qName, qRows, qSheet, quranCard } from "./hifz.js";

export async function mySections() {
  const [A, B] = await Promise.all([list("sections", where("staff", "array-contains", S.num), where("open", "==", true)), list("sections", where("sub.num", "==", S.num), where("open", "==", true))]);
  return [...A, ...B.filter(s => !A.some(a => a.id === s.id) && Date.now() >= s.sub.a && Date.now() < s.sub.z)];
}
export const termOf = async sec => (S.term?.id === sec.term ? S.term : await get("terms/" + sec.term));
export const roster = async sid => (await list(`sections/${sid}/st`)).filter(s => s.on !== false).sort(byName);
export async function loadSec(sid) {
  const [sec, x] = await Promise.all([get("sections/" + sid), get(`sections/${sid}/x/meets`)]), term = await termOf(sec);
  return { sec, term, x, meets: meetList(x, term?.hol) };
}
const isSup = sec => mgr() || (sec.sups || []).includes(S.num);
export const can = sec => mgr() || (sec.open && ((sec.staff || []).includes(S.num) || sec.sub?.num === S.num));
export const undone = L => L.meets.filter(m => !m.off && !m.done && (m.d < today() || (m.d === today() && m.f <= new Date().toTimeString().slice(0, 5))));

const outT = s => (s.out ? `${s.out.to ? `انتقل إلى ${esc(s.out.n)}` : s.out.st ? esc(s.out.st) : "خرج من الشعبة"} يوم <bdi>${dm(s.out.d)}</bdi>` : "خرج من الشعبة");
const meetRow = (sid, m) => `<a class="lr" href="#meet/${sid}/${m.id}">${dayBox(m)}<div class="gr"><b>${KIND[m.k]}، ${span(m.f, m.t)}</b><small>${m.off ? "" : m.tp?.length ? esc(m.tp.map(t => t.n).join("، ")) : "لم تُكتب المحاور بعد"}</small></div>${m.off ? tag("ملغى", "warn") : m.done ? tag("مسجّل", "ok") : m.d < today() ? tag("بلا حضور", "bad") : ""}</a>`;

page("sec", "الشعبة", async (r, [sid, tab = "meets"], ctx) => {
  const L = await loadSec(sid), { sec, term } = L;
  ctx.head(sec.name, `${term?.name || ""}${sec.supNames ? "، " + sec.supNames : ""}`);
  r.innerHTML = seg([["meets", "اللقاءات"], ["st", "الطلاب"], ["tasks", "المهام"], ["msgs", "الرسائل"], ["more", "المزيد"]], tab) + '<div id="b" class="gap" style="gap:14px"></div>';
  $$("[data-seg]", r).forEach(b => (b.onclick = () => { swap(`#sec/${sid}/${b.dataset.seg}`); ctx.again(); }));
  await secTab($("#b", r), L, tab, ctx);
});
// محتوى كل قسم من الشعبة
export async function secTab(b, L, tab, ctx) {
  const { sec, term } = L, sid = sec.id;
  if (tab === "meets") {
    const t = today(), up = L.meets.filter(m => m.d >= t), past = L.meets.filter(m => m.d < t).reverse(), miss = undone(L);
    b.innerHTML = `${miss.length && can(sec) ? `<div class="al warn">${ICONS.warn}<span>${cnt(miss.length, "لقاء", "لقاءان", "لقاءات", "لقاءً")} بلا تسجيل حضور</span></div>` : ""}
    ${can(sec) ? `<div class="row" style="margin:0"><button class="btn" id="add">إضافة لقاء</button>${isSup(sec) ? '<button class="btn soft" id="sch">جدول الدوام</button>' : ""}</div>` : ""}
    ${wide() && past.length ? `<a class="btn soft" href="#grid/${sid}">${ICONS.attendance}جدول حضور الشعبة كلها</a>` : ""}<section class="card"><h2>القادمة</h2>${up.length ? up.slice(0, 6).map(m => meetRow(sid, m)).join("") + (up.length > 6 ? `<details><summary class="link" style="padding-top:10px">${up.length - 6} لقاءات أخرى</summary>${up.slice(6).map(m => meetRow(sid, m)).join("")}</details>` : "") : empty(sec.days?.length ? "لا لقاءات قادمة في هذا الفصل." : "حدّد جدول الدوام لتظهر اللقاءات.")}</section>
    ${past.length ? `<section class="card"><h2>السابقة</h2>${past.map(m => meetRow(sid, m)).join("")}</section>` : ""}`;
    if ($("#add", b)) $("#add", b).onclick = () => form("لقاء إضافي", [{ k: "d", l: "التاريخ", t: "date", req: 1, v: t }, { k: "k", l: "النوع", t: "sel", req: 1, o: Object.entries(KIND) }, { k: "f", l: "من", t: "time", req: 1, v: "10:00", half: 1 }, { k: "t", l: "إلى", t: "time", req: 1, v: "11:00", half: 1 }], async v => {
      if (v.t <= v.f) return toast("وقت النهاية يجب أن يكون بعد البداية", true), false;
      let id = `${v.d}_${v.k}`; while (L.x?.m?.[id]) id += "x";
      await set(`sections/${sid}/x/meets`, { m: { [id]: { ...v, x: 1 } } }, { merge: true }); toast("أُضيف اللقاء"); ctx.again();
    });
    if ($("#sch", b)) $("#sch", b).onclick = () => schedule(L, ctx.again);
  }
  if (tab === "st") {
    const A = (await list(`sections/${sid}/st`)).sort(byName), R = A.filter(s => s.on !== false), G = A.filter(s => s.on === false);
    if (wide() && R.length) { b.innerHTML = `<section class="card ct" id="rt"></section>`; table($("#rt", b), "roster", [["name", "الاسم", x => x.name], ["grade", "الصف", x => x.grade || "—"], ["came", "الحضور", x => x.o.pct ?? 2, x => (x.o.n ? `${x.o.came} من ${x.o.n}` : "—")], ["late", "التأخر", x => x.o.late], ["q", "التسميع", x => Object.keys(x.q || {}).length], ["phone", "الهاتف", x => x.phone, x => `<bdi>${esc(x.phone || "—")}</bdi>`], ["al", "التنبيهات", x => x.a.length, x => (x.a.length ? x.a.map(y => tag(y[1], y[0])).join(" ") : "—")]], R.map(x => { const o = statsAll(x, L.meets); return { ...x, o, a: alertsOf(o) }; }), x => `stu/${sid}/${x.num}`); }
    else b.innerHTML = R.length ? `<section class="card">${R.map(s => { const o = statsAll(s, L.meets), a = alertsOf(o); return `<a class="lr" href="#stu/${sid}/${s.num}"><div class="gr"><b>${esc(s.name)}</b><small>${esc(s.grade ? "الصف " + s.grade : "")}${o.n ? `${s.grade ? "، " : ""}حضر ${o.came} من ${o.n}` : ""}</small></div>${a.length ? tag(cnt(a.length, "تنبيه", "تنبيهان", "تنبيهات", "تنبيهاً"), a[0][0]) : ""}${ICONS.chev}</a>`; }).join("")}</section>` : `<div class="card">${empty("لا يوجد طلاب في الشعبة بعد.")}</div>`;
    // من خرج من الشعبة: سجله حتى يوم خروجه، للاطلاع
    if (G.length) b.insertAdjacentHTML("beforeend", `<section class="card" style="grid-column:1/-1"><h2>انتقلوا أو خرجوا</h2>${G.map(s => `<a class="lr" href="#stu/${sid}/${s.num}"><div class="gr"><b>${esc(s.name)}</b><small>${outT(s)}</small></div>${ICONS.chev}</a>`).join("")}</section>`);
  }
  if (tab === "tasks") {
    const [R, tk, FX] = await Promise.all([roster(sid), get(`sections/${sid}/x/tasks`), fixes(sid)]), wk = work(sec), T = taskList(tk).reverse();
    const wait = T.flatMap(k => R.filter(s => s.k?.[k.id] === "done").map(s => [k, s]));
    b.innerHTML = `${fixBar(sec)}${fixNote(FX.filter(x => x.k === "task"), 2)}${can(sec) ? '<button class="btn" id="nt">مهمة جديدة</button>' : ""}
    ${wait.length ? `<section class="card"><h2>${mine(sec) ? "بانتظار اعتمادك" : "بانتظار الاعتماد"}</h2><ul class="ls">${wait.map(([k, s]) => `<li><div class="gr"><b class="b">${esc(s.name)}</b><small>${esc(k.n)}</small></div>${wk ? `<button class="btn soft s" data-no="${k.id}|${s.num}">إعادة</button><button class="btn s" data-ok="${k.id}|${s.num}">اعتماد</button>` : ""}</li>`).join("")}</ul></section>` : ""}
    <section class="card"><h2>كل المهام</h2>${T.length ? T.map(k => { const G = R.filter(s => hisTask(k, s)), n = G.filter(s => s.k?.[k.id] === "ok").length; return `<button class="lr" data-tk="${k.id}"><div class="gr"><b>${esc(k.n)}</b><small>حتى ${dayN(k.due)} <bdi>${dm(k.due)}</bdi>${k.to?.length ? "، لطلاب محددين" : ""}</small></div>${tag(`${n} من ${G.length}`, n === G.length && n ? "ok" : "")}${ICONS.chev}</button>`; }).join("") : empty("لا توجد مهام بعد.")}</section>`;
    bindFix(b, sec, ctx.again);
    const mark = async (x, v) => { const [k, n] = x.split("|"); return upd(`sections/${sid}/st/${n}`, { ["k." + k]: v, last: k, ...(await fx(sec, "task", k, T.find(y => y.id === k)?.n || "")) }); };
    $$("[data-ok]", b).forEach(e => (e.onclick = () => busy(e, async () => { await mark(e.dataset.ok, "ok"); toast("اعتُمدت"); ctx.again(); })));
    $$("[data-no]", b).forEach(e => (e.onclick = () => busy(e, async () => { await mark(e.dataset.no, ""); toast("أُعيدت للطالب"); ctx.again(); })));
    const edit = k => form(k ? "تعديل المهمة" : "مهمة جديدة", [{ k: "n", l: "المهمة", req: 1, v: k?.n, max: 160 }, { k: "due", l: "آخر موعد", t: "date", req: 1, v: k?.due || addDays(today(), 7) }], async (v, w) => {
      const to = $$("[data-n]:checked", w).map(i => i.dataset.n), id = k?.id || uid();
      await set(`sections/${sid}/x/tasks`, { t: { [id]: { n: v.n, due: v.due, to: to.length === R.length ? [] : to } } }, { merge: true }); toast("حُفظت المهمة"); ctx.again();
    }, { top: "", onDel: k && (async () => { if (!(await ask("حذف هذه المهمة؟", "حذف"))) return false; await upd(`sections/${sid}/x/tasks`, { ["t." + k.id]: deleteField() }); ctx.again(); }) });
    const withPick = k => { const s = edit(k); $(".fs", s.w).insertAdjacentHTML("beforeend", `<details class="f" style="flex:1 1 100%" ${k?.to?.length ? "open" : ""}><summary class="link">لطلاب محددين فقط</summary><small>اترك الكل بلا تحديد لتكون المهمة للشعبة كلها.</small>${R.map(x => `<label class="chk"><input type="checkbox" data-n="${x.num}" ${k?.to?.includes(x.num) ? "checked" : ""}><span>${esc(x.name)}</span></label>`).join("")}</details>`); };
    if ($("#nt", b)) $("#nt", b).onclick = () => withPick();
    $$("[data-tk]", b).forEach(e => (e.onclick = () => { const k = T.find(x => x.id === e.dataset.tk), G = R.filter(s => hisTask(k, s)); sheet(k.n, `<ul class="ls">${G.map(s => `<li><div class="gr">${esc(s.name)}</div>${wk ? `<label class="chk"><input type="checkbox" data-s="${s.num}" ${s.k?.[k.id] === "ok" ? "checked" : ""}><span>معتمدة</span></label>` : s.k?.[k.id] === "ok" ? tag("معتمدة", "ok") : ""}</li>`).join("")}</ul>${can(sec) ? '<div class="row"><button class="btn soft" id="ed">تعديل المهمة</button><button class="btn" data-x>تم</button></div>' : ""}`, (w, close) => { $$("[data-s]", w).forEach(i => (i.onchange = () => mark(k.id + "|" + i.dataset.s, i.checked ? "ok" : "").catch(e => { i.checked = !i.checked; oops(e); }))); if ($("#ed", w)) $("#ed", w).onclick = () => { close(); withPick(k); }; $("[data-x].btn", w)?.addEventListener("click", ctx.again); }); }));
  }
  if (tab === "more") {
    const row = (h, ic, t, d) => `<a class="lr" href="#${h}"><span class="ic">${ICONS[ic]}</span><div class="gr"><b>${t}</b><small>${d}</small></div>${ICONS.chev}</a>`;
    b.innerHTML = `<section class="card">${row(`plan/${sec.term}/${sid}`, "plan", "خطة الفصل", "القيمة والسورة لكل أسبوع")}${row(`quran/${sid}`, "notes", "متابعة الحفظ", "تسميع كل طالب ومستواه")}${row(`report/${sid}/all`, "report", "التقارير", "أسبوعي وشهري وللفصل كله")}${term?.honor !== false ? row("honor/" + sid, "award", "لوحة الشرف", "المتميزون في الحضور والمهام") : ""}${term?.comps !== false ? row(`comps/${sec.term}/${sid}`, "trophy", "المسابقات", "المعايير والتعبئة والترتيب") : ""}</section>`;
  }
  if (tab === "msgs") {
    const M = await list(`sections/${sid}/msgs`, orderBy("at", "desc"), limit(60));
    b.innerHTML = M.length ? `<section class="card"><ul class="ls">${M.map(m => msgRow(m, can(sec))).join("")}</ul></section>` : `<div class="card">${empty("لا توجد رسائل من الأهل.")}</div>`;
    bindReply(b, M, `sections/${sid}/msgs`, ctx);
    if (can(sec)) M.filter(m => !m.seen).forEach(m => upd(`sections/${sid}/msgs/${m.id}`, { seen: true }).catch(() => {}));
  }
}
export const reply = m => (m.re ? `<div class="rep"><b>${esc(m.reBy || "النادي")}</b><div>${esc(m.re)}</div></div>` : "");
// رد قصير على ملاحظة الأهل، يظهر لهم في «ملاحظاتي»
export const bindReply = (r, M, path, ctx) => $$("[data-re]", r).forEach(b => (b.onclick = () => { const m = M.find(x => x.id === b.dataset.re); form("رد على أهل " + m.name.split(" ")[0], [{ k: "re", l: "الرد", t: "area", req: 1, rows: 4, max: 600, v: m.re }], async v => { await upd(`${path}/${m.id}`, { re: v.re, reBy: S.me.name, reAt: serverTimestamp(), seen: true }); toast("أُرسل الرد"); ctx.again(); }, { ok: "إرسال", top: `<p class="mut" style="white-space:pre-line">${esc(m.t)}</p>` }); }));
export const msgRow = (m, ed) => `<li><div class="gr"><b class="b">أهل ${esc(m.name)}</b>${m.seen ? "" : " " + tag("جديدة", "ok")}<div style="white-space:pre-line">${esc(m.t)}</div><small>${stamp(m.at)}</small>${reply(m)}${ed ? `<button class="link" data-re="${m.id}">${m.re ? "تعديل الرد" : "رد"}</button>` : ""}</div></li>`;

// جدول الدوام: لكل يوم نوعه ووقته، ثم تُولّد اللقاءات القادمة
export function schedule(L, after) {
  const { sec, term } = L, sid = sec.id;
  let days = structuredClone(sec.days || []);
  sheet("جدول الدوام", `<p class="mut sm">تُضاف لقاءات الفصل تلقائياً حسب هذا الجدول. ما سُجّل حضوره أو كُتبت محاوره لا يتغير.</p><div id="ds"></div><button class="btn soft mt" id="ad">إضافة يوم</button>${field({ k: "link", l: "رابط اللقاء الإلكتروني", v: sec.link, ph: "https://", h: "يظهر للطالب زر «دخول اللقاء» في اللقاءات الإلكترونية." })}${field({ k: "place", l: "مكان اللقاء الوجاهي", v: sec.place, max: 80, ph: "مثل: مسجد لقمان، القاعة الثانية" })}${field({ k: "map", l: "رابط المكان على الخريطة", v: sec.map, ph: "https://", h: "من تطبيق الخرائط: مشاركة، ثم نسخ الرابط." })}<div class="row"><button class="btn" id="sv">حفظ الجدول</button></div>`, (w, close) => {
    const draw = () => { $("#ds", w).innerHTML = days.map((d, i) => `<div class="tpe"><div class="fs"><div class="f half" style="margin:0"><label for="d${i}">اليوم</label><select id="d${i}" data-i="${i}" data-k="d">${[6, 0, 1, 2, 3, 4, 5].map(n => `<option value="${n}" ${n === d.d ? "selected" : ""}>${DAYS[n]}</option>`).join("")}</select></div><div class="f half" style="margin:0"><label for="k${i}">النوع</label><select id="k${i}" data-i="${i}" data-k="k">${Object.entries(KIND).map(([k, l]) => `<option value="${k}" ${k === d.k ? "selected" : ""}>${l}</option>`).join("")}</select></div><div class="f half"><label for="a${i}">من</label><input id="a${i}" type="time" value="${d.f}" data-i="${i}" data-k="f"></div><div class="f half"><label for="b${i}">إلى</label><input id="b${i}" type="time" value="${d.t}" data-i="${i}" data-k="t"></div></div><button class="link" data-rm="${i}">حذف هذا اليوم</button></div>`).join("") || `<p class="mut mt">لا توجد أيام بعد.</p>`;
      $$("[data-i]", w).forEach(e => (e.onchange = () => (days[e.dataset.i][e.dataset.k] = e.dataset.k === "d" ? +e.value : e.value)));
      $$("[data-ph]", w).forEach(e => (e.onchange = () => { T[e.dataset.ph].ph = e.checked; $(`#p${e.dataset.ph}`, w).hidden = !e.checked; }));
      $$("[data-rm]", w).forEach(e => (e.onclick = () => (days.splice(e.dataset.rm, 1), draw()))); };
    draw();
    $("#ad", w).onclick = () => { days.push({ d: 6, k: days.length ? "on" : "in", f: days.length ? "17:00" : "10:00", t: days.length ? "18:00" : "13:00" }); draw(); };
    $("#sv", w).onclick = e => {
      if (days.some(d => d.t <= d.f)) return toast("وقت النهاية يجب أن يكون بعد البداية", true);
      if (new Set(days.map(d => d.d + d.k)).size < days.length) return toast("يوجد يوم مكرر بالنوع نفسه", true);
      const [link, place, map] = ["link", "place", "map"].map(k => $(`[name=${k}]`, w).value.trim());
      if (!okUrl(link) || !okUrl(map)) return toast("الرابط يجب أن يبدأ بـ https://", true);
      busy(e.currentTarget, async () => { await saveSchedule(sid, term, { ...sec, days }, L.x?.m, { days, link, place, map }); toast("حُفظ الجدول"); close(); after(); });
    };
  });
}
export const saveSchedule = (sid, term, sec, old, extra) => batch([...(extra ? [["upd", "sections/" + sid, extra]] : []), ["set", `sections/${sid}/x/meets`, { m: buildMeets(term, sec, old || {}, today() > term.from ? today() : term.from) }]]);

// صفحة اللقاء: المحاور بتفريغها الزمني، ثم الحضور
// قائمة الشعبة بجانب ملف الطالب، في الكمبيوتر
page("roster", "الطلاب", async (r, [sid]) => { const L = await loadSec(sid), R = await roster(sid); r.innerHTML = `<section class="card"><h2 class="gh">${esc(L.sec.name)}</h2>${R.map(s => { const o = statsAll(s, L.meets), a = alertsOf(o); return `<a class="lr" href="#stu/${sid}/${s.num}"><div class="gr"><b>${esc(s.name)}</b><small>${o.n ? `حضر ${o.came} من ${o.n}` : "لا سجل بعد"}</small></div>${a.length ? tag(a.length, a[0][0]) : ""}</a>`; }).join("")}</section>`; });
// مشرف بديل للقاء واحد: يدخل الشعبة يوم اللقاء واليوم الذي يليه فقط
export async function subForm(sec, m, after) {
  const P = (await list("people", where("type", "==", "staff"))).sort(byName), sub = sec.sub?.mid === m.id ? sec.sub.num : "";
  form(`مشرف بديل، ${dayN(m.d)} ${dm(m.d)}`, [{ k: "sub", l: esc(sec.name), t: "sel", req: 0, opt: false, v: sub, o: [["", "بلا بديل"], ...P.filter(p => !(sec.staff || []).includes(p.num)).map(p => [p.num, p.name])], h: "يدخل البديل إلى الشعبة يوم اللقاء واليوم الذي يليه فقط." }], async v => { const a = new Date(m.d + "T00:00").getTime(); await upd("sections/" + sec.id, { sub: v.sub ? { num: v.sub, a, z: a + 2 * 864e5, mid: m.id } : { num: "" }, ["subs." + m.id]: v.sub ? { num: v.sub, n: P.find(p => p.num === v.sub).name, d: m.d } : deleteField() }); toast(v.sub ? "حُدّد المشرف البديل" : "أُلغي البديل"); after?.(); });
}
page("meet", "اللقاء", async (r, [sid, mid, tab], ctx) => {
  const L = await loadSec(sid), m = L.meets.find(x => x.id === mid), { sec } = L;
  if (!m) { r.innerHTML = `<div class="card">${empty("لم يعد هذا اللقاء موجوداً.")}</div>`; return; }
  const [R, FX] = await Promise.all([roster(sid), fixes(sid).then(l => l.filter(x => x.ref === mid))]), ed = can(sec), wk = work(sec), past = m.d <= today(), path = `sections/${sid}/x/meets`;
  tab = tab || (past && !m.off ? "att" : "tp");
  ctx.head(`${dayN(m.d)} ${dm(m.d)}`, sec.name);
  const come = R.filter(s => CAME(s.r?.[mid])).length;
  r.innerHTML = `<section class="hero"><img class="fth" src="feather.svg" alt="">${heroTop(KIND[m.k], span(m.f, m.t) + (m.off ? "، ملغى" : m.d > today() ? "، " + inDays(m.d) : ""))}${whereH(m, sec)}<div class="hs"><div><b>${m.done ? `${come} <i>من ${R.length}</i>` : R.length}</b><span>${m.done ? "حضروا" : "الطلاب"}</span></div><div><b>${m.tp?.length || 0}</b><span>محاور</span></div></div>
   ${ed ? `<div class="row"><button class="btn hg" id="ed">تعديل اللقاء</button>${mgr() ? '<button class="btn hg" id="sp">المشرف</button>' : ""}</div>` : ""}</section>${seg([["att", "الحضور"], ["tp", "المحاور"]], tab)}${past && !m.off && (tab === "att" || m.tp?.length) ? fixBar(sec) : ""}${fixNote(FX.filter(x => (x.k === "run") === (tab === "tp")))}<div id="b" class="gap"></div>`;
  bindFix(r, sec, ctx.again);
  $$("[data-seg]", r).forEach(b => (b.onclick = () => { swap(`#meet/${sid}/${mid}/${b.dataset.seg}`); ctx.again(); }));
  const b = $("#b", r);
  if (tab === "tp") {
    const X = await runData(sid);
    if (m.tp?.length) bindRun(b, { [sid]: { sec, meets: L.meets, X } }, ctx.again);
    b.innerHTML = m.tp?.length ? `${runCard(sec, m, X)}${ed ? '<button class="btn" id="et">تعديل المحاور</button>' : ""}` : `<section class="card"><h2>برنامج اللقاء</h2>${empty(ed ? "أضف المحاور ووقت كل محور. يراها الطلاب قبل اللقاء." : "لم تُكتب المحاور بعد.")}${ed ? '<button class="btn mt" id="et">كتابة المحاور</button>' : ""}</section>`;
    if (ed) $("#et", b).onclick = async () => topicsEditor(m, { ...planOf(await get("plans/" + sec.term), await get(`sections/${sid}/x/plan`), L.term ? weekOf(L.term, m.d) : 0) }, X.photo?.m?.[mid] || {}, async (tp, ph) => { await upd(path, { [`m.${mid}.tp`]: tp }); if (JSON.stringify(ph) !== JSON.stringify(X.photo?.m?.[mid] || {})) await (X.photo ? upd(`sections/${sid}/x/photo`, { [`m.${mid}`]: ph }) : set(`sections/${sid}/x/photo`, { m: { [mid]: ph } })); toast("حُفظت المحاور"); ctx.again(); });
  } else if (m.off) b.innerHTML = `<div class="card">${empty("هذا اللقاء ملغى.")}</div>`;
  else if (!past) b.innerHTML = `<div class="card">${empty("يُفتح تسجيل الحضور يوم اللقاء.")}</div>`;
  else if (!R.length) b.innerHTML = `<div class="card">${empty("لا يوجد طلاب في الشعبة بعد.")}</div>`;
  else {
    const lb = `${dayN(m.d)} ${dm(m.d)}`, ed = wk, X = ed ? await hifzCtx(sid, L.term, sec) : null, a = Object.fromEntries(R.map(s => [s.num, s.r?.[mid] || ""]));
    // تسميع هذا اليوم تحت اسم الطالب الحاضر
    const rec = s => { const Q = qRows(s.q).filter(x => x.d === m.d).reverse(), on = ed && CAME(a[s.num]); return Q.length || on ? `<div class="qr">${Q.length ? `<button class="qt" data-qs aria-label="تسميع ${esc(s.name)}">${Q.map(x => `<span class="tag g-${x.g}">${esc(qName(x))}، ${QG[x.g]}${x.e === undefined ? "" : `، ${errT(x.e)}`}</span>`).join("")}</button>` : ""}${on ? `<button class="btn soft s" data-qn>${Q.length ? "تسميع آخر" : "تسميع"}</button>` : ""}</div>` : ""; };
    const row = s => { const v = a[s.num], q = v === "e" ? "p" : v === "b" ? "l" : v; return `<div class="ar" data-r="${s.num}"><div class="bt"><b class="b">${esc(s.name)}</b>${"pleb".includes(v || "-") ? `<label class="chk"><input type="checkbox" data-e ${"eb".includes(v || "-") ? "checked" : ""} ${ed ? "" : "disabled"}><span>غادر مبكراً</span></label>` : ""}</div><div class="at">${[["p", "حاضر"], ["l", "متأخر"], ["x", "بعذر"], ["a", "غائب"]].map(([k, l]) => `<button data-s="${k}" aria-pressed="${q === k}" ${ed ? "" : "disabled"}>${l}</button>`).join("")}</div>${rec(s)}</div>`; };
    b.innerHTML = `<section class="card"><div class="bt" style="margin-bottom:8px"><span class="mut" id="ct"></span>${ed ? '<button class="btn soft s" id="all">الباقي حاضر</button>' : ""}</div><div id="rs">${R.map(row).join("")}</div></section>${ed ? '<button class="btn svb" id="sv">حفظ الحضور</button>' : ""}`;
    const ct = () => ($("#ct", b).textContent = `سُجّل ${Object.values(a).filter(Boolean).length} من ${R.length}`);
    ct();
    let dirty = false; ctx.guard(() => dirty);
    const redraw = n => { const e = $(`[data-r="${n}"]`, b), t = document.createElement("div"); t.innerHTML = row(R.find(s => s.num === n)); e.replaceWith(t.firstChild); ct(); };
    if (ed) {
      $("#rs", b).addEventListener("click", e => { const q = e.target.closest("[data-qn],[data-qs]"); if (!q) return; const s = R.find(s => s.num === q.closest("[data-r]").dataset.r), up = () => redraw(s.num); "qn" in q.dataset ? qForm(sid, s, X, up, m.d) : qSheet(sid, s, true, X, up); });
      $("#rs", b).addEventListener("click", e => { const x = e.target.closest("[data-s]"); if (!x) return; const n = x.closest("[data-r]").dataset.r; a[n] = a[n] === x.dataset.s ? "" : x.dataset.s; dirty = true; redraw(n); });
      $("#rs", b).addEventListener("change", e => { if (!("e" in e.target.dataset)) return; const n = e.target.closest("[data-r]").dataset.r, late = "lb".includes(a[n]); a[n] = e.target.checked ? (late ? "b" : "e") : late ? "l" : "p"; dirty = true; });
      $("#all", b).onclick = () => R.forEach(s => !a[s.num] && ((a[s.num] = "p"), (dirty = true), redraw(s.num)));
      $("#sv", b).onclick = async e => {
        const left = R.filter(s => !a[s.num]).length, btn = e.currentTarget;
        if (left && !(await ask(`بقي ${cnt(left, "طالب", "طالبان", "طلاب", "طالباً")} بلا تسجيل. هل تحفظ؟`, "حفظ", false))) return;
        busy(btn, async () => {
          const C = R.filter(s => (s.r?.[mid] || "") !== a[s.num]), z = C.length ? await fx(sec, "att", mid, lb) : {};
          await batch([...C.map(s => ["upd", `sections/${sid}/st/${s.num}`, { ["r." + mid]: a[s.num], last: mid, ...z }]), ["upd", path, { [`m.${mid}.done`]: true, ...(m.savedOn ? {} : { [`m.${mid}.savedOn`]: today() }) }]]);
          dirty = false; toast("حُفظ الحضور"); ctx.again();
        });
      };
    }
    const miss = m.done ? R.filter(s => "ax".includes(s.r?.[mid] || "-")) : [];
    if (miss.length) b.insertAdjacentHTML("beforeend", `<section class="card"><h2>الاطمئنان على الغائبين</h2><ul class="ls">${miss.map(s => `<li><div class="gr">${esc(s.name)}<small>${ST[s.r[mid]]}</small></div>${s.phone ? `<a class="btn soft s" target="_blank" rel="noopener" href="${esc(waLink(s.phone, waAbsent(s, m)))}">${ICONS.wa}واتساب</a>` : ""}</li>`).join("")}</ul></section>`);
  }
  if (ed) $("#ed", r).onclick = () => form("تعديل اللقاء", [{ k: "d", l: "التاريخ", t: "date", req: 1, v: m.d }, { k: "f", l: "من", t: "time", req: 1, v: m.f, half: 1 }, { k: "t", l: "إلى", t: "time", req: 1, v: m.t, half: 1 }, ...(m.k === "on" ? [{ k: "link", l: "رابط خاص بهذا اللقاء", v: m.link, ph: "https://" }] : [{ k: "place", l: "مكان خاص بهذا اللقاء", v: m.place, max: 80, ph: sec.place || "" }]), { k: "off", l: "اللقاء ملغى", t: "chk", v: m.off }], async v => {
    if (v.t <= v.f) return toast("وقت النهاية يجب أن يكون بعد البداية", true), false;
    if (!okUrl(v.link)) return toast("الرابط يجب أن يبدأ بـ https://", true), false;
    await upd(path, Object.fromEntries(Object.entries({ ...v, moved: true }).map(([k, x]) => [`m.${mid}.${k}`, x]))); toast("حُفظ التعديل"); ctx.again();
  }, m.done ? {} : { del: "حذف اللقاء", onDel: async () => { if (!(await ask("حذف هذا اللقاء؟ إن كان من الجدول الثابت فالأفضل إلغاؤه.", "حذف"))) return false; await upd(path, { ["m." + mid]: deleteField() }); go("sec/" + sid); } });
  if ($("#sp", r)) $("#sp", r).onclick = async () => {
    const P = (await list("people", where("type", "==", "staff"))).sort(byName), sups = P.filter(p => (sec.staff || []).includes(p.num)), sa = Object.fromEntries(await Promise.all(sups.map(async p => [p.num, (await get(`staffAtt/${sec.term}_${p.num}`))?.r?.[`${sid}_${mid}`] || ""])));
    const sub = sec.sub?.mid === mid ? sec.sub.num : "";
    form("مشرفو اللقاء", [...sups.map(p => ({ k: "s" + p.num, l: p.name, t: "sel", req: 1, v: sa[p.num], o: [["", "لم يُسجَّل"], ...Object.entries(SST)] })), { k: "sub", l: "مشرف بديل لهذا اللقاء", t: "sel", v: sub, o: [["", "بلا بديل"], ...P.filter(p => !(sec.staff || []).includes(p.num)).map(p => [p.num, p.name])], h: "يدخل البديل إلى الشعبة يوم اللقاء واليوم الذي يليه فقط." }], async v => {
      const a = new Date(m.d + "T00:00").getTime();
      await batch([...sups.filter(p => v["s" + p.num] !== sa[p.num]).map(p => ["merge", `staffAtt/${sec.term}_${p.num}`, { num: p.num, term: sec.term, r: { [`${sid}_${mid}`]: v["s" + p.num] } }]), ...(v.sub !== sub ? [["upd", "sections/" + sid, { sub: v.sub ? { num: v.sub, a, z: a + 2 * 864e5, mid } : { num: "" }, ["subs." + mid]: v.sub ? { num: v.sub, n: P.find(p => p.num === v.sub).name, d: m.d } : deleteField() }]] : [])]);
      toast("تم الحفظ"); ctx.again();
    });
  };
});
export const waAbsent = (s, m) => { const n = s.name.split(" ")[0], d = `${dayN(m.d)} ${dm(m.d)}`; return `السلام عليكم ورحمة الله\n${s.r?.[m.id] === "x" ? `وصلنا عذر ${n} عن لقاء ${d}. نرجو له السلامة` : `نطمئن على ${n}، فقد غاب عن لقاء ${d}. نرجو أن يكون بخير`}، وننتظره في اللقاء القادم.\nنادي لقمان التربوي`; };
// محاور اللقاء: كل محور يبدأ حيث انتهى الذي قبله، ويمكن تغييره وترتيبه وحذفه
function topicsEditor(m, plan, photo, save) {
  let T = (m.tp || []).map((x, i) => { const k = keyOf(x, i); return { ...x, i: k, ph: k in photo, pn: photo[k] || "" }; });
  const next = () => { const f = T.length ? T.at(-1).t : m.f; return { i: uid(), n: "", x: "", f, t: toHM(Math.min(mins(f) + 30, Math.max(mins(m.t), mins(f) + 5))) }; };
  if (!T.length) T = [next()];
  sheet("محاور اللقاء", `<p class="mut sm">اللقاء من ${span(m.f, m.t)}</p>${plan.v || plan.q ? `<div class="al ok"><span style="flex:1">خطة الأسبوع: ${esc([plan.v, plan.q].filter(Boolean).join("، "))}</span><button class="btn s" id="fp">إضافة</button></div>` : ""}<div id="ts"></div><button class="btn soft mt" id="ad">إضافة محور</button><div class="row"><button class="btn" id="sv">حفظ المحاور</button></div>`, (w, close) => {
    const draw = () => {
      $("#ts", w).innerHTML = T.map((x, i) => `<div class="tpe"><div class="fs"><div class="f" style="margin:0"><label for="n${i}">المحور ${i + 1}</label><input id="n${i}" data-i="${i}" data-k="n" maxlength="80" placeholder="مثل: قيمة، سورة، لعبة" value="${esc(x.n)}"></div><div class="f half"><label for="f${i}">من</label><input id="f${i}" type="time" data-i="${i}" data-k="f" value="${x.f}"></div><div class="f half"><label for="t${i}">إلى</label><input id="t${i}" type="time" data-i="${i}" data-k="t" value="${x.t}"></div><div class="f"><label for="x${i}">التفاصيل <i class="opt">اختياري</i></label><textarea id="x${i}" rows="2" maxlength="500" data-i="${i}" data-k="x">${esc(x.x)}</textarea></div></div><label class="chk"><input type="checkbox" data-ph="${i}" ${x.ph ? "checked" : ""}>مناسب للتصوير</label><input id="p${i}" data-i="${i}" data-k="pn" maxlength="100" placeholder="ملاحظة للإعلام، اختياري" aria-label="ملاحظة للإعلام" value="${esc(x.pn)}" ${x.ph ? "" : "hidden"}><div class="r"><button class="ib" data-mv="${i}|-1" aria-label="تقديم المحور" ${i ? "" : "disabled"}><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button><button class="ib" data-mv="${i}|1" aria-label="تأخير المحور" ${i < T.length - 1 ? "" : "disabled"}><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button><span style="flex:1"></span><button class="link" data-rm="${i}">حذف</button></div></div>`).join("");
      $$("[data-i]", w).forEach(e => (e.oninput = () => (T[e.dataset.i][e.dataset.k] = e.value)));
      $$("[data-ph]", w).forEach(e => (e.onchange = () => { T[e.dataset.ph].ph = e.checked; $(`#p${e.dataset.ph}`, w).hidden = !e.checked; }));
      $$("[data-rm]", w).forEach(e => (e.onclick = () => (T.splice(e.dataset.rm, 1), draw())));
      // عند تبديل الترتيب يبقى زمن كل محور كما هو ويُعاد حساب البداية والنهاية
      $$("[data-mv]", w).forEach(e => (e.onclick = () => { const [i, s] = e.dataset.mv.split("|").map(Number), a = Math.min(i, i + s), f0 = T[a].f, p = T[a], q = T[a + 1], dp = mins(p.t) - mins(p.f), dq = mins(q.t) - mins(q.f); q.f = f0; q.t = toHM(mins(f0) + dq); p.f = q.t; p.t = toHM(mins(q.t) + dp); T[a] = q; T[a + 1] = p; draw(); }));
    };
    draw();
    $("#ad", w).onclick = () => { T.push(next()); draw(); $(`#n${T.length - 1}`, w).focus(); };
    if ($("#fp", w)) $("#fp", w).onclick = e => { T = T.filter(x => x.n || x.x); for (const n of [plan.v && "القيمة: " + plan.v, plan.q && "السورة: " + plan.q].filter(Boolean)) T.push({ ...next(), n }); e.currentTarget.closest(".al").remove(); draw(); };
    $("#sv", w).onclick = e => {
      const l = T.map(x => ({ i: x.i, n: x.n.trim(), x: (x.x || "").trim(), f: x.f, t: x.t })).filter(x => x.n || x.x);
      if (l.some(x => !x.n)) return toast("اكتب اسم كل محور", true);
      if (l.some(x => !x.f || !x.t || x.t <= x.f)) return toast("راجع أوقات المحاور: النهاية بعد البداية", true);
      l.sort((a, b) => a.f.localeCompare(b.f));
      if (l.some((x, i) => i && x.f < l[i - 1].t)) return toast("يوجد محوران متداخلان في الوقت", true);
      busy(e.currentTarget, async () => { await save(l, Object.fromEntries(T.filter(x => x.ph && l.some(y => y.i === x.i)).map(x => [x.i, x.pn.trim()]))); close(); });
    };
  });
}

// ملف الطالب عند المشرف: الاسم والصف والهاتف فقط، مع حضوره وملاحظاته
page("stu", "الطالب", async (r, [sid, num], ctx) => {
  const [L, s, nt, fxs] = await Promise.all([loadSec(sid), get(`sections/${sid}/st/${num}`), list(`sections/${sid}/notes`, where("num", "==", num)), fixes(sid), get(`sections/${sid}/x/hifz`)]), notes = nt.sort((a, b) => b.d.localeCompare(a.d)), o = statsAll(s, L.meets), ed = can(L.sec) && s.on !== false, wk = ed && work(L.sec), X = await hifzCtx(sid, L.term, L.sec), FX = fxs.filter(x => x.k === "q" && x.ref === num);
  ctx.head(s.name, L.sec.name);
  const al = alertsOf(o);
  r.innerHTML = `${s.on === false ? `<div class="al warn">${ICONS.out}<span>${outT(s)}. هذا سجله في ${esc(L.sec.name)}، للاطلاع فقط.</span></div>` : ""}${al.map(a => `<div class="al ${a[0]}">${ICONS.warn}<span>${a[1]}</span></div>`).join("")}
  <section class="card"><div class="bt"><div><div class="mut sm">الصف</div><b>${esc(s.grade || "—")}</b></div><div><div class="mut sm">هاتف التواصل</div><b><bdi>${esc(s.phone || "—")}</bdi></b></div></div>${s.phone ? `<div class="row"><a class="btn soft" href="tel:${esc(s.phone)}">${ICONS.phone}اتصال</a><a class="btn soft" target="_blank" rel="noopener" href="${esc(waLink(s.phone, al.length ? `السلام عليكم ورحمة الله\nنود التواصل معكم بخصوص ${s.name.split(" ")[0]}: ${al.map(a => a[1]).join("، ")}.\nنادي لقمان التربوي` : "السلام عليكم ورحمة الله\n"))}">${ICONS.wa}واتساب</a></div>` : ""}</section>
  ${recCard(o, L.meets, s)}
  ${s.on === false ? "" : stintsCard(s, L.sec, L.meets)}
  ${s.on === false ? "" : fixBar(L.sec)}${fixNote(FX)}${quranCard(s, wk ? '<button class="btn soft mt" id="aq">تسجيل تسميع</button>' : "", X.of(s), X.P)}
  <a class="btn soft" href="#report/${sid}/${num}">${ICONS.report}التقرير</a>
  <section class="card"><div class="bt"><h2>الملاحظات</h2>${ed ? '<button class="btn soft s" id="nn">إضافة</button>' : ""}</div>${notes.length ? `<ul class="ls">${notes.map(n => `<li><div class="gr"><div style="white-space:pre-line">${esc(n.t)}</div><small>${esc(n.byName)}، <bdi>${dm(n.d)}</bdi>، ${n.vis === "out" ? "يراها الأهل" : "داخلية"}</small></div>${ed && (mgr() || n.by === S.num) ? `<button class="link" data-dn="${n.id}">حذف</button>` : ""}</li>`).join("")}</ul>` : '<p class="mut mt">لا توجد ملاحظات.</p>'}</section>
  ${seeAll() ? `<a class="btn soft" href="#person/${num}">الملف الكامل</a>` : ""}`;
  bindFix(r, L.sec, ctx.again);
  if (wk) $("#aq", r).onclick = () => qForm(sid, s, X, ctx.again);
  if (ed) $("#nn", r).onclick = () => form("ملاحظة على " + s.name.split(" ")[0], [{ k: "t", l: "الملاحظة", t: "area", req: 1 }, { k: "vis", l: "من يراها؟", t: "sel", req: 1, o: [["in", "داخلية: المشرف والإدارة"], ["out", "ظاهرة للطالب وأهله"]] }], async v => { await add(`sections/${sid}/notes`, { num, t: v.t, vis: v.vis, by: S.num, byName: S.me.name, d: today() }); toast("حُفظت الملاحظة"); ctx.again(); });
  $$("[data-dn]", r).forEach(b => (b.onclick = async () => (await ask("حذف هذه الملاحظة؟", "حذف")) && busy(b, async () => { await del(`sections/${sid}/notes/${b.dataset.dn}`); ctx.again(); })));
});

// رئيسية المشرف
export async function supCards(secs, D = {}) {
  const top = [], H = (await Promise.all(secs.map(async (s, i) => {
    const [L, X, wp, R, tk0, ms, FX] = await Promise.all([loadSec(s.id), runData(s.id), termOf(s).then(t => weekPlan(s, t)), roster(s.id), get(`sections/${s.id}/x/tasks`), list(`sections/${s.id}/msgs`, orderBy("at", "desc"), limit(20)), fixes(s.id)]); D[s.id] = { sec: s, meets: L.meets, X }; top[i] = homeRun(s, L.meets, X, secs.length > 1);
    const n = nextMeet(L.meets), miss = undone(L).filter(m => m.id !== n?.id), tk = Object.keys(tk0?.t || {}), nm = ms.filter(m => !m.seen).length, w = R.reduce((c, x) => c + tk.filter(k => x.k?.[k] === "done").length, 0), al = R.map(x => [x, alertsOf(statsAll(x, L.meets))]).filter(x => x[1].length);
    return `<section class="hero"><img class="fth" src="feather.svg" alt="">${heroTop(s.name, L.term?.name ? esc(L.term.name) : "")}<div class="hs"><div><b>${R.length}</b><span>الطلاب</span></div><div><b>${L.meets.filter(m => m.done).length} <i>من ${L.meets.filter(m => !m.off).length}</i></b><span>لقاء مسجّل</span></div></div><div class="row"><a class="btn white" href="#sec/${s.id}">فتح الشعبة</a><a class="btn hg" href="#sec/${s.id}/tasks">المهام${w ? ` (${w})` : ""}</a></div></section>
    ${wp ? `<a class="card" style="color:inherit;text-decoration:none" href="#plan/${s.term}/${s.id}"><div class="mut sm">خطة هذا الأسبوع</div><b>${esc([wp.v, wp.q].filter(Boolean).join("، "))}</b></a>` : ""}
    ${nm ? `<a class="al ok" style="text-decoration:none" href="#sec/${s.id}/msgs">${ICONS.notes}<span>${nm === 1 ? "رسالة جديدة من الأهل" : `رسائل جديدة من الأهل: ${nm}`}</span></a>` : ""}
    ${fixNote(FX.filter(x => x.d >= addDays(today(), -3)), 2)}
    ${miss.slice(-2).map(m => `<a class="al warn" style="text-decoration:none" href="#meet/${s.id}/${m.id}/att">${ICONS.warn}<span>سجّل حضور لقاء ${dayN(m.d)} <bdi>${dm(m.d)}</bdi></span></a>`).join("")}
    ${n ? `<section class="card"><div class="mr">${dayBox(n)}<div><div class="mut sm">اللقاء القادم، ${inDays(n.d)}</div><h2>${KIND[n.k]}، ${span(n.f, n.t)}</h2></div></div>${whereH(n, s)}<div class="row">${n.d === today() ? `<a class="btn" href="#meet/${s.id}/${n.id}/att">تسجيل الحضور</a>` : ""}<a class="btn ${n.d === today() || n.tp?.length ? "soft" : ""}" href="#meet/${s.id}/${n.id}/tp">${n.tp?.length ? "المحاور" : "كتابة المحاور"}</a></div></section>` : ""}
    ${al.length ? `<section class="card"><h2>يحتاجون متابعة</h2>${al.map(([x, a]) => `<a class="lr" href="#stu/${s.id}/${x.num}"><div class="gr"><b>${esc(x.name)}</b><small>${a.map(y => y[1]).join("، ")}</small></div>${ICONS.chev}</a>`).join("")}</section>` : ""}`;
  }))).join("");
  return [top.join(""), H];
}
