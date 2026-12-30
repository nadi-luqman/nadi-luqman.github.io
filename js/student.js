// صفحات الطالب وأهله: الرئيسية، والسجل
import { add, get, list, serverTimestamp, upd, where } from "./fb.js";
import { reply } from "./sec.js";
import { ICONS } from "./icons.js";
import { dot, page } from "./nav.js";
import { CAME, KIND, S, ST, isStu, seeAll } from "./state.js";
import { $, $$, alertsOf, dayN, dm, esc, feeInfo, inDays, meetList, money, nextMeet, hisTask, joined, span, stamp, statsAll, today, word } from "./util.js";
import { busy, empty, form, oops, tag, toast } from "./ui.js";
import { weekPlan } from "./plan.js";
import { hifzCtx, quranCard } from "./hifz.js";
import { honorCard } from "./club.js";
import { homeComps } from "./comps.js";
const CARD = `<div class="row"><button class="btn hg" data-card>${ICONS.card}بطاقتي</button></div>`;
export const heroTop = (t, s) => `<div class="hh"><div><h2>${esc(t)}</h2><p>${s}</p></div></div>`;
export const dayBox = m => `<div class="day"><b><bdi>${dm(m.d)}</bdi></b><span>${dayN(m.d)}</span></div>`;
// مكان اللقاء الوجاهي، ومعه الخريطة إن وُجدت
export const whereH = (m, sec) => { const p = m?.k === "in" && (m.place || sec?.place), u = p && !m.place && sec.map; return p ? `<p class="wh">${ICONS.pin}<span>${esc(p)}</span>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">الخريطة</a>` : ""}</p>` : ""; };
// شعب الطالب في هذا الفصل، ولكل شعبة ما سُجّل له فيها
export function stintsCard(st, sec, meets) {
  if (!st?.prev?.length) return "";
  const all = [...st.prev, { s: sec.id, n: sec.name, sup: sec.supNames || "", a: st.in, z: "" }], last = all.at(-2);
  const body = y => {
    const src = y.s === sec.id ? meets.filter(m => st.r?.[m.id]).map(m => ({ ...m, v: st.r[m.id] })) : (o => Object.entries(o?.m || {}).map(([id, [d, k]]) => ({ d, k, v: o.r[id] })))(st.prev.find(o => o.s === y.s && o.m)), L = src.filter(m => m.d >= y.a && (!y.z || m.d <= y.z)).sort((a, b) => a.d.localeCompare(b.d)), c = L.filter(m => CAME(m.v)).length, ok = (y.kt || []).filter(k => k.ok).length;
    return `<details class="stn"><summary><div class="gr"><b>${esc(y.n)}</b><small>من <bdi>${dm(y.a)}</bdi> ${y.z ? `إلى <bdi>${dm(y.z)}</bdi>` : "حتى الآن"}${y.sup ? "، المشرف " + esc(y.sup) : ""}</small></div>${L.length ? `<span class="tag ok">حضر ${c} من ${L.length}</span>` : '<span class="tag">بلا سجل</span>'}</summary>${L.length ? `<div class="cal">${L.map(m => `<span class="${m.v}"><bdi>${dm(m.d)}</bdi><br>${ST[m.v]}</span>`).join("")}</div>` : ""}${y.kt?.length ? `<p class="mt">المهام: أُنجز ${ok} من ${y.kt.length}</p><ul class="ls">${y.kt.map(k => `<li><div class="gr">${esc(k.n)}</div>${k.ok ? tag("معتمدة", "ok") : tag("لم تُنجز", "warn")}</li>`).join("")}</ul>` : ""}${y.nt?.length ? `<ul class="ls">${y.nt.map(n => `<li><div class="gr"><div style="white-space:pre-line">${esc(n.t)}</div><small>${esc(n.by)}، <bdi>${dm(n.d)}</bdi></small></div></li>`).join("")}</ul>` : ""}${isStu() || !seeAll() || y.s === sec.id ? "" : `<a class="link" href="#stu/${y.s}/${st.num}">فتح سجله في ${esc(y.n)}</a>`}</details>`;
  };
  return `<section class="card"><h2>شعبه في هذا الفصل</h2><div class="al ok mt"><span>انتقل من ${esc(last.n)} إلى ${esc(sec.name)} يوم <bdi>${dm(st.in)}</bdi></span></div>${all.map(body).reverse().join("")}</section>`;
}
export const topics = m => (m.tp?.length ? `<ol class="tl">${m.tp.map(x => `<li><time>${x.f ? span(x.f, x.t) : ""}</time><div><b>${esc(x.n)}</b>${x.x ? `<small>${esc(x.x)}</small>` : ""}</div></li>`).join("")}</ol>` : "");
export const taskList = x => Object.entries(x?.t || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => a.due.localeCompare(b.due));
const load = async () => {
  const s = S.me.sec;
  if (!s) return {};
  const [sec, x, tk, st] = await Promise.all([get("sections/" + s), get(`sections/${s}/x/meets`), get(`sections/${s}/x/tasks`), get(`sections/${s}/st/${S.num}`)]);
  const meets = meetList(x, S.term?.hol);
  return { sec, meets, st, tasks: taskList(tk).filter(t => hisTask(t, { num: S.num, ...st })), o: statsAll(st, meets) };
};
export async function studentHome(r, ctx) {
  const L = await load(), first = S.me.name.split(" ")[0];
  S.dots.home = false;
  ctx.head("أهلاً " + first, new Date().getHours() < 12 ? "صباح الخير" : "مساء الخير");
  if (!L.sec) { r.innerHTML = `<section class="hero"><img class="fth" src="feather.svg" alt="">${heroTop(S.me.name, "رقمك في نادي لقمان التربوي <bdi>" + S.num + "</bdi>")}${CARD}</section><div class="card">${empty(S.me.status === "احتياط" ? "أنت على قائمة الاحتياط. سنخبرك عند توفر مكان." : "لم تُوزَّع على شعبة بعد. ستظهر لقاءاتك هنا.")}</div>`; return; }
  const n = nextMeet(L.meets), t = today(), open = L.tasks.filter(k => L.st?.k?.[k.id] !== "ok" && k.due >= t), late = L.tasks.filter(k => !L.st?.k?.[k.id] && k.due < t).slice(-2), al = alertsOf(L.o);
  const [wp, hn, cp, ml] = await Promise.all([weekPlan(L.sec, S.term), S.term?.honor === false ? null : get(`sections/${S.me.sec}/x/honor`), homeComps().catch(() => ""), msgLink()]);
  const link = n?.k === "on" && (n.link || L.sec.link);
  r.innerHTML = `<section class="hero"><img class="fth" src="feather.svg" alt="">${heroTop(S.me.name, `${esc(L.sec.name)}${L.sec.supNames ? "، المشرف " + esc(L.sec.supNames) : ""}`)}
    <div class="hs"><div><b>${L.o.came} <i>من ${L.o.n}</i></b><span>لقاء حضره</span></div><div><b><bdi>${S.num}</bdi></b><span>رقمك في نادي لقمان التربوي</span></div></div>${CARD}</section>
  ${al.map(a => `<div class="al ${a[0]}">${ICONS.warn}<span>${a[1]}</span></div>`).join("")}
  ${n ? `<section class="card"><div class="mr">${dayBox(n)}<div><div class="mut sm">اللقاء القادم، ${inDays(n.d)}</div><h2>${KIND[n.k]}، ${span(n.f, n.t)}</h2></div></div>${whereH(n, L.sec)}${topics(n) || '<p class="mut sm mt">سيظهر برنامج اللقاء هنا قبل موعده.</p>'}${link ? `<a class="btn mt" href="${esc(link)}" target="_blank" rel="noopener">دخول اللقاء</a>` : ""}</section>` : `<section class="card">${empty("لا يوجد لقاء قادم.")}</section>`}
  ${cp}${open.length || late.length ? `<section class="card"><h2>مهام الأسبوع</h2><ul class="ls">${[...late, ...open].map(k => { const s = L.st?.k?.[k.id]; return `<li><div class="gr"><b class="b">${esc(k.n)}</b><small>${k.due < t ? "انتهى موعدها " : "حتى " + dayN(k.due) + " "}${dm(k.due)}</small></div>${s === "done" ? `<button class="btn soft s" data-k="${k.id}" data-u="1">بانتظار الاعتماد</button>` : `<button class="btn s" data-k="${k.id}">أتممتها</button>`}</li>`; }).join("")}</ul></section>` : ""}
  ${wp ? `<a class="card" style="color:inherit;text-decoration:none" href="#plan/${L.sec.term}/${S.me.sec}"><div class="mut sm">خطة هذا الأسبوع</div><b>${esc([wp.v, wp.q].filter(Boolean).join("، "))}</b></a>` : ""}${hn?.list?.length ? honorCard(hn) : ""}
  ${ml}`;
  S.dots.home = open.some(k => !L.st?.k?.[k.id]); dot();
  $$("[data-k]", r).forEach(b => (b.onclick = () => busy(b, async () => { await upd(`sections/${S.me.sec}/st/${S.num}`, { ["k." + b.dataset.k]: b.dataset.u ? "" : "done", last: b.dataset.k }); toast(b.dataset.u ? "تم التراجع" : "أحسنت. سيعتمدها المشرف"); ctx.again(); })));
}
// ملاحظات الأهل وردود النادي عليها
const myMsgs = async () => (await Promise.all([list("msgs", where("num", "==", S.num)).then(l => l.map(m => ({ ...m, w: "الإدارة" }))), S.me.sec ? list(`sections/${S.me.sec}/msgs`, where("num", "==", S.num)).then(l => l.map(m => ({ ...m, w: "المشرف" }))) : []])).flat().sort((a, b) => (b.at?.seconds || 9e9) - (a.at?.seconds || 9e9));
const lastRe = M => Math.max(0, ...M.map(m => m.reAt?.seconds || 0)), RK = () => "lq_re_" + S.num, seenRe = () => { try { return +localStorage.getItem(RK()) || 0; } catch { return 0; } };
const msgLink = async () => { const n = lastRe(await myMsgs().catch(() => [])) > seenRe(); return `<section class="card"><a class="lr" href="#msg"><span class="ic">${ICONS.notes}</span><div class="gr"><b>ملاحظاتي للنادي</b><small>اكتب للمشرف أو الإدارة، وتابع الرد</small></div>${n ? tag("رد جديد", "bad") : ""}${ICONS.chev}</a></section>`; };
page("msg", "ملاحظاتي للنادي", async (r, _, ctx) => {
  const M = await myMsgs(), sup = !!S.me.sec;
  try { localStorage.setItem(RK(), lastRe(M)); } catch {}
  r.innerHTML = `<button class="btn" id="nw">ملاحظة جديدة</button><section class="card">${M.length ? `<ul class="ls">${M.map(m => `<li><div class="gr"><small>إلى ${m.w}${m.at ? "، " + stamp(m.at) : ""}</small><div style="white-space:pre-line">${esc(m.t)}</div>${reply(m) || `<small>${m.seen ? "قُرئت" : "لم تُقرأ بعد"}</small>`}</div></li>`).join("")}</ul>` : empty("لم ترسل ملاحظة بعد.")}</section>`;
  $("#nw", r).onclick = () => form("ملاحظة من الأهل", [{ k: "to", l: "لمن تصل؟", t: "sel", req: 1, o: [...(sup ? [["sup", "المشرف (وتراها الإدارة)"]] : []), ["adm", "الإدارة فقط، ولا يراها المشرف"]] }, { k: "t", l: "الملاحظة", t: "area", req: 1, rows: 5, max: 600 }], async v => { await add(v.to === "sup" ? `sections/${S.me.sec}/msgs` : "msgs", { num: S.num, name: S.me.name, t: v.t, at: serverTimestamp() }); toast("وصلت ملاحظتك"); ctx.again(); }, { ok: "إرسال" });
});
export const recCard = (o, meets0, st0) => {
  const [st, meets] = joined(st0, meets0);
  const M = meets.filter(m => st?.r?.[m.id]);
  return `<section class="card"><div class="bt"><h2>الحضور</h2>${tag(word(o.pct), "ok")}</div><div class="bar" role="img" aria-label="نسبة الحضور"><i style="width:${Math.round((o.pct ?? 0) * 100)}%"></i></div>
  <div class="k3"><div><b>${o.kind.in[0]} من ${o.kind.in[1]}</b><span>وجاهي</span></div><div><b>${o.kind.on[0]} من ${o.kind.on[1]}</b><span>إلكتروني</span></div><div><b>${o.a + o.x}</b><span>غياب${o.x ? `، منه ${o.x} بعذر` : ""}</span></div></div>
  ${M.length ? `<div class="cal">${M.map(m => `<span class="${st.r[m.id]}" title="${ST[st.r[m.id]]}"><bdi>${dm(m.d)}</bdi><br>${ST[st.r[m.id]].replace("غائب بعذر", "بعذر").replace("تأخر وغادر مبكراً", "تأخر وغادر").replace("غادر مبكراً", "غادر")}</span>`).join("")}</div>` : '<p class="mut sm mt">لم يُسجَّل حضور بعد.</p>'}</section>`;
};
export const feeCard = f => {
  const i = feeInfo(f);
  return `<section class="card"><div class="bt"><h2>الأقساط</h2>${i.rest ? (i.late ? tag("متأخر " + money(i.late), "bad") : tag("الباقي " + money(i.rest), "warn")) : tag("مدفوع كاملاً", "ok")}</div><div class="k3"><div><b>${money(f.net)}</b><span>المطلوب</span></div><div><b>${money(f.paid)}</b><span>المدفوع</span></div><div><b>${money(i.rest)}</b><span>الباقي</span></div></div>
  ${!f.plan?.length && i.rest && f.due ? `<p class="mut sm mt">دفعة واحدة، آخر موعد لها <bdi>${dm(f.due)}</bdi></p>` : ""}${f.net < f.base ? `<p class="mut sm mt">الرسوم ${money(f.base)}، والخصم ${money(f.base - f.net)}${f.dnote ? " (" + esc(f.dnote) + ")" : ""}</p>` : ""}${f.plan?.length ? `<ul class="ls">${i.rows.map((p, k) => `<li><div class="gr"><b class="b">${k ? "القسط " + k : "الدفعة الأولى"}</b><small>${p.d ? "تستحق " + dm(p.d) : ""}</small></div><b><bdi>${money(p.a)}</bdi></b>${p.ok ? tag("مدفوعة", "ok") : p.late ? tag("متأخرة", "bad") : ""}</li>`).join("")}</ul>` : ""}</section>`;
};
page("rec", "سجلي", async r => {
  const [L, fees, pays, notes] = await Promise.all([load(), list("fees", where("num", "==", S.num)), list("pays", where("num", "==", S.num)), S.me.sec ? list(`sections/${S.me.sec}/notes`, where("num", "==", S.num), where("vis", "==", "out")) : [], S.me.sec ? get(`sections/${S.me.sec}/x/hifz`).catch(() => null) : null]);
  const X = L.sec ? await hifzCtx(S.me.sec, S.term) : null, f = fees.sort((a, b) => b.term.localeCompare(a.term));
  r.innerHTML = `${L.sec ? recCard(L.o, L.meets, L.st) + stintsCard(L.st, L.sec, L.meets) : `<div class="card">${empty("لا يوجد سجل بعد.")}</div>`}${L.sec ? `${quranCard(L.st, "", X.of(L.st), X.P)}<a class="btn soft" href="#report/${S.me.sec}/${S.num}">${ICONS.report}تقرير الأسبوع والشهر</a>` : ""}${f.map(feeCard).join("")}
  ${pays.length ? `<section class="card"><h2>الدفعات المسجّلة</h2><ul class="ls">${pays.sort((a, b) => b.d.localeCompare(a.d)).map(p => `<li><div class="gr">${dayN(p.d)} <bdi>${dm(p.d)}</bdi></div><b><bdi>${money(p.a)}</bdi></b></li>`).join("")}</ul></section>` : ""}
  ${L.tasks?.length ? `<section class="card"><h2>المهام</h2><ul class="ls">${L.tasks.slice().reverse().map(k => { const s = L.st?.k?.[k.id]; return `<li><div class="gr">${esc(k.n)}<small>حتى <bdi>${dm(k.due)}</bdi></small></div>${s === "ok" ? tag("معتمدة", "ok") : s ? tag("بانتظار الاعتماد", "warn") : tag(k.due < today() ? "لم تُنجز" : "جارية", k.due < today() ? "bad" : "")}</li>`; }).join("")}</ul></section>` : ""}
  ${notes.length ? `<section class="card"><h2>ملاحظات المشرف</h2><ul class="ls">${notes.sort((a, b) => b.d.localeCompare(a.d)).map(n => `<li><div class="gr">${esc(n.t)}<small>${esc(n.byName)}، <bdi>${dm(n.d)}</bdi></small></div></li>`).join("")}</ul></section>` : ""}`;
});
