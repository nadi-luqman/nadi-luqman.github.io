// الرئيسية: لكل دور ما يحتاج إليه الآن، وكل سطر يفتح مكانه
import { count, get, limit, list, orderBy, where } from "./fb.js";
import { ICONS } from "./icons.js";
import { dot, page, shorts } from "./nav.js";
import { ROLES, S, has, isMedia, isStu, mgr, seeAll } from "./state.js";
import { addDays, byName, cnt, dayN, dm, esc, feeInfo, inFund, money, today } from "./util.js";
import { unsent } from "./money.js";
import { empty, tag } from "./ui.js";
import { studentHome } from "./student.js";
import { loadSec, mySections, supCards, undone } from "./sec.js";
import { staffHomeComps } from "./comps.js";
import { bindRun, shootHome } from "./run.js";
import { openReqs } from "./reqs.js";
const line = (h, ic, t, d, x = "") => `<a class="lr" href="#${h}"><span class="ic">${ICONS[ic]}</span><div class="gr"><b>${t}</b><small>${d}</small></div>${x}${ICONS.chev}</a>`;
const newApps = () => list("apps", where("st", "==", "new"));
const lateFees = async () => (S.term ? (await list("fees", where("term", "==", S.term.id))).map(f => ({ ...f, i: feeInfo(f) })).filter(f => f.i.late > 0).sort((a, b) => b.i.late - a.i.late) : []);

