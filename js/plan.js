// خطة الفصل، ومتابعة الحفظ، والتقارير
import { deleteField, get, list, set, upd, where } from "./fb.js";
import { ICONS } from "./icons.js";
import { page } from "./nav.js";
import { CAME, KIND, QG, ST, SURAS, isStu, mgr } from "./state.js";
import { $, $$, D, addDays, cnt, dayN, dm, dmy, esc, stats, today, uid, waLink, word } from "./util.js";
import { ask, busy, empty, form, seg, sheet, tag, toast } from "./ui.js";
import { taskList } from "./student.js";
import { can, loadSec, roster } from "./sec.js";
import { reportImage } from "./image.js";

// ---------- خطة الفصل: لكل أسبوع قيمة وسورة. خطة المدير عامة، ويعدّلها المشرف لشعبته ----------
export const weekOf = (t, d) => Math.floor((D(d) - D(t.from)) / 6048e5) + 1;
export const planOf = (base, own, w) => ({ ...(base?.w?.[w] || {}), ...(own?.w?.[w] || {}) });
const weeks = t => Array.from({ length: Math.max(1, weekOf(t, t.to)) }, (_, i) => ({ n: i + 1, a: addDays(t.from, i * 7), z: addDays(t.from, i * 7 + 6) }));
const rowEd = (w, p, b) => `<div class="fs"><div class="f half"><label for="v${w}">القيمة</label><input id="v${w}" data-w="${w}" data-k="v" maxlength="80" value="${esc(p.v)}" placeholder="${esc(b?.v)}"></div><div class="f half"><label for="q${w}">السورة</label><input id="q${w}" data-w="${w}" data-k="q" maxlength="80" value="${esc(p.q)}" placeholder="${esc(b?.q)}"></div></div>`;
const rowRo = p => (p.v || p.q ? `<div class="k3" style="grid-template-columns:1fr 1fr"><div><b style="font-size:16px">${esc(p.v || "—")}</b><span>القيمة</span></div><div><b style="font-size:16px">${esc(p.q || "—")}</b><span>السورة</span></div></div>` : '<p class="mut sm">لم تُحدَّد بعد.</p>');
page("plan", "خطة الفصل", async (r, [tid, sid], ctx) => {
  const sec = sid ? await get("sections/" + sid) : null, t = await get("terms/" + tid), [base, own] = await Promise.all([get("plans/" + tid), sid ? get(`sections/${sid}/x/plan`) : null]);
  const ed = t.st !== "closed" && (sid ? !isStu() && can(sec) : mgr()), now = weekOf(t, today());
  ctx.head("خطة الفصل", sec?.name || t.name);
  r.innerHTML = `<p class="mut sm">${sid ? (ed ? "الخطة العامة تظهر باهتة داخل الخانات. اكتب فوقها لتغييرها لشعبتك فقط." : "القيمة والسورة لكل أسبوع.") : "القيمة والسورة لكل أسبوع. تصل كل الشعب، ويستطيع المشرف تعديلها لشعبته."}</p><section class="card">${weeks(t).map(w => `<div class="wk ${w.n === now ? "now" : ""}"><div class="bt"><b>الأسبوع ${w.n}</b><span class="mut sm"><bdi>${dm(w.a)}</bdi> إلى <bdi>${dm(w.z)}</bdi></span></div>${ed ? rowEd(w.n, (sid ? own : base)?.w?.[w.n] || {}, sid && base?.w?.[w.n]) : rowRo(planOf(base, own, w.n))}</div>`).join("")}</section>${ed ? '<button class="btn svb" id="sv">حفظ الخطة</button>' : ""}`;
  let dirty = false; if (ed) { r.addEventListener("input", () => (dirty = true)); ctx.guard(() => dirty); }
  if (ed) $("#sv", r).onclick = e => busy(e.currentTarget, async () => {
    const w = {}; for (const i of $$("[data-w]", r)) { const x = i.value.trim(); if (x) (w[i.dataset.w] ||= {})[i.dataset.k] = x; }
    await set(sid ? `sections/${sid}/x/plan` : "plans/" + tid, { w }); dirty = false; toast("حُفظت الخطة"); ctx.again();
  });
});
export async function weekPlan(sec, term, d = today()) {
  if (!term || d < term.from || d > term.to) return null;
  const [b, o] = await Promise.all([get("plans/" + term.id), get(`sections/${sec.id}/x/plan`)]), p = planOf(b, o, weekOf(term, d));
  return p.v || p.q ? p : null;
}

