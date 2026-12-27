// صفحة التقارير: تقرير واحد لكل موضوع، ولكل المدد
import { get, list, where } from "./fb.js";
import { ICONS } from "./icons.js";
import { go, page } from "./nav.js";
import { S, has, isStu, seeAll } from "./state.js";
import { $, $$, byName, cnt, dmy, esc, feeInfo, hisTask, inFund, joined, meetList, stats, today } from "./util.js";
import { empty } from "./ui.js";
import { taskList } from "./student.js";
import { mySections } from "./sec.js";
import { REP, inR, perNav, perBind, range } from "./plan.js";
import { QG, hifzAll, qRows } from "./hifz.js";
import { terms } from "./lead.js";
import { staffComps, topOf } from "./comps.js";
import { runRate } from "./run.js";
import { bindOut, fmt, outBtns } from "./out.js";
const row = (h, ic, t, d) => `<a class="lr" href="#${h}"><span class="ic">${ICONS[ic]}</span><div class="gr"><b>${t}</b><small>${d}</small></div>${ICONS.chev}</a>`;
const avg = L => { const l = L.filter(x => x != null); return l.length ? l.reduce((a, x) => a + x, 0) / l.length : null; }, div = (a, b) => (b ? a / b : null), sum = (L, f) => L.reduce((a, x) => a + (f(x) || 0), 0);
const top = seeAll, KINDS = {
  club: ["النادي", "overview", "ملخص عام ومقارنة الشعب", top, club], att: ["الحضور", "attendance", "نسبة كل شعبة، والأكثر غياباً", () => !isStu(), att], hifz: ["الحفظ", "notes", "الإنجاز والتقديرات، ومن يحتاج متابعة", () => !isStu(), hifz],
  sups: ["المشرفون", "roles", "الحضور والبدلاء وكتابة المحاور", top, sups], fin: ["المالية", "fund", "الأقساط والمتأخرون وحركة الصندوق", () => top() || has("finance"), fin], mem: ["الأعضاء", "members", "الحسابات والمنسحبون والمنتقلون", top, mem], act: ["الأنشطة والمسابقات", "star", "المشاركون والنتائج والمالية", top, act],
};
const secsOf = async t => (seeAll() ? (await list("sections", where("term", "==", t.id))).sort(byName) : (await mySections()).filter(s => s.term === t.id).sort(byName));
const allowed = async t => { const own = !seeAll() && (await secsOf(t)).length; return Object.entries(KINDS).filter(([k, x]) => x[3]() && (seeAll() || k === "fin" || own)); };
page("reports", "التقارير", async (r, [tid], ctx) => {
  const t = tid ? await get("terms/" + tid) : S.term, T = seeAll() ? (await terms()).filter(x => x.st !== "draft") : [];
  if (!t) { r.innerHTML = `<div class="card">${empty("لا يوجد فصل جارٍ.")}</div>`; return; }
  ctx.head("التقارير", t.name);
  const A = await allowed(t), secs = await secsOf(t);
  r.innerHTML = `${T.length > 1 ? `<select id="t" aria-label="الفصل">${T.map(x => `<option value="${x.id}" ${x.id === t.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>` : ""}<section class="card">${A.map(([k, x]) => row(`rep/${k}/${t.id}`, x[1], x[0], x[2])).join("") || empty("لا توجد تقارير لحسابك.")}</section>${secs.length ? `<section class="card"><h2 class="gh">تقرير شعبة وطلابها</h2>${secs.map(s => row(`report/${s.id}/all`, "report", esc(s.name), "اضغط اسم الطالب داخله لتقريره")).join("")}</section>` : ""}`;
  if ($("#t", r)) $("#t", r).onchange = e => go("reports/" + e.target.value);
});
page("rep", "التقرير", async (r, [k, tid], ctx) => {
  const t = tid ? await get("terms/" + tid) : S.term, K = KINDS[k];
  if (!t || !K || !(await allowed(t)).some(x => x[0] === k)) throw Object.assign(new Error("no"), { code: "permission-denied" });
  const end = today() < t.to ? today() : t.to; REP.d ||= end; if (REP.d > t.to || REP.d < t.from) REP.d = end < t.from ? t.from : end;
  const g = range(REP.k, REP.d, t); const nm = "تقرير " + K[0].replace("المشرفون", "المشرفين"); ctx.head(nm, t.name);
  const B = await K[4](t, g), P = B.filter(b => !b.x);
  r.innerHTML = `${perNav(g, t, end)}${outBtns}${P.map(b => b.k ? `<section class="card"><div class="k3 kn" style="margin:0">${b.k.map(([a, v]) => `<div><b><bdi>${esc(fmt(v))}</bdi></b><span>${esc(a)}</span></div>`).join("")}</div></section>` : `<section class="card"><h2>${esc(b.h)}</h2>${b.l ? `<ul class="ls">${b.l.map(([a, v]) => `<li><div class="gr">${esc(a)}</div><b><bdi>${esc(fmt(v))}</bdi></b></li>`).join("")}</ul>` : b.t.length > 1 ? `<div class="tw"><table class="tb2"><thead><tr>${b.t[0].map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${b.t.slice(1, 61).map((x, i) => `<tr>${x.map((c, j) => `<td>${!j && b.a?.[i] ? `<a href="#${esc(b.a[i])}">${esc(fmt(c))}</a>` : `<bdi>${esc(fmt(c))}</bdi>`}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${b.t.length > 61 ? `<p class="mut sm mt">و${b.t.length - 61} غيرهم في الملف.</p>` : ""}` : `<p class="mut mt">${esc(b.e || "لا يوجد شيء في هذه المدة.")}</p>`}</section>`).join("")}`;
  perBind(r, g, ctx);
  bindOut(r, () => [nm, g.l === t.name ? t.name : `${g.l}، ${t.name}`, B.map(b => (b.k ? { h: "الملخص", l: b.k } : b)).filter(b => !b.t || b.t.length > 1), `luqman-${k}-${g.a}`]);
});

// ---------- البيانات المشتركة ----------
// لكل شعبة: لقاءاتها في المدة، ونسبة حضورها من سجلها هي، ولكل طالب حضوره في كل شعبه
async function gather(t, g) {
  const secs = await secsOf(t), HP = hifzAll(t, secs);
  return Promise.all(secs.map(async (s, i) => {
    const [st, x, tk] = await Promise.all([list(`sections/${s.id}/st`), get(`sections/${s.id}/x/meets`), get(`sections/${s.id}/x/tasks`)]), Hz = await HP, all = meetList(x, t.hol), M = all.filter(m => !m.off && inR(m.d, g) && m.d <= today()), T = taskList(tk).filter(k => inR(k.due, g) && k.due <= today());
    const own = st.map(z => stats(z, M)), L = st.filter(z => z.on !== false).sort(byName).map(z => { const [z2, A] = joined(z, all), o = stats(z2, A.filter(m => !m.off && inR(m.d, g))), K = T.filter(k => hisTask(k, z)); return { ...z, sec: s, o, kn: K.length, ok: K.filter(k => z.k?.[k.id] === "ok").length }; });
    return { s, st, M, L, done: M.filter(m => m.done).length, att: div(sum(own, o => o.came), sum(own, o => o.base)), tasks: div(sum(L, z => z.ok), sum(L, z => z.kn)), hz: Hz[i] };
  }));
}
const who = async ids => Object.fromEntries((await Promise.all(ids.map(n => get("people/" + n).catch(() => null)))).filter(Boolean).map(p => [p.num, p.name]));

async function club(t, g) {
  const [A, F, fund] = await Promise.all([gather(t, g), list("fees", where("term", "==", t.id)), list("fund")]), L = A.flatMap(a => a.L), I = F.map(f => ({ ...f, i: feeInfo(f) })), fd = fund.filter(x => inFund(x) && inR(x.d, g)), all = div(sum(A.flatMap(a => a.st.map(z => stats(z, a.M))), o => o.came), sum(A.flatMap(a => a.st.map(z => stats(z, a.M))), o => o.base));
  return [
    { k: [["الطلاب", L.length], ["الشعب", A.length], ["الحضور", { p: all }], ["إنجاز المهام", { p: div(sum(L, z => z.ok), sum(L, z => z.kn)) }], ["إنجاز الحفظ", { p: avg(A.map(a => a.hz.pct)) }], ["لقاءات مسجّلة", `${sum(A, a => a.done)} من ${sum(A, a => a.M.length)}`]] },
    { v: 1, h: "مقارنة الشعب", t: [["الشعبة", "الطلاب", "الحضور", "المهام", "الحفظ"], ...A.map(a => [a.s.name, a.L.length, { p: a.att }, { p: a.tasks }, { p: a.hz.pct }])], a: A.map(a => `report/${a.s.id}/all`) },
    { x: 1, h: "الشعب", t: [["الشعبة", "المشرف", "الطلاب", "لقاءات المدة", "المسجّل منها", "الحضور", "المهام", "الحفظ"], ...A.map(a => [a.s.name, a.s.supNames || "", a.L.length, a.M.length, a.done, { p: a.att }, { p: a.tasks }, { p: a.hz.pct }])] },
    { h: "المالية (د.أ)", l: [["المطلوب للفصل", { m: sum(I, f => f.net) }], ["المدفوع", { m: sum(I, f => f.paid) }], ["الباقي", { m: sum(I, f => f.i.rest) }], ["المتأخر منه", { m: sum(I, f => f.i.late) }], ["وارد الصندوق في المدة", { m: sum(fd.filter(x => x.k === "in"), x => x.a) }], ["صادر الصندوق في المدة", { m: sum(fd.filter(x => x.k === "out"), x => x.a) }]] },
  ];
}
async function att(t, g) {
  const A = await gather(t, g), L = A.flatMap(a => a.L), miss = L.filter(z => z.o.a || z.o.x).sort((a, b) => b.o.a - a.o.a || b.o.x - a.o.x || byName(a, b)), one = A.length === 1;
  return [
    { k: [["الحضور", { p: one ? A[0].att : div(sum(L, z => z.o.came), sum(L, z => z.o.base)) }], ["الغياب", sum(L, z => z.o.a)], ["بعذر", sum(L, z => z.o.x)], ["التأخر", sum(L, z => z.o.late)], ["لقاءات مسجّلة", `${sum(A, a => a.done)} من ${sum(A, a => a.M.length)}`], ["بلا أي غياب", L.filter(z => z.o.n && !z.o.a && !z.o.x).length]] },
    ...(one ? [] : [{ h: "الشعب", t: [["الشعبة", "الطلاب", "اللقاءات", "الحضور"], ...A.map(a => [a.s.name, a.L.length, `${a.done} من ${a.M.length}`, { p: a.att }])], a: A.map(a => `report/${a.s.id}/all`) }]),
    { v: 1, h: "الأكثر غياباً", e: "لا غياب في هذه المدة.", t: [["الاسم", ...(one ? [] : ["الشعبة"]), "غياب", "بعذر", "الحضور"], ...miss.slice(0, 20).map(z => [z.name, ...(one ? [] : [z.sec.name]), z.o.a, z.o.x, { p: z.o.pct }])], a: miss.map(z => `stu/${z.sec.id}/${z.num}`) },
    { x: 1, h: "كل الطلاب", t: [["الاسم", "الرقم", "الشعبة", "اللقاءات", "حضر", "غياب", "بعذر", "تأخر", "مغادرة مبكرة", "الحضور"], ...L.map(z => [z.name, z.num, z.sec.name, z.o.n, z.o.came, z.o.a, z.o.x, z.o.late, z.o.early, { p: z.o.pct }])] },
  ];
}
async function hifz(t, g) {
  const A = await hifzAll(t, await secsOf(t)), L = A.flatMap(a => a.L).map(z => ({ ...z, R: qRows(z.q).filter(x => inR(x.d, g)) })), Q = L.flatMap(z => z.R), P = L.filter(z => z.H.n), low = P.slice().sort((a, b) => a.H.pct - b.H.pct || byName(a, b)), one = A.length === 1, er = z => { const E = z.R.filter(x => x.e !== undefined); return E.length ? Math.round((sum(E, x => x.e) / E.length) * 10) / 10 : ""; };
  return [
    { k: [["متوسط الإنجاز", { p: avg(P.map(z => z.H.pct)) }], ["أتمّوا المطلوب", P.filter(z => z.H.done === z.H.n).length], ["تسميع في المدة", Q.length], ...Object.entries(QG).map(([k, l]) => [l, Q.filter(x => x.g === k).length])] },
    ...(one ? [] : [{ h: "الشعب", t: [["الشعبة", "الطلاب", "الإنجاز", "أتمّوا"], ...A.map(a => [a.s.name, a.L.length, { p: a.pct }, a.L.filter(z => z.H.n && z.H.done === z.H.n).length])], a: A.map(a => `quran/${a.s.id}`) }]),
    { v: 1, h: "يحتاجون متابعة", e: P.length ? "" : "حدّد المطلوب من الحفظ أولاً.", t: [["الاسم", ...(one ? [] : ["الشعبة"]), "السور", "الإنجاز", "تسميع"], ...low.filter(z => z.H.done < z.H.n).slice(0, 20).map(z => [z.name, ...(one ? [] : [z.sec.name]), `${z.H.done} من ${z.H.n}`, { p: z.H.pct }, z.R.length])], a: low.filter(z => z.H.done < z.H.n).map(z => `stu/${z.sec.id}/${z.num}`) },
    { x: 1, h: "كل الطلاب", t: [["الاسم", "الرقم", "الشعبة", "السور المنجزة", "المطلوب", "الإنجاز", "تسميعات المدة", "متوسط الأخطاء", "آخر تسميع", "آخر تقدير"], ...L.map(z => [z.name, z.num, z.sec.name, z.H.done, z.H.n, { p: z.H.n ? z.H.pct : null }, z.R.length, er(z), z.last ? dmy(z.last.d) : "", z.last ? QG[z.last.g] : ""])] },
  ];
}
async function sups(t, g) {
  const secs = await secsOf(t), O = {}, subs = [], N = await who([...new Set(secs.flatMap(s => s.staff || []))]);
  for (const s of secs) {
    const M = meetList(await get(`sections/${s.id}/x/meets`), t.hol).filter(m => !m.off && inR(m.d, g) && m.d <= today()), rr = runRate(M.filter(m => m.d < today()), await get(`sections/${s.id}/x/run`).catch(() => null));
    for (const n of s.staff || []) { const a = (await get(`staffAtt/${t.id}_${n}`))?.r || {}, o = (O[n] ||= { name: N[n] || n, secs: [], n: 0, p: 0, l: 0, x: 0, a: 0, tp: 0, done: 0, rn: 0, rk: 0 }); o.secs.push(s.name); o.rn += rr.n; o.rk += rr.ok; for (const m of M) { o.n++; const v = a[`${s.id}_${m.id}`]; if (v) o[v]++; if (m.tp?.length) o.tp++; if (m.done) o.done++; } }
    for (const [mid, b] of Object.entries(s.subs || {})) if (inR(b.d, g)) subs.push([dmy(b.d), s.name, b.n, b.d]);
  }
  const L = Object.values(O).sort(byName), reg = o => o.p + o.l + o.x + o.a;
  return [
    { k: [["المشرفون", L.length], ["حضورهم", { p: div(sum(L, o => o.p + o.l), sum(L, reg)) }], ["كتابة المحاور", { p: div(sum(L, o => o.tp), sum(L, o => o.n)) }], ["تنفيذ المحاور", { p: div(sum(L, o => o.rk), sum(L, o => o.rn)) }], ["غياب واعتذار", sum(L, o => o.a + o.x)], ["بدلاء", subs.length]] },
    { v: 1, h: "المشرفون", e: "لم يُعيَّن مشرفون بعد.", t: [["الاسم", "حضور", "غياب", "كتابة", "تنفيذ"], ...L.map(o => [o.name, { p: div(o.p + o.l, reg(o)) }, o.a + o.x, { p: div(o.tp, o.n) }, { p: div(o.rk, o.rn) }])] },
    { x: 1, h: "تفصيل المشرفين", t: [["الاسم", "الشعب", "اللقاءات", "حاضر", "متأخر", "معتذر", "غائب", "كتب المحاور", "المحاور المنفذة", "من", "سجّل حضور الطلاب"], ...L.map(o => [o.name, o.secs.join("، "), o.n, o.p, o.l, o.x, o.a, o.tp, o.rk, o.rn, o.done])] },
    { h: "المشرفون البدلاء", e: "لا بدلاء في هذه المدة.", t: [["البديل", "الشعبة", "التاريخ"], ...subs.sort((a, b) => a[3].localeCompare(b[3])).map(x => [x[2], x[1], x[0]])] },
  ];
}
async function fin(t, g) {
  const [F0, all, AC] = await Promise.all([list("fees", where("term", "==", t.id)), list("fund"), list("acts")]), fund = all.filter(inFund), wait = AC.filter(a => !a.cl).map(a => [a, all.filter(x => x.act === a.id && !x.net)]).filter(x => x[1].length), F = F0.map(f => ({ ...f, i: feeInfo(f) })).sort(byName), late = F.filter(f => f.i.late > 0).sort((a, b) => b.i.late - a.i.late), D = fund.filter(x => inR(x.d, g)).sort((a, b) => a.d.localeCompare(b.d)), of = (L, k) => sum(L.filter(x => x.k === k), x => x.a);
  return [
    { k: [["المطلوب للفصل", { m: sum(F, f => f.net) }], ["المدفوع", { m: sum(F, f => f.paid) }], ["الباقي", { m: sum(F, f => f.i.rest) }], ["وارد المدة", { m: of(D, "in") }], ["صادر المدة", { m: of(D, "out") }], ["رصيد الصندوق", { m: of(fund, "in") - of(fund, "out") }]] },
    { h: "المتأخرون (د.أ)", e: "لا يوجد متأخرون.", t: [["الاسم", "المطلوب", "المدفوع", "المتأخر"], ...late.map(f => [f.name, { m: f.net }, { m: f.paid }, { m: f.i.late }])], a: late.map(f => "fee/" + f.id) },
    { h: "حركة الصندوق (د.أ)", t: [["البيان", "التاريخ", "وارد", "صادر"], ...D.map(x => [x.t, dmy(x.d), x.k === "in" ? { m: x.a } : "", x.k === "out" ? { m: x.a } : ""])] },
    ...(wait.length ? [{ h: "أنشطة لم تُرحَّل بعد (د.أ)", t: [["النشاط", "التاريخ", "الصافي"], ...wait.map(([a, M]) => [a.t, dmy(a.d), { m: of(M, "in") - of(M, "out") }])], a: wait.map(x => "act/" + x[0].id) }] : []),
    { x: 1, h: "أقساط كل الطلاب", t: [["الاسم", "الرقم", "الرسوم", "الخصم", "السبب", "المطلوب", "المدفوع", "الباقي", "المتأخر", "طريقة الدفع"], ...F.map(f => [f.name, f.num, { m: f.base }, { m: f.base - f.net }, f.dnote || "", { m: f.net }, { m: f.paid }, { m: f.i.rest }, { m: f.i.late }, f.plan?.length ? "تقسيط" : "دفعة واحدة"])] },
  ];
}
async function mem(t, g) {
  const [P, NL, secs] = await Promise.all([list("people"), list("numbers"), secsOf(t)]), on = Object.fromEntries(NL.map(n => [n.id, n.on])), SN = Object.fromEntries(secs.map(s => [s.id, s.name])), st = P.filter(p => p.type === "stu").sort(byName), staff = P.filter(p => p.type === "staff"), act = st.filter(p => !["منسحب", "احتياط"].includes(p.status)), off = act.filter(p => !on[p.num]), left = st.filter(p => p.status === "منسحب" && (!p.left || inR(p.left, g)));
  const mv = (await Promise.all(secs.map(s => list(`sections/${s.id}/st`).then(l => l.filter(z => z.out?.to && inR(z.out.d, g)).map(z => [z.name, s.name, z.out.n, z.out.d]))))).flat().sort((a, b) => a[3].localeCompare(b[3])).map(x => [...x.slice(0, 3), dmy(x[3])]);
  return [
    { k: [["الطلاب", act.length], ["المشرفون والإداريون", staff.length], ["حسابات مفعّلة", `${act.length - off.length} من ${act.length}`], ["سُجّلوا في المدة", st.filter(p => p.joined && inR(p.joined, g)).length], ["منسحبون", left.length], ["احتياط", st.filter(p => p.status === "احتياط").length]] },
    { h: "لم يفعّلوا حساباتهم", e: "كل الطلاب فعّلوا حساباتهم.", t: [["الاسم", "الرقم", "الشعبة"], ...off.map(p => [p.name, p.num, SN[p.sec] || "بلا شعبة"])], a: off.map(p => "person/" + p.num) },
    { h: "المنتقلون", e: "لم ينتقل أحد في هذه المدة.", t: [["الاسم", "من", "إلى", "التاريخ"], ...mv] },
    { h: "المنسحبون", e: "لا منسحبين في هذه المدة.", t: [["الاسم", "الرقم", "التاريخ"], ...left.map(p => [p.name, p.num, p.left ? dmy(p.left) : ""])], a: left.map(p => "person/" + p.num) },
    { x: 1, h: "كل الطلاب", t: [["الاسم", "الرقم", "الصف", "الشعبة", "الحالة", "الحساب", "تاريخ التسجيل"], ...st.map(p => [p.name, p.num, p.grade || "", SN[p.sec] || "", p.status, on[p.num] ? "مفعّل" : "غير مفعّل", p.joined ? dmy(p.joined) : ""])] },
  ];
}
async function act(t, g) {
  const [A, fund, secs] = await Promise.all([list("acts"), list("fund"), secsOf(t)]), AL = await Promise.all(A.filter(a => inR(a.d, g)).sort((a, b) => a.d.localeCompare(b.d)).map(async a => { const R = (await list(`acts/${a.id}/reg`)).filter(x => x.st === "ok"), M = fund.filter(x => x.act === a.id && !x.net), v = R.filter(x => x.rate), i = sum(M.filter(x => x.k === "in"), x => x.a), o = sum(M.filter(x => x.k === "out"), x => x.a); return { a, n: R.length, c: R.filter(x => x.came).length, r: v.length ? (sum(v, x => x.rate) / v.length).toFixed(1) : "", i, o }; }));
  const day = n => new Date(n * 864e5).toISOString().slice(0, 10), C = await Promise.all((await staffComps(secs, true, t)).filter(c => c.st !== "draft" && day(c.fd) <= g.z && day(c.td) >= g.a).map(async c => ({ c, top: await topOf(c).catch(() => []) })));
  return [
    { k: [["الأنشطة", AL.length], ["المسجّلون", sum(AL, x => x.n)], ["حضروا", sum(AL, x => x.c)], ["صافي الأنشطة", { m: sum(AL, x => x.i - x.o) }], ["المسابقات", C.length], ["انتهت", C.filter(x => x.c.done).length]] },
    { v: 1, h: "الأنشطة", e: "لا أنشطة في هذه المدة.", t: [["النشاط", "التاريخ", "سجّلوا", "حضروا", "التقييم"], ...AL.map(x => [x.a.t, dmy(x.a.d), x.n, x.c, x.r])], a: AL.map(x => "act/" + x.a.id) },
    { x: 1, h: "تفصيل الأنشطة", t: [["النشاط", "التاريخ", "المكان", "سجّلوا", "حضروا", "التقييم من 5", "الوارد", "المصروف", "الصافي"], ...AL.map(x => [x.a.t, dmy(x.a.d), x.a.place || "", x.n, x.c, x.r, { m: x.i }, { m: x.o }, { m: x.i - x.o }])] },
    { h: "المسابقات", e: "لا مسابقات في هذه المدة.", t: [["المسابقة", "لمن", "المشاركون", "الحالة"], ...C.map(x => [x.c.name, x.c.sn, x.c.cnt || 0, x.c.done ? "انتهت" : "جارية"])], a: C.map(x => `comp/${x.c.b}/${x.c.id}`) },
    { h: "الأوائل", e: "يظهر الأوائل بعد أول تعبئة.", t: [["الاسم", "المسابقة", "المركز", "النقاط"], ...C.flatMap(x => x.top.map(z => [z.name, x.c.name, z.p, z.v]))] },
  ];
}