// مدير النادي ومدير المؤسسة
async function leadHome() {
  const t = S.term, secs = t ? (await list("sections", where("term", "==", t.id))).sort(byName) : [];
  const [apps, late, msgs, miss, n, comps, rq, us] = await Promise.all([newApps(), lateFees(), list("msgs", orderBy("at", "desc"), limit(40)).then(l => l.filter(m => !m.seen).length), Promise.all(secs.map(async s => [s, undone(await loadSec(s.id)).length])).then(l => l.filter(x => x[1])), secs.length ? count("people", where("sec", "in", secs.map(s => s.id).slice(0, 30))) : 0, staffHomeComps(secs, true), openReqs(), has("finance") ? unsent() : []]);
  const L = [
    apps.length && line("apps", "apps", "طلبات تسجيل جديدة", "تنتظر المراجعة", tag(apps.length, "bad")),
    rq.length && line("reqs", "edit", "طلبات تعديل البيانات", "تنتظر المراجعة", tag(rq.length, "bad")),
    ...miss.slice(0, 4).map(([s, k]) => line(`sec/${s.id}/meets`, "meetings", esc(s.name), `${cnt(k, "لقاء", "لقاءان", "لقاءات", "لقاءً")} بلا تسجيل حضور`, tag(k, "warn"))),
    miss.length > 4 && line("sups/" + t.id, "overview", "شعب أخرى لم تسجّل الحضور", "متابعة المشرفين", tag(miss.length - 4, "warn")),
    late.length && line("fees/" + t.id + "/late", "fees", "أقساط متأخرة", money(late.reduce((s, f) => s + f.i.late, 0)), tag(late.length, "warn")),
    ...us.map(usLine),
    msgs && line("msgs", "notes", "ملاحظات من الأهل", "لم تُقرأ بعد", tag(msgs, "bad")),
  ].filter(Boolean);
  const todo = `<section class="card"><h2>${mgr() ? "يحتاج إلى عملك" : "يحتاج إلى متابعة"}</h2>${L.join("") || '<p class="mut mt">لا شيء ينتظرك الآن.</p>'}</section>`;
  return `${t ? "" : `<section class="card"><h2>لا يوجد فصل جارٍ</h2>${mgr() ? '<a class="btn mt" href="#terms">تجهيز الفصل</a>' : ""}</section>`}${t || L.length ? todo : ""}${comps}${t ? `<section class="card"><a class="lr" href="#term/${t.id}"><div class="gr"><h2>${esc(t.name)}</h2><small>${cnt(n, "طالب", "طالبان", "طلاب", "طالباً")} في ${cnt(secs.length, "شعبة", "شعبتين", "شعب", "شعبة").replace("واحد", "واحدة")}</small></div>${ICONS.chev}</a>${secs.map(s => `<a class="lr" href="#sec/${s.id}"><div class="gr"><b>${esc(s.name)}</b><small>${esc(s.supNames || "بلا مشرف")}</small></div>${ICONS.chev}</a>`).join("")}</section>` : ""}`;
}
async function regHome() {
  const [N, rq] = await Promise.all([newApps(), openReqs()]), L = N.sort((a, b) => (a.at?.seconds || 0) - (b.at?.seconds || 0));
  return `<section class="card"><div class="bt"><h2>طلبات التسجيل الجديدة</h2>${tag(L.length, L.length ? "bad" : "ok")}</div>${L.length ? `<ul class="ls">${L.slice(0, 5).map(a => `<li><div class="gr"><b class="b">${esc(a.name)}</b><small>الصف ${esc(a.grade)}، ${esc(a.school)}</small></div></li>`).join("")}</ul>` : '<p class="mut mt">لا توجد طلبات تنتظر المراجعة.</p>'}<div class="row">${L.length ? '<a class="btn" href="#apps">مراجعة الطلبات</a>' : ""}<a class="btn soft" href="#people">الأعضاء</a></div></section>${rq.length ? `<section class="card">${line("reqs", "edit", "طلبات تعديل البيانات", "تنتظر المراجعة", tag(rq.length, "bad"))}</section>` : ""}`;
}
const usLine = x => line("act/" + x.a.id, "star", "نشاط لم يُرحَّل: " + esc(x.a.t), `${x.net < 0 ? "عجز" : "باقي"} ${money(Math.abs(x.net))}`);
async function finHome() {
  const [late, F, us] = await Promise.all([lateFees(), list("fund").then(l => l.filter(inFund)), unsent()]), bal = F.reduce((s, x) => s + (x.k === "in" ? x.a : -x.a), 0), last = F.sort((a, b) => b.d.localeCompare(a.d)).slice(0, 5);
  return `<section class="hero"><img class="fth" src="feather.svg" alt=""><div class="hh"><div><p>رصيد الصندوق</p><h2 style="font-size:34px"><bdi>${money(bal)}</bdi></h2></div></div><div class="row"><a class="btn white" href="#fees">الأقساط</a><a class="btn hg" href="#fund">الصندوق</a></div></section>${us.length ? `<section class="card">${us.map(usLine).join("")}</section>` : ""}
  <section class="card"><div class="bt"><h2>أقساط متأخرة</h2>${tag(late.length, late.length ? "bad" : "ok")}</div>${late.length ? late.slice(0, 6).map(f => `<a class="lr" href="#fee/${f.id}"><div class="gr"><b>${esc(f.name)}</b><small>متأخر ${money(f.i.late)}</small></div>${ICONS.chev}</a>`).join("") + (late.length > 6 ? `<a class="btn soft mt" href="#fees/${S.term.id}/late">كل المتأخرين</a>` : "") : '<p class="mut mt">لا يوجد متأخرون.</p>'}</section>
  <section class="card"><h2>آخر الحركات</h2>${last.length ? `<ul class="ls">${last.map(x => `<li><div class="gr">${esc(x.t)}<small>${dayN(x.d)} <bdi>${dm(x.d)}</bdi></small></div><b style="color:var(${x.k === "in" ? "--acc" : "--bad"})"><bdi>${x.k === "in" ? "+" : "−"}${money(x.a)}</bdi></b></li>`).join("")}</ul>` : '<p class="mut mt">لا توجد حركات بعد.</p>'}</section>`;
}
async function mediaHome() {
  const L = (await list("ann")).sort((a, b) => (b.d + b.id).localeCompare(a.d + a.id)).slice(0, 3);
  return `${await shootHome()}<section class="card"><h2>آخر إعلانات النادي</h2>${L.length ? L.map(a => `<a class="lr" href="#ann"><div class="gr"><b>${esc(a.t)}</b><small><bdi>${dm(a.d)}</bdi></small></div>${ICONS.chev}</a>`).join("") : '<p class="mut mt">لا توجد إعلانات بعد.</p>'}<a class="btn mt" href="#ann/new">إعلان جديد</a></section>`;
}
// أقرب نشاط خلال أسبوع: يظهر موعده على أيقونة الأنشطة
const nearAct = async () => { const t = today(), a = (await list("acts").catch(() => [])).filter(x => x.d >= t && x.d <= addDays(t, 7) && ["open", "shut"].includes(x.st)).sort((x, y) => x.d.localeCompare(y.d))[0]; return a ? (a.d === t ? "اليوم" : a.d === addDays(t, 1) ? "غداً" : dayN(a.d)) : ""; };
// سطر العضو وزر بطاقته، وتحته اختصارات الدور. في الكمبيوتر تكفي القائمة الجانبية عن الاختصارات
async function strip(mine, own) {
  const L = shorts(mine), near = L.length ? await nearAct() : "", role = (S.me.roles || []).map(x => ROLES[x]?.[0]).concat(mine ? (own ? "مشرف" : "مشرف بديل") : []).filter(Boolean).join("، ") || "مشرف";
  S.dots.acts = !!near;
  return `<section class="card idc"><div class="idr"><div class="gr"><b><bdi>${S.num}</bdi></b><small>${esc(role)}</small></div><button class="btn soft s" data-card>${ICONS.card}بطاقتي</button></div>${L.length ? `<nav class="scs ${L.length < 3 ? "few" : ""}" aria-label="اختصارات">${L.map(([k, t, ic, h]) => `<a href="#${h}" data-t="${k}"><i>${ICONS[ic]}</i><span>${t}${k === "acts" && near ? `<small>${near}</small>` : ""}</span></a>`).join("")}</nav>` : ""}</section>`;
}
page("home", "الرئيسية", async (r, _, ctx) => {
  if (isStu()) return studentHome(r, ctx);
  const secs = await mySections();
  ctx.head("أهلاً " + S.me.name.split(" ")[0], new Date().getHours() < 12 ? "صباح الخير" : "مساء الخير");
  const D = {}, J = [strip(secs.length, secs.some(s => (s.staff || []).includes(S.num))), secs.length ? supCards(secs, D) : ["", ""], seeAll() ? leadHome() : secs.length ? staffHomeComps(secs) : "", !seeAll() && has("reg") ? regHome() : "", !seeAll() && has("finance") ? finHome() : "", isMedia() || (!seeAll() && has("media")) ? mediaHome() : ""], all = (S.full = Promise.all(J)), SK = '<div class="sk"></div>';
  // في لقطة الفتح: إن انتهت الكتابة قبل البيانات، يظهر الجاهز الآن ويكتمل الباقي في مكانه
  const late = S.op && (await Promise.race([all.then(() => 0, () => 0), S.op.then(() => 1)]));
  const [st, [run, own2], ...P] = await (late ? Promise.all(J.map((p, k) => Promise.race([p, Promise.resolve(k === 1 ? ["", SK] : SK)]).catch(() => ""))) : all);
  if (late) all.then(() => setTimeout(() => r.isConnected && ctx.again(), 60), () => ctx.again());
  const own = secs.length && S.term && !seeAll() ? '<a class="btn soft" href="#mine">التزامي كمشرف</a>' : "";
  r.innerHTML = run + st + (own2 + P.join("") + own || `<div class="card">${empty("لم تُسند إليك شعبة بعد.")}</div>`);
  setTimeout(dot);
  if (secs.length) bindRun(r, D, ctx.again);
});
