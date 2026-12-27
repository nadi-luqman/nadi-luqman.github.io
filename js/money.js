// الأقساط والصندوق
import { audit, batch, get, increment, list, newRef, set, upd, where } from "./fb.js";
import { ICONS } from "./icons.js";
import { go, page, render, swap, wide } from "./nav.js";
import { S, has } from "./state.js";
import { $, $$, D, addDays, byName, dayN, dm, dmy, en, esc, fairDue, feeInfo, inFund, iso, meetList, money, netOf, today, waLink } from "./util.js";
import { ask, busy, empty, form, seg, sheet, table, tag, toast } from "./ui.js";
import { feeCard } from "./student.js";
import { sibs, terms } from "./lead.js";
let FT = "", FF = "all";
const fin = () => has("finance");
page("fees", "الأقساط", async (r, [tid, f0], ctx) => {
  const T = await terms(); if (tid) FT = tid; if (f0) { FF = f0; if (!ctx.side) swap("#fees/" + tid); }
  if (!T.length) { r.innerHTML = `<div class="card">${empty("أنشئ فصلاً أولاً.")}</div>`; return; }
  FT = T.some(t => t.id === FT) ? FT : S.term?.id || T[0].id;
  const F = (await list("fees", where("term", "==", FT))).sort(byName).map(f => ({ ...f, i: feeInfo(f) })), sum = k => F.reduce((s, f) => s + k(f), 0), L = F.filter(f => (FF === "all" ? 1 : FF === "late" ? f.i.late > 0 : f.i.rest > 0));
  r.innerHTML = `<select id="t" aria-label="الفصل">${T.map(t => `<option value="${t.id}" ${t.id === FT ? "selected" : ""}>${esc(t.name)}</option>`).join("")}</select>
  <section class="card"><div class="k3" style="margin:0"><div><b>${money(sum(f => f.net))}</b><span>المطلوب</span></div><div><b>${money(sum(f => f.paid))}</b><span>المدفوع</span></div><div><b>${money(sum(f => f.i.rest))}</b><span>الباقي</span></div></div></section>
  ${seg([["all", "الكل"], ["rest", "عليهم باقٍ"], ["late", "متأخرون"]], FF)}
  <section class="card" id="fl">${L.length ? L.map(f => `<a class="lr" href="#fee/${f.id}"><div class="gr"><b>${esc(f.name)}</b><small>دفع ${money(f.paid)} من ${money(f.net)}${f.plan?.length ? "، تقسيط" : ""}</small></div>${f.i.rest ? tag(f.i.late ? "متأخر" : "باقٍ", f.i.late ? "bad" : "warn") : tag("مكتمل", "ok")}${ICONS.chev}</a>`).join("") : empty(FF === "all" ? "تظهر الأقساط بعد توزيع الطلاب على الشعب." : "لا أحد في هذه القائمة.")}</section>`;
  if (wide() && !ctx.side && L.length) { const c = $("#fl", r); c.classList.add("ct"); table(c, "fees", [["name", "الاسم", f => f.name], ["net", "المطلوب", f => f.net, f => money(f.net)], ["paid", "المدفوع", f => f.paid || 0, f => money(f.paid)], ["rest", "الباقي", f => f.i.rest, f => money(f.i.rest)], ["next", "الموعد القادم", f => f.i.next?.d || "9", f => (f.i.next?.d ? `<bdi>${dmy(f.i.next.d)}</bdi>` : "—")], ["st", "الحالة", f => (f.i.late ? 2 : f.i.rest ? 1 : 0), f => (f.i.rest ? tag(f.i.late ? "متأخر " + money(f.i.late) : "باقٍ", f.i.late ? "bad" : "warn") : tag("مكتمل", "ok"))]], L, f => "fee/" + f.id); }
  $("#t", r).onchange = e => { if (ctx.side) return go("fees/" + e.target.value); swap("#fees/" + e.target.value); render(true); };
  $$("[data-seg]", r).forEach(b => (b.onclick = () => { FF = b.dataset.seg; ctx.again(); }));
});
page("fee", "أقساط الطالب", async (r, [id], ctx) => {
  const f = await get("fees/" + id), i = feeInfo(f), p = await get("people/" + f.num), pays = (await list("pays", where("num", "==", f.num))).filter(x => x.term === f.term).sort((a, b) => b.d.localeCompare(a.d)), t = await get("terms/" + f.term);
  const sib = (await sibs(p)).filter(x => !["منسحب", "احتياط"].includes(x.status)), first = f.name.split(" ")[0];
  ctx.head(f.name, f.termName);
  const noDisc = f.net === f.base && !f.dnote;
  r.innerHTML = `${feeCard(f)}
  ${i.over ? `<div class="al warn">دفع زيادة ${money(i.over)}</div>` : ""}
  ${fin() && sib.length && noDisc && t?.sib?.v ? `<div class="al ok"><span style="flex:1">له أخ في النادي: ${esc(sib[0].name)}</span><button class="btn s" id="sb">خصم ${t.sib.k === "pct" ? t.sib.v + "%" : money(t.sib.v)}</button></div>` : ""}
  ${fin() ? `<button class="btn" id="py">تسجيل دفعة</button><div class="row" style="margin:0"><button class="btn soft" id="dc">خصم</button><button class="btn soft" id="pl">طريقة الدفع</button></div>` : ""}
  ${i.rest && p ? `<a class="btn soft" target="_blank" rel="noopener" href="${esc(waLink(p.phone, `السلام عليكم ورحمة الله\nنذكّركم بقسط ${first} في نادي لقمان التربوي (${f.termName}).\nالباقي: ${i.rest} د.أ${i.next?.d ? `، وموعد الدفعة ${dmy(i.next.d)}` : ""}.\nشاكرين تعاونكم.`))}">${ICONS.wa}تذكير بالقسط</a>` : ""}
  ${p?.status === "منسحب" ? '<div id="wd"></div>' : ""}
  <section class="card"><h2>الدفعات المسجّلة</h2>${pays.length ? `<ul class="ls">${pays.map(x => `<li><div class="gr">${dayN(x.d)} <bdi>${dmy(x.d)}</bdi>${x.note ? `<small>${esc(x.note)}</small>` : ""}</div><b><bdi>${money(x.a)}</bdi></b>${fin() ? `<button class="link" data-x="${x.id}">إلغاء</button>` : ""}</li>`).join("")}</ul>` : '<p class="mut mt">لا توجد دفعات.</p>'}</section>`;
  const path = "fees/" + id, disc = async (d, note) => { const net = netOf(f.base, d); await upd(path, { disc: d, dnote: note, net, plan: f.plan?.length ? split(net, f.plan.map(x => x.d)) : [] }); audit(`خصم ${f.name}: ${money(f.base - net)}`); toast("حُفظ الخصم"); ctx.again(); };
  if (fin()) {
    if ($("#sb", r)) $("#sb", r).onclick = e => busy(e.currentTarget, () => disc(t.sib, "خصم إخوة"));
    $("#py", r).onclick = () => form("تسجيل دفعة", [{ k: "a", l: "المبلغ (د.أ)", t: "num", req: 1, v: i.next ? +(i.next.a - i.next.got).toFixed(2) : "" }, { k: "d", l: "التاريخ", t: "date", req: 1, v: today() }, { k: "note", l: "ملاحظة", max: 80 }], async v => {
      if (!v.a) return toast("أدخل المبلغ", true), false;
      if (v.a > i.rest && !(await ask(`المبلغ أكبر من الباقي (${money(i.rest)}). هل تسجّله؟`, "تسجيل", false))) return false;
      const k = newRef("pays").id;
      // الدفعة وحركة الصندوق ورصيد الطالب معاً، فلا تُحفظ واحدة دون الأخرى
      await batch([["set", "pays/" + k, { num: f.num, term: f.term, a: v.a, d: v.d, note: v.note, by: S.num }], ["set", "fund/" + k, { k: "in", a: v.a, d: v.d, t: `قسط ${f.name}`, pay: true, by: S.num }], ["upd", path, { paid: increment(v.a) }]]);
      audit(`دفعة ${money(v.a)} من ${f.name}`); toast("سُجّلت الدفعة ودخلت الصندوق"); ctx.again();
    });
    $("#dc", r).onclick = () => form("خصم", [{ k: "k", l: "نوع الخصم", t: "sel", req: 1, v: f.disc?.k, o: [["pct", "نسبة %"], ["amt", "مبلغ د.أ"]], half: 1 }, { k: "v", l: "القيمة", t: "num", req: 1, v: f.disc?.v || "", half: 1 }, { k: "n", l: "السبب", v: f.dnote, max: 60 }], v => { if (v.k === "pct" && v.v > 100) return toast("النسبة لا تتجاوز 100", true), false; return disc({ k: v.k, v: v.v }, v.n); });
    $("#pl", r).onclick = () => plan(f, t, async l => { await upd(path, { plan: l }); audit(`تقسيط ${f.name}: ${l.length || "دفعة كاملة"}`); toast("حُفظ التقسيط"); ctx.again(); });
    $$("[data-x]", r).forEach(b => (b.onclick = async () => { const x = pays.find(y => y.id === b.dataset.x); if (await ask(`إلغاء دفعة ${money(x.a)}؟ ستُحذف من الصندوق أيضاً.`, "إلغاء الدفعة")) busy(b, async () => { await batch([["del", "pays/" + x.id], ["del", "fund/" + x.id], ["upd", path, { paid: increment(-x.a) }]]); audit(`إلغاء دفعة ${money(x.a)} من ${f.name}`); toast("أُلغيت الدفعة"); ctx.again(); }); }));
  }
  if ($("#wd", r)) {
    const secs = await list("sections", where("term", "==", f.term)); let hit = null;
    for (const s of secs) { const x = await get(`sections/${s.id}/st/${f.num}`).catch(() => null); if (x && (!hit || !x.out?.to)) hit = s; }
    if (hit) { const M = meetList(await get(`sections/${hit.id}/x/meets`), t.hol), z = fairDue(f.net, M, p.left || today()); $("#wd", r).innerHTML = `<section class="card"><h2>حساب الانسحاب</h2><p>مرّ ${z.k} من ${z.n} لقاء حتى <bdi>${dmy(p.left || today())}</bdi>، فالمستحق <b>${money(z.due)}</b>.</p><p>${f.paid > z.due ? `دفع ${money(f.paid)}، فله <b>${money(f.paid - z.due)}</b>.` : f.paid < z.due ? `دفع ${money(f.paid)}، فعليه <b>${money(z.due - f.paid)}</b>.` : "الحساب متساوٍ."}</p>${fin() && f.net !== z.due ? '<button class="btn soft mt" id="ap">اعتماد هذا المستحق</button>' : ""}<p class="mut sm mt">هذا اقتراح، والقرار لمدير النادي. الإرجاع يُسجَّل صادراً في الصندوق.</p></section>`; if ($("#ap", r)) $("#ap", r).onclick = e => busy(e.currentTarget, async () => { await upd(path, { net: z.due, plan: [], dnote: "تسوية انسحاب", disc: { k: "amt", v: +(f.base - z.due).toFixed(2) } }); audit(`تسوية انسحاب ${f.name}: ${money(z.due)}`); toast("اعتُمد المستحق"); ctx.again(); }); }
  }
});
// يوزّع المبلغ بالتساوي على التواريخ، وما زاد من الكسور يُضاف إلى الأول
const split = (net, dates) => { const n = dates.length, a = Math.floor(net / n); return dates.map((d, i) => ({ d, a: i ? a : +(net - a * (n - 1)).toFixed(2) })); };
// طريقة الدفع: دفعة واحدة، أو دفعة أولى ثم أقساط لكل منها مبلغ وتاريخ
function plan(f, t, save) {
  const month = (d, n) => { const x = D(d), day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return iso(x); };
  const start = f.due || t.from;
  let L = f.plan?.length ? structuredClone(f.plan) : split(f.net, [0, 1, 2].map(n => month(start, n)));
  sheet("طريقة الدفع", `${seg([["one", "دفعة واحدة"], ["many", "تقسيط"]], f.plan?.length ? "many" : "one")}<div id="o"><p class="mt">${money(f.net)}، وآخر موعد لها <b><bdi>${dmy(start)}</bdi></b>. بعده تصبح متأخرة.</p></div><div id="m"><div class="fs"><div class="f half"><label for="a0">الدفعة الأولى (د.أ)</label><input id="a0" inputmode="decimal" dir="ltr"></div><div class="f half"><label for="d0">موعدها</label><input id="d0" type="date"></div><div class="f"><label for="n">الباقي على كم قسط؟</label><select id="n">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<option>${n}</option>`).join("")}</select></div></div><div id="ps"></div><p class="b mt" id="sm" aria-live="polite"></p></div><div class="row"><button class="btn" id="sv">حفظ</button></div>`, (w, close) => {
    let many = !!f.plan?.length;
    const tot = () => { const s = +L.reduce((x, p) => x + +p.a, 0).toFixed(2); $("#sm", w).textContent = s === f.net ? `المجموع ${money(s)}` : `مجموع الدفعات ${money(s)}، والمطلوب ${money(f.net)}`; $("#sm", w).style.color = s === f.net ? "" : "var(--bad)"; return s === f.net; };
    const num = e => +en(e.value) || 0;
    const rows = () => { $("#ps", w).innerHTML = L.slice(1).map((p, k) => `<div class="fs"><div class="f half"><label for="a${k + 1}">القسط ${k + 1}</label><input id="a${k + 1}" inputmode="decimal" dir="ltr" value="${p.a}"></div><div class="f half"><label for="d${k + 1}">موعده</label><input id="d${k + 1}" type="date" value="${p.d}"></div></div>`).join(""); L.slice(1).forEach((_, k) => { $(`#a${k + 1}`, w).oninput = e => { L[k + 1].a = num(e.target); tot(); }; $(`#d${k + 1}`, w).oninput = e => (L[k + 1].d = e.target.value); }); tot(); };
    // تغيير الدفعة الأولى أو العدد يعيد توزيع الباقي بالتساوي
    const spread = n => { const rest = Math.max(0, +(f.net - L[0].a).toFixed(2)); L = [L[0], ...split(rest, Array.from({ length: n }, (_, i) => L[i + 1]?.d || month(L[0].d || start, i + 1)))]; rows(); };
    const mode = () => { $("#o", w).hidden = many; $("#m", w).hidden = !many; $$("[data-seg]", w).forEach(b => b.setAttribute("aria-selected", (b.dataset.seg === "many") === many)); };
    $("#a0", w).value = L[0].a; $("#d0", w).value = L[0].d; $("#n", w).value = L.length - 1; rows(); mode();
    $$("[data-seg]", w).forEach(b => (b.onclick = () => { many = b.dataset.seg === "many"; mode(); }));
    $("#a0", w).oninput = e => { L[0].a = num(e.target); spread(L.length - 1); };
    $("#d0", w).oninput = e => (L[0].d = e.target.value);
    $("#n", w).onchange = e => spread(+e.target.value);
    $("#sv", w).onclick = e => {
      if (many) {
        if (!tot()) return toast("مجموع الدفعات لا يساوي المطلوب", true);
        if (L.some(p => !(p.a > 0))) return toast("أدخل مبلغ كل دفعة", true);
        if (L.some(p => !p.d)) return toast("حدد موعد كل دفعة", true);
        if (L.some((p, i) => i && p.d <= L[i - 1].d)) return toast("رتّب المواعيد: كل قسط بعد الذي قبله", true);
      }
      busy(e.currentTarget, async () => { await save(many ? L : []); close(); });
    };
  });
}
let FM = "";
// أنشطة انتهى موعدها ولم يُرحَّل صافيها بعد
export async function unsent() {
  const A = (await list("acts").catch(() => [])).filter(a => !a.cl && a.d < today() && a.d >= addDays(today(), -120));
  return (await Promise.all(A.map(async a => { const M = (await list("fund", where("act", "==", a.id))).filter(x => !x.net); return { a, n: M.length, net: M.reduce((s, x) => s + (x.k === "in" ? x.a : -x.a), 0) }; }))).filter(x => x.n);
}
page("fund", "صندوق النادي", async (r, _, ctx) => {
  const [F0, AC] = await Promise.all([list("fund"), list("acts")]), open = AC.filter(a => !a.cl).map(a => { const M = F0.filter(x => x.act === a.id && !x.net); return { a, n: M.length, net: M.reduce((s, x) => s + (x.k === "in" ? x.a : -x.a), 0) }; }).filter(x => x.n), A = F0.filter(inFund).sort((a, b) => b.d.localeCompare(a.d)), sum = (l, k) => l.filter(x => x.k === k).reduce((s, x) => s + x.a, 0), Ms = [...new Set(A.map(x => x.d.slice(0, 7)))], L = FM ? A.filter(x => x.d.startsWith(FM)) : A;
  r.innerHTML = `<section class="hero"><img class="fth" src="feather.svg" alt=""><div class="hh"><div><p>الرصيد</p><h2 style="font-size:38px"><bdi>${money(sum(A, "in") - sum(A, "out"))}</bdi></h2></div></div><div class="hs"><div><b><bdi>${money(sum(L, "in"))}</bdi></b><span>وارد</span></div><div><b><bdi>${money(sum(L, "out"))}</bdi></b><span>صادر</span></div></div></section>
  ${fin() ? '<div class="row" style="margin:0"><button class="btn" data-n="in">وارد</button><button class="btn soft" data-n="out">صادر</button></div>' : ""}${Ms.length > 1 ? `<select id="m" aria-label="الشهر"><option value="">كل الأشهر</option>${Ms.map(m => `<option value="${m}" ${m === FM ? "selected" : ""}>شهر ${+m.slice(5)}/${m.slice(0, 4)}</option>`).join("")}</select>` : ""}
  <section class="card"><h2>الحركات</h2>${L.length ? L.map(x => `<button class="lr" data-e="${x.id}"><div class="gr"><b>${esc(x.t)}</b><small>${dayN(x.d)} <bdi>${dmy(x.d)}</bdi></small></div><b style="color:var(${x.k === "in" ? "--acc" : "--bad"})"><bdi>${x.k === "in" ? "+" : "−"}${money(x.a)}</bdi></b></button>`).join("") : empty("لا توجد حركات بعد.")}</section>${open.length ? `<section class="card"><h2>أنشطة لم تُرحَّل بعد</h2><p class="mut sm">للاطلاع، ولا تدخل في الرصيد.</p>${open.map(x => `<a class="lr" href="#act/${x.a.id}"><div class="gr"><b>${esc(x.a.t)}</b><small><bdi>${dmy(x.a.d)}</bdi></small></div><b style="color:var(${x.net < 0 ? "--bad" : "--acc"})">${x.net < 0 ? "عجز" : "باقي"} <bdi>${money(Math.abs(x.net))}</bdi></b>${ICONS.chev}</a>`).join("")}</section>` : ""}`;
  if ($("#m", r)) $("#m", r).onchange = e => { FM = e.target.value; ctx.again(); };
  const mv = (k, x) => form(x ? "تعديل الحركة" : k === "in" ? "وارد جديد" : "صادر جديد", [{ k: "t", l: "البيان", req: 1, v: x?.t, max: 100 }, { k: "a", l: "المبلغ (د.أ)", t: "num", req: 1, v: x?.a ?? "", half: 1 }, { k: "d", l: "التاريخ", t: "date", req: 1, v: x?.d || today(), half: 1 }], async v => { if (!v.a) return toast("أدخل المبلغ", true), false; await set("fund/" + (x?.id || newRef("fund").id), { ...v, k, by: S.num }); audit(`${x ? "تعديل " : ""}${k === "in" ? "وارد" : "صادر"} ${money(v.a)}: ${v.t}`); toast("حُفظت الحركة"); ctx.again(); }, x ? { onDel: async () => { if (!(await ask("حذف هذه الحركة من الصندوق؟", "حذف"))) return false; await batch([["del", "fund/" + x.id]]); audit(`حذف حركة ${money(x.a)}: ${x.t}`); ctx.again(); } } : {});
  $$("[data-n]", r).forEach(b => (b.onclick = () => mv(b.dataset.n)));
  $$("[data-e]", r).forEach(b => (b.onclick = () => { const x = A.find(y => y.id === b.dataset.e); if (x.net) return go("act/" + x.act); if (!fin()) return; x.pay ? toast("هذه دفعة طالب. عدّلها من صفحة أقساطه") : mv(x.k, x); }));
});