// ---------- متابعة الحفظ ----------
const qRows = q => Object.entries(q || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.d + b.id).localeCompare(a.d + a.id));
const qName = x => `${/^(ص|ق)$/.test(x.s) ? "سورة " : ""}${x.s}${x.f ? `، الآيات ${x.f} إلى ${x.t}` : ""}`;
const QC = { a: "ok", b: "", c: "warn" };
export const quranCard = (st, more = "") => { const L = qRows(st?.q); return L.length || more ? `<section class="card"><div class="bt"><h2>الحفظ</h2>${L.length ? tag(cnt(L.length, "تسميع", "تسميعان", "تسميعات", "تسميعاً"), "ok") : ""}</div>${L.length ? `<ul class="ls">${L.map(x => `<li><div class="gr"><b class="b">${esc(qName(x))}</b><small><bdi>${dmy(x.d)}</bdi></small></div>${tag(QG[x.g], QC[x.g])}</li>`).join("")}</ul>` : '<p class="mut mt">لا يوجد تسميع بعد.</p>'}${more}</section>` : ""; };
page("quran", "متابعة الحفظ", async (r, [sid], ctx) => {
  const sec = await get("sections/" + sid), R = await roster(sid), ed = can(sec);
  ctx.head("متابعة الحفظ", sec.name);
  r.innerHTML = R.length ? `<section class="card">${R.map(s => { const x = qRows(s.q)[0]; return `<button class="lr" data-q="${s.num}"><div class="gr"><b>${esc(s.name)}</b><small>${x ? `${esc(qName(x))}، <bdi>${dm(x.d)}</bdi>` : "لا يوجد تسميع بعد"}</small></div>${x ? tag(QG[x.g], QC[x.g]) : ""}${ICONS.chev}</button>`; }).join("")}</section>` : `<div class="card">${empty("لا يوجد طلاب في الشعبة بعد.")}</div>`;
  $$("[data-q]", r).forEach(b => (b.onclick = () => qSheet(sid, R.find(s => s.num === b.dataset.q), ed, ctx.again)));
});
function qSheet(sid, s, ed, after) {
  const L = qRows(s.q), path = `sections/${sid}/st/${s.num}`;
  sheet(s.name, `${L.length ? `<ul class="ls">${L.map(x => `<li><div class="gr"><b class="b">${esc(qName(x))}</b><small><bdi>${dmy(x.d)}</bdi></small></div>${tag(QG[x.g], QC[x.g])}${ed ? `<button class="link" data-dq="${x.id}">حذف</button>` : ""}</li>`).join("")}</ul>` : '<p class="mut">لا يوجد تسميع بعد.</p>'}${ed ? '<div class="row"><button class="btn" id="aq">تسجيل تسميع</button></div>' : ""}`, (w, close) => {
    if (!ed) return;
    $("#aq", w).onclick = () => { close(); qForm(path, s, after); };
    $$("[data-dq]", w).forEach(b => (b.onclick = async () => (await ask("حذف هذا التسميع؟", "حذف")) && busy(b, async () => { await upd(path, { ["q." + b.dataset.dq]: deleteField(), last: "" }); close(); after(); })));
  });
}
export function qForm(path, s, after) {
  const last = qRows(s.q)[0], w = form("تسميع " + s.name.split(" ")[0], [{ k: "s", l: "السورة", t: "sel", req: 1, v: last?.s || "النبأ", o: SURAS }, { k: "f", l: "من آية", t: "num", v: last?.t ? last.t + 1 : "", half: 1 }, { k: "t", l: "إلى آية", t: "num", v: "", half: 1 }, { k: "g", l: "المستوى", t: "sel", req: 1, o: Object.entries(QG), half: 1 }, { k: "d", l: "التاريخ", t: "date", req: 1, v: today(), half: 1 }], async v => {
    if (!v.t && !v.f) { v.f = v.t = 0; }
    if (v.f && !v.t || !v.f && v.t || v.t < v.f) return toast("اكتب الآيتين معاً، أو اتركهما فارغتين للسورة كاملة", true), false;
    await upd(path, { ["q." + uid()]: { s: v.s, g: v.g, d: v.d, ...(v.f ? { f: Math.floor(v.f), t: Math.floor(v.t) } : {}) }, last: "" }); toast("سُجّل التسميع"); after();
  }).w;
  $("#f-s", w).addEventListener("change", () => { $("#f-f", w).value = $("#f-t", w).value = ""; });
  $(".fs", w).insertAdjacentHTML("beforeend", '<p class="mut sm">اترك الآيات فارغة إذا سمّع السورة كاملة.</p>');
}

// ---------- التقارير: أسبوعي وشهري وللفصل، للطالب وللشعبة ----------
let RK = "w", RD = "";
const MN = ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"];
const range = (k, d, term) => {
  if (k === "t") return { a: term.from, z: term.to, l: term.name };
  if (k === "m") { const x = D(d.slice(0, 8) + "01"), n = new Date(x); n.setMonth(n.getMonth() + 1); n.setDate(0); return { a: d.slice(0, 8) + "01", z: `${d.slice(0, 8)}${n.getDate()}`, l: `${MN[x.getMonth()]} ${x.getFullYear()}`, p: addDays(d.slice(0, 8) + "01", -1), n: addDays(`${d.slice(0, 8)}${n.getDate()}`, 1) }; }
  const a = addDays(d, -((D(d).getDay() + 1) % 7)), z = addDays(a, 6); // الأسبوع من السبت إلى الجمعة
  return { a, z, l: `الأسبوع من ${dm(a)} إلى ${dm(z)}`, p: addDays(a, -7), n: addDays(a, 7) };
};
const inR = (d, g) => d >= g.a && d <= g.z, pc = p => (p == null ? "—" : Math.round(p * 100) + "%");
const line = (s, M, T, g) => { const m = M.filter(x => inR(x.d, g) && !x.off), k = T.filter(x => inR(x.due, g) && (!x.to?.length || x.to.includes(s.num))), o = stats(s, m); return { m, k, o, ok: k.filter(x => s.k?.[x.id] === "ok").length, q: qRows(s.q).filter(x => inR(x.d, g)).reverse() }; };
page("report", "التقرير", async (r, [sid, num], ctx) => {
  const { sec, term, meets } = await loadSec(sid), one = num && num !== "all";
  const [tk, R, N] = await Promise.all([get(`sections/${sid}/x/tasks`), one ? get(`sections/${sid}/st/${num}`).then(x => [x]) : roster(sid), one ? list(`sections/${sid}/notes`, where("num", "==", num), where("vis", "==", "out")) : []]);
  const T = taskList(tk), end = today() < term.to ? today() : term.to;
  RD ||= end; if (RD > term.to || RD < term.from) RD = end < term.from ? term.from : end;
  const g = range(RK, RD, term);
  ctx.head(one ? "تقرير " + R[0].name.split(" ")[0] : "تقرير الشعبة", sec.name);
  const nav = `${seg([["w", "أسبوعي"], ["m", "شهري"], ["t", "الفصل"]], RK)}${RK === "t" ? "" : `<div class="card bt" style="padding:8px 10px"><button class="btn soft s" id="pv" ${g.a <= term.from ? "disabled" : ""}>السابق</button><b style="text-align:center">${esc(g.l)}</b><button class="btn soft s" id="nx" ${g.z >= end ? "disabled" : ""}>التالي</button></div>`}`;
  let img, wa = "";
  if (one) {
    const s = R[0], { m, k, o, ok, q } = line(s, meets, T, g), M = m.filter(x => s.r?.[x.id]), notes = N.filter(n => inR(n.d, g)).sort((a, b) => a.d.localeCompare(b.d));
    const list1 = (t, l) => (l.length ? `<section class="card"><h2>${t}</h2><ul class="ls">${l.join("")}</ul></section>` : "");
    r.innerHTML = `${nav}<section class="card"><div class="bt"><h2>${esc(s.name)}</h2>${tag(word(o.pct), "ok")}</div><div class="k3"><div><b>${o.came} من ${o.n}</b><span>حضور</span></div><div><b>${ok} من ${k.length}</b><span>مهام معتمدة</span></div><div><b>${q.length}</b><span>تسميع</span></div></div></section>
    ${list1("اللقاءات", M.map(x => `<li><div class="gr">${dayN(x.d)} <bdi>${dm(x.d)}</bdi><small>${KIND[x.k]}${x.tp?.length ? "، " + esc(x.tp.map(y => y.n).join("، ")) : ""}</small></div>${tag(ST[s.r[x.id]], CAME(s.r[x.id]) ? (s.r[x.id] === "p" ? "ok" : "warn") : s.r[x.id] === "x" ? "warn" : "bad")}</li>`))}
    ${list1("المهام", k.map(x => `<li><div class="gr">${esc(x.n)}</div>${s.k?.[x.id] === "ok" ? tag("معتمدة", "ok") : s.k?.[x.id] ? tag("بانتظار الاعتماد", "warn") : tag(x.due < today() ? "لم تُنجز" : "جارية", x.due < today() ? "bad" : "")}</li>`))}
    ${list1("الحفظ", q.map(x => `<li><div class="gr">${esc(qName(x))}</div>${tag(QG[x.g], QC[x.g])}</li>`))}
    ${list1("ملاحظات المشرف", notes.map(n => `<li><div class="gr" style="white-space:pre-line">${esc(n.t)}</div></li>`))}
    ${M.length || k.length || q.length || notes.length ? "" : `<div class="card">${empty("لا توجد سجلات في هذه المدة.")}</div>`}
    <button class="btn" id="im">${ICONS.share}مشاركة التقرير كصورة</button>${!isStu() && s.phone ? `<a class="btn soft" id="wa" target="_blank" rel="noopener">${ICONS.wa}إرسال ملخص بالواتساب</a>` : ""}`;
    img = () => reportImage(s.name, `${g.l}، ${sec.name}`, [{ h: "الملخص", l: [["الحضور", `${o.came} من ${o.n}`], ["المهام المعتمدة", `${ok} من ${k.length}`], ["التسميع", String(q.length)]] }, ...(M.length ? [{ h: "اللقاءات", l: M.map(x => [`${dayN(x.d)} ${dm(x.d)}، ${KIND[x.k]}`, ST[s.r[x.id]], s.r[x.id] === "a" ? "#a83226" : "#24594a"]) }] : []), ...(k.length ? [{ h: "المهام", l: k.map(x => [x.n, s.k?.[x.id] === "ok" ? "معتمدة" : "لم تُعتمد"]) }] : []), ...(q.length ? [{ h: "الحفظ", l: q.map(x => [qName(x), QG[x.g]]) }] : []), ...(notes.length ? [{ h: "ملاحظات المشرف", l: notes.map(n => [n.t, ""]) }] : [])], `luqman-report-${num}.png`);
    wa = waLink(s.phone || "", `السلام عليكم ورحمة الله\nتقرير ${s.name.split(" ")[0]} في نادي لقمان التربوي، ${g.l}:\nالحضور: ${o.came} من ${o.n}\nالمهام المعتمدة: ${ok} من ${k.length}${q.length ? `\nالحفظ: ${q.map(x => `${qName(x)} (${QG[x.g]})`).join("، ")}` : ""}${notes.length ? `\nملاحظات المشرف: ${notes.map(n => n.t).join("، ")}` : ""}\nنشكر لكم متابعتكم.`);
    if ($("#wa", r)) $("#wa", r).href = wa;
  } else {
    const L = R.map(s => ({ s, ...line(s, meets, T, g) })), M = meets.filter(x => inR(x.d, g) && !x.off), done = M.filter(x => x.done).length, B = L.reduce((a, x) => [a[0] + x.o.came, a[1] + x.o.base, a[2] + x.ok, a[3] + x.k.length, a[4] + x.q.length], [0, 0, 0, 0, 0]), div = (a, b) => pc(b ? a / b : null), rows = L.map(x => [x.s.name, pc(x.o.pct), `${x.ok}/${x.k.length}`, x.q.length]);
    r.innerHTML = `${nav}<section class="card"><div class="k3" style="margin:0"><div><b>${done} من ${M.length}</b><span>لقاءات مسجّلة</span></div><div><b>${div(B[0], B[1])}</b><span>معدل الحضور</span></div><div><b>${div(B[2], B[3])}</b><span>إنجاز المهام</span></div></div></section>
    <section class="card"><h2>الطلاب</h2>${R.length ? `<table class="tb2"><thead><tr><th>الاسم</th><th>الحضور</th><th>المهام</th><th>التسميع</th></tr></thead><tbody>${L.map((x, i) => `<tr><td><a href="#report/${sid}/${x.s.num}">${esc(x.s.name)}</a></td>${rows[i].slice(1).map(c => `<td><bdi>${c}</bdi></td>`).join("")}</tr>`).join("")}</tbody></table>` : empty("لا يوجد طلاب في الشعبة بعد.")}</section>
    ${R.length ? `<button class="btn" id="im">${ICONS.share}مشاركة التقرير كصورة</button>` : ""}`;
    img = () => reportImage(sec.name, `${g.l}${sec.supNames ? "، المشرف " + sec.supNames : ""}`, [{ h: "الملخص", l: [["اللقاءات المسجّلة", `${done} من ${M.length}`], ["معدل الحضور", div(B[0], B[1])], ["إنجاز المهام", div(B[2], B[3])], ["عدد التسميعات", String(B[4])]] }, { h: "الطلاب", t: [["الاسم", "الحضور", "المهام", "التسميع"], ...rows] }], "luqman-section-report.png");
  }
  $$("[data-seg]", r).forEach(b => (b.onclick = () => { RK = b.dataset.seg; ctx.again(); }));
  if ($("#pv", r)) { $("#pv", r).onclick = () => { RD = g.p; ctx.again(); }; $("#nx", r).onclick = () => { RD = g.n; ctx.again(); }; }
  if ($("#im", r)) $("#im", r).onclick = e => busy(e.currentTarget, img);
});
