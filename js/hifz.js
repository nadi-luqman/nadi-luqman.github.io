// الحفظ: المطلوب للفصل، والتسميع بعدد الأخطاء والتقدير، والتقدم
import { deleteField, get, list, set, upd, where } from "./fb.js";
import { ICONS } from "./icons.js";
import { page, wide } from "./nav.js";
import { S, SURAS, isStu, mgr } from "./state.js";
import { $, $$, byName, cnt, dm, dmy, en, esc, today, uid } from "./util.js";
import { ask, busy, empty, sheet, table, toast } from "./ui.js";
import { can, roster, termOf } from "./sec.js";
import { bindFix, fixBar, fx, work } from "./fix.js";
import { planOf, weekOf } from "./plan.js";

// عدد آيات كل سورة بترتيب المصحف (6236 آية)
const AY = "7 286 200 176 120 165 206 75 129 109 123 111 43 52 99 128 111 110 98 135 112 78 118 64 77 227 93 88 69 60 34 30 73 54 45 83 182 88 75 85 54 53 89 59 37 35 38 29 18 45 60 49 62 55 78 96 29 22 24 13 14 11 11 18 12 12 30 52 52 44 28 28 20 56 40 31 50 40 46 42 29 19 36 25 22 17 19 26 30 20 15 21 11 8 8 19 5 8 8 11 11 8 3 9 5 4 7 3 6 3 5 4 5 6".split(" ").map(Number);
export const ayat = s => AY[SURAS.indexOf(s)] || 0;
const sura = s => (/^(ص|ق)$/.test(s) ? "سورة " : "") + s;

// ---------- التقدير ----------
export const QG = { a: "ممتاز", b: "جيد جداً", c: "جيد", d: "مقبول" };
export const QHEX = { a: "#1c6b4f", b: "#806600", c: "#a34a00", d: "#a83226" };
export const QE = [1, 3, 5]; // أكثر عدد أخطاء لكل تقدير، وما زاد فهو مقبول
const lim = term => term?.qe || QE;
const auto = (n, L) => "abcd"[L.findIndex(x => n <= x)] || "d";
export const errT = n => (n === undefined ? "" : n ? cnt(n, "خطأ", "خطآن", "أخطاء", "خطأً") : "بلا أخطاء");
export const gTag = x => `<span class="tag g-${x.g}">${QG[x.g] || ""}</span>`;

// ---------- السجل ----------
export const qRows = q => Object.entries(q || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.d + b.id).localeCompare(a.d + a.id));
const whole = x => !x.f || (x.f === 1 && x.t >= ayat(x.s));
export const qName = x => sura(x.s) + (whole(x) ? "" : x.f === x.t ? `، الآية ${x.f}` : `، الآيات ${x.f} إلى ${x.t}`);

// ---------- المطلوب والتقدم ----------
// مطلوب الشعبة إن كتبه مشرفها، وإلا فالمطلوب العام للفصل: [{s, f?, t?}]
export const needOf = async (sid, term) => (await get(`sections/${sid}/x/hifz`))?.L || term?.mem || [];
// يُحسب ما سُمّع خلال الفصل نفسه
export const inTerm = (q, term) => Object.fromEntries(Object.entries(q || {}).filter(([, x]) => !term?.from || x.d >= term.from));
const need1 = x => [x.f || 1, x.t || ayat(x.s)];
const seen = q => { const m = {}; for (const x of Object.values(q || {})) { const n = ayat(x.s); if (!n) continue; const a = (m[x.s] ||= new Uint8Array(n + 1)); for (let i = x.f || 1, z = Math.min(n, x.t || n); i <= z; i++) a[i] = 1; } return m; };
const has = (m, s, i) => !!m[s]?.[i];
// done/n: سور المطلوب، pct: بالآيات، more: ما سمّعه خارج المطلوب
export function progress(q, L) {
  const m = seen(q), o = { n: L.length, done: 0, ay: 0, all: 0, items: [], more: [] }, inL = {};
  for (const x of L) { const [a, z] = need1(x); let k = 0; for (let i = a; i <= z; i++) { (inL[x.s] ||= {})[i] = 1; if (has(m, x.s, i)) k++; } o.ay += k; o.all += z - a + 1; if (k === z - a + 1) o.done++; o.items.push({ ...x, k, z: z - a + 1 }); }
  o.more = Object.keys(m).filter(s => m[s].some((v, i) => v && !inL[s]?.[i])).sort((a, b) => SURAS.indexOf(a) - SURAS.indexOf(b));
  o.pct = o.all ? o.ay / o.all : 0;
  return o;
}
// السور المذكورة في خطة الأسابيع حتى اليوم
const norm = s => ` ${String(s || "").replace(/[أإآ]/g, "ا").replace(/[^\u0621-\u064a]+/g, " ")} `;
const inPlan = (txt, s) => { const t = norm(txt), n = norm(s).trim(); return t.includes(` ${n} `) || t.includes(` و${n} `); };
export async function planSuras(sid, term) {
  if (!term) return { now: [], till: [] };
  const [b, o] = await Promise.all([get("plans/" + term.id), get(`sections/${sid}/x/plan`)]), w = weekOf(term, today()), at = n => { const q = planOf(b, o, n).q; return q ? SURAS.filter(s => inPlan(q, s)) : []; }, till = [];
  for (let i = 1; i <= w && i <= 60; i++) till.push(...at(i));
  return { now: w > 0 ? at(w) : [], till: [...new Set(till)] };
}
const ahead = (H, P) => { const due = H.items.filter(x => P.till.includes(x.s)); return !!due.length && H.done < H.n && due.every(x => x.k === x.z) && H.items.some(x => !P.till.includes(x.s) && x.k); };
export const progHTML = (H, P) => (H.n ? `<div class="hz"><div class="bt"><b>أنجز ${H.done} من ${cnt(H.n, "سورة", "سورتين", "سور", "سورة").replace("سورة واحد", "سورة واحدة")}</b><span class="mut"><bdi>${Math.floor(H.pct * 100)}%</bdi></span></div><div class="bar" role="img" aria-label="أنجز ${Math.floor(H.pct * 100)}% من المطلوب"><i style="width:${Math.round(H.pct * 100)}%"></i></div>${H.done === H.n ? '<p class="hzn">أتمّ المطلوب للفصل</p>' : P && ahead(H, P) ? '<p class="hzn">متقدّم على الخطة</p>' : ""}${H.more.length ? `<p class="mut sm">زيادة على المطلوب: ${H.more.slice(0, 4).map(s => esc(sura(s))).join("، ")}${H.more.length > 4 ? ` و${H.more.length - 4} غيرها` : ""}</p>` : ""}</div>` : "");
export const quranCard = (st, more = "", H, P) => {
  const L = qRows(st?.q), li = x => `<li><div class="gr"><b class="b">${esc(qName(x))}</b><small><bdi>${dmy(x.d)}</bdi>${x.e === undefined ? "" : "، " + errT(x.e)}</small></div>${gTag(x)}</li>`;
  if (!L.length && !more && !H?.n) return "";
  return `<section class="card"><div class="bt"><h2>الحفظ</h2>${L.length ? `<span class="tag">${cnt(L.length, "تسميع", "تسميعان", "تسميعات", "تسميعاً")}</span>` : ""}</div>${H ? progHTML(H, P) : ""}${H?.n ? `<details class="hzd"><summary>سور المطلوب</summary><ul class="ls">${H.items.map(x => `<li><div class="gr">${esc(qName(x))}</div>${x.k === x.z ? '<span class="tag ok">أتمّها</span>' : x.k ? `<span class="mut sm"><bdi>${x.k}</bdi> من <bdi>${x.z}</bdi> آية</span>` : ""}</li>`).join("")}</ul></details>` : ""}${L.length ? `<ul class="ls">${L.slice(0, 6).map(li).join("")}</ul>${L.length > 6 ? `<details class="hzd"><summary>تسميعات أقدم</summary><ul class="ls">${L.slice(6).map(li).join("")}</ul></details>` : ""}` : '<p class="mut mt">لا يوجد تسميع بعد.</p>'}${more}</section>`;
};

// ---------- نموذج التسميع ----------
// من حيث وقف: يُكمل السورة نفسها، ثم سورة الأسبوع، ثم أول ما بقي من المطلوب
function nextOf(q0, L, now, term) {
  const q = inTerm(q0, term), all = qRows(q0)[0], m = seen(q), last = qRows(q)[0], gap = (s, a = 1, z = ayat(s)) => { for (let i = a; i <= z; i++) if (!has(m, s, i)) return i; return 0; };
  if (last?.t && last.t < ayat(last.s)) { const n = L.find(x => x.s === last.s), i = n ? gap(last.s, ...need1(n)) : gap(last.s); if (i) return [last.s, i]; }
  for (const s of now) { const n = L.find(x => x.s === s), i = n ? gap(s, ...need1(n)) : gap(s); if (i) return [s, i]; }
  for (const x of L) { const i = gap(x.s, ...need1(x)); if (i) return [x.s, i]; }
  if (all) { if (all.t && all.t < ayat(all.s)) return [all.s, all.t + 1]; const i = SURAS.indexOf(all.s); return [SURAS[Math.min(i + 1, SURAS.length - 1)], 1]; }
  return ["النبأ", 1];
}
const ctxOf = async (sid, term, sec) => { const [need, P] = await Promise.all([needOf(sid, term), planSuras(sid, term)]); return { sec, need, P, lim: lim(term), term, of: s => progress(inTerm(s?.q, term), need) }; };
export { ctxOf as hifzCtx };
export function qForm(sid, s, X, after, d = today()) {
  const path = `sections/${sid}/st/${s.num}`;
  let e = 0, g = "a", own = false, saved = 0;
  const { w, close } = sheet("تسميع " + s.name.split(" ")[0], `<div class="fs"><div class="f"><label for="q-s">السورة</label><select id="q-s">${SURAS.map(x => `<option>${x}</option>`).join("")}</select></div><div class="f half"><label for="q-f">من آية</label><input id="q-f" type="text" inputmode="numeric" dir="ltr" maxlength="3"></div><div class="f half"><label for="q-t">إلى آية</label><input id="q-t" type="text" inputmode="numeric" dir="ltr" maxlength="3"></div></div><button class="link" id="q-z"></button>
  <div class="bt er"><b id="q-el">عدد الأخطاء</b><div class="nst"><button type="button" data-e="-1" aria-label="أنقص خطأ">−</button><input id="q-e" type="text" inputmode="numeric" dir="ltr" maxlength="3" value="0" aria-labelledby="q-el"><button type="button" data-e="1" aria-label="زد خطأ">+</button></div></div>
  <div class="qgd" role="group" aria-label="التقدير">${Object.entries(QG).map(([k, l]) => `<button type="button" class="g-${k}" data-g="${k}">${l}</button>`).join("")}</div><p class="mut sm" id="q-h"></p>
  <div class="f"><label for="q-d">التاريخ</label><input id="q-d" type="date" value="${d}" max="${today()}"></div>
  <div class="row"><button class="btn soft" id="q-m">حفظ وتسميع آخر</button><button class="btn" data-ok>حفظ</button></div>`);
  const sel = $("#q-s", w), f = $("#q-f", w), t = $("#q-t", w), num = i => { const v = en(i.value.trim()); return /^\d+$/.test(v) ? +v : NaN; };
  const paint = () => { if (!own) g = auto(e, X.lim); $$("[data-g]", w).forEach(b => b.setAttribute("aria-pressed", b.dataset.g === g)); $("#q-h", w).textContent = own && g !== auto(e, X.lim) ? `اخترته بنفسك. المقترح من عدد الأخطاء: ${QG[auto(e, X.lim)]}` : "يُقترح من عدد الأخطاء، ويمكنك تغييره."; };
  const pickS = (s0, from) => { sel.value = s0; f.value = from; t.value = ""; $("#q-z", w).textContent = `إلى آخر السورة (${ayat(s0)})`; };
  const fresh = () => { pickS(...nextOf(s.q, X.need, X.P.now, X.term)); e = 0; own = false; $("#q-e", w).value = "0"; paint(); };
  sel.onchange = () => pickS(sel.value, 1);
  $("#q-z", w).onclick = () => { if (!f.value) f.value = 1; t.value = ayat(sel.value); };
  $$("[data-e]", w).forEach(b => (b.onclick = () => { e = Math.min(999, Math.max(0, e + +b.dataset.e)); $("#q-e", w).value = e; paint(); }));
  $("#q-e", w).oninput = () => { e = num($("#q-e", w)) || 0; paint(); };
  $("#q-e", w).onblur = () => ($("#q-e", w).value = e);
  $$("[data-g]", w).forEach(b => (b.onclick = () => { own = true; g = b.dataset.g; paint(); }));
  const save = async () => {
    const a = num(f), z = num(t), n = ayat(sel.value), day = $("#q-d", w).value;
    if (!a || !z) { (a ? t : f).focus(); toast("اكتب الآيات من وإلى", true); return false; }
    if (z < a) { t.focus(); toast("آية النهاية قبل آية البداية", true); return false; }
    if (z > n) { t.focus(); toast(`عدد آيات سورة ${sel.value} هو ${n}`, true); return false; }
    if (!day || day > today()) { toast("راجع التاريخ", true); return false; }
    const id = uid(), v = { s: sel.value, f: a, t: z, e, g, d: day };
    await upd(path, { ["q." + id]: v, last: "", ...(await fx(X.sec, "q", s.num, s.name)) }); s.q = { ...s.q, [id]: v }; saved++;
    toast("سُجّل التسميع"); return true;
  };
  $("[data-ok]", w).onclick = ev => busy(ev.currentTarget, async () => { if (await save()) { close(); } });
  $("#q-m", w).onclick = ev => busy(ev.currentTarget, async () => { if (await save()) { fresh(); $(".bb", w).scrollTop = 0; } });
  new MutationObserver((_, o) => { if (!w.isConnected) { o.disconnect(); if (saved) after(); } }).observe(document.body, { childList: true });
  fresh();
}
// سجل طالب واحد، مع الحذف
export function qSheet(sid, s, ed, X, after) {
  const L = qRows(s.q), path = `sections/${sid}/st/${s.num}`;
  sheet(s.name, `${progHTML(X.of(s), X.P)}${L.length ? `<ul class="ls">${L.map(x => `<li><div class="gr"><b class="b">${esc(qName(x))}</b><small><bdi>${dmy(x.d)}</bdi>${x.e === undefined ? "" : "، " + errT(x.e)}</small></div>${gTag(x)}${ed ? `<button class="link" data-dq="${x.id}">حذف</button>` : ""}</li>`).join("")}</ul>` : '<p class="mut">لا يوجد تسميع بعد.</p>'}${ed ? '<div class="row"><button class="btn" id="aq">تسجيل تسميع</button></div>' : ""}`, (w, close) => {
    if (!ed) return;
    $("#aq", w).onclick = () => { close(); qForm(sid, s, X, after); };
    $$("[data-dq]", w).forEach(b => (b.onclick = async () => (await ask("حذف هذا التسميع؟", "حذف")) && busy(b, async () => { await upd(path, { ["q." + b.dataset.dq]: deleteField(), last: "", ...(await fx(X.sec, "q", s.num, s.name)) }); s.q = { ...s.q }; delete s.q[b.dataset.dq]; close(); after(); })));
  });
}
page("quran", "متابعة الحفظ", async (r, [sid], ctx) => {
  const sec = await get("sections/" + sid), term = await termOf(sec), [R, X] = await Promise.all([roster(sid), ctxOf(sid, term, sec)]), ed = work(sec);
  ctx.head("متابعة الحفظ", sec.name);
  r.innerHTML = `${fixBar(sec)}<a class="btn soft" href="#hifz/${sec.term}/${sid}">${ICONS.plan}المطلوب للفصل${X.need.length ? `: ${cnt(X.need.length, "سورة", "سورتان", "سور", "سورة").replace("سورة واحد", "سورة واحدة")}` : ""}</a>${R.length ? `<section class="card">${R.map(s => { const x = qRows(s.q)[0], H = X.of(s); return `<button class="lr" data-q="${s.num}"><div class="gr"><b>${esc(s.name)}</b><small>${x ? `${esc(qName(x))}، <bdi>${dm(x.d)}</bdi>${x.e === undefined ? "" : "، " + errT(x.e)}` : "لا يوجد تسميع بعد"}</small>${H.n ? `<div class="bar"><i style="width:${Math.round(H.pct * 100)}%"></i></div><small>أنجز ${H.done} من ${H.n}${H.more.length ? "، وزيادة" : ""}</small>` : ""}</div>${x ? gTag(x) : ""}${ICONS.chev}</button>`; }).join("")}</section>` : `<div class="card">${empty("لا يوجد طلاب في الشعبة بعد.")}</div>`}`;
  bindFix(r, sec, ctx.again);
  $$("[data-q]", r).forEach(b => (b.onclick = () => qSheet(sid, R.find(s => s.num === b.dataset.q), ed, X, ctx.again)));
});

// ---------- كل الشعب ----------
export async function hifzAll(t, only) {
  const secs = only || (await list("sections", where("term", "==", t.id))).sort(byName);
  return Promise.all(secs.map(async s => { const [R, need] = await Promise.all([roster(s.id), needOf(s.id, t)]), L = R.map(x => ({ ...x, sec: s, tq: inTerm(x.q, t) })).map(x => ({ ...x, H: progress(x.tq, need), last: qRows(x.tq)[0], qn: Object.keys(x.tq).length })); return { s, need, L, pct: L.length && need.length ? L.reduce((a, x) => a + x.H.pct, 0) / L.length : null }; }));
}
const pc = v => (v == null ? "—" : Math.floor(v * 100) + "%");
page("qall", "متابعة الحفظ", async (r, [tid], ctx) => {
  const t = tid ? await get("terms/" + tid) : S.term; if (!t) { r.innerHTML = `<div class="card">${empty("لا يوجد فصل جارٍ.")}</div>`; return; }
  ctx.head("متابعة الحفظ", t.name);
  const A = await hifzAll(t), L = A.flatMap(a => a.L), P = L.filter(x => x.H.n), avg = P.length ? P.reduce((a, x) => a + x.H.pct, 0) / P.length : null, W = wide() && L.length;
  r.innerHTML = `<section class="card"><div class="k3" style="margin:0"><div><b><bdi>${pc(avg)}</bdi></b><span>متوسط الإنجاز</span></div><div><b>${P.filter(x => x.H.done === x.H.n).length}</b><span>أتمّوا المطلوب</span></div><div><b>${L.filter(x => !x.qn).length}</b><span>لم يسمّعوا بعد</span></div></div></section>
  <a class="btn soft" href="#hifz/${t.id}">${ICONS.plan}المطلوب للفصل</a>
  <section class="card"><h2 class="gh">الشعب</h2>${A.map(({ s, need, L, pct }) => `<a class="lr" href="#quran/${s.id}"><div class="gr"><b>${esc(s.name)}</b>${need.length ? `<div class="bar"><i style="width:${Math.round((pct || 0) * 100)}%"></i></div>` : ""}<small>${need.length ? `${cnt(L.length, "طالب", "طالبان", "طلاب", "طالباً")}، ${L.filter(x => x.H.done === x.H.n).length} أتمّوا المطلوب` : "لم يُحدَّد المطلوب بعد"}</small></div>${need.length ? `<b><bdi>${pc(pct)}</bdi></b>` : ""}${ICONS.chev}</a>`).join("") || empty("لا توجد شعب بعد.")}</section>
  ${L.length ? `<section class="card ${W ? "ct" : ""}" id="ql">${W ? "" : `<h2>الأقل إنجازاً</h2>${P.slice().sort((a, b) => a.H.pct - b.H.pct || byName(a, b)).slice(0, 15).map(x => `<a class="lr" href="#stu/${x.sec.id}/${x.num}"><div class="gr"><b>${esc(x.name)}</b><small>${esc(x.sec.name)}، ${x.last ? `آخر تسميع <bdi>${dm(x.last.d)}</bdi>` : "لم يسمّع بعد"}</small></div><span class="tag">${x.H.done} من ${x.H.n}</span>${ICONS.chev}</a>`).join("") || '<p class="mut mt">حدّد المطلوب ليظهر الترتيب.</p>'}`}</section>` : ""}`;
  if (W) table($("#ql", r), "qall", [["name", "الاسم", x => x.name], ["sec", "الشعبة", x => x.sec.name], ["pct", "الإنجاز", x => (x.H.n ? x.H.pct : -1), x => (x.H.n ? `<bdi>${pc(x.H.pct)}</bdi>` : "—")], ["done", "السور", x => x.H.done, x => (x.H.n ? `${x.H.done} من ${x.H.n}` : "—")], ["qn", "التسميع", x => x.qn], ["d", "آخر تسميع", x => x.last?.d || "", x => (x.last ? `<bdi>${dm(x.last.d)}</bdi>` : "—")], ["g", "آخر تقدير", x => x.last?.g || "z", x => (x.last ? gTag(x.last) : "—")]], L, x => `stu/${x.sec.id}/${x.num}`);
});

// ---------- المطلوب للفصل ----------
page("hifz", "المطلوب من الحفظ", async (r, [tid, sid], ctx) => {
  const [t, sec, own] = await Promise.all([get("terms/" + tid), sid ? get("sections/" + sid) : null, sid ? get(`sections/${sid}/x/hifz`) : null]);
  const ed = t.st !== "closed" && !isStu() && (sid ? can(sec) : mgr()), base = t.mem || [];
  let L = structuredClone(own?.L || base), dirty = false;
  ctx.head("المطلوب من الحفظ", sec?.name || t.name); ctx.guard(() => dirty);
  const opt = v => SURAS.map(s => `<option ${s === v ? "selected" : ""}>${s}</option>`).join("");
  const draw = () => {
    r.innerHTML = `<p class="mut sm">${sid ? (own?.L ? "هذا المطلوب خاص بالشعبة." : "هذا المطلوب العام للنادي. أي تعديل هنا يخص الشعبة وحدها.") : "المطلوب خلال الفصل كله، ويصل كل الشعب. يسمّع الطالب بالقدر الذي يستطيعه، وما زاد يُحسب له زيادة."}</p>
    ${ed ? `<section class="card"><h2>إضافة سور</h2><div class="fs"><div class="f half"><label for="h-a">من سورة</label><select id="h-a">${opt("النبأ")}</select></div><div class="f half"><label for="h-z">إلى سورة</label><select id="h-z">${opt("النبأ")}</select></div></div><button class="btn soft mt" id="h-add">إضافة</button></section>` : ""}
    <section class="card"><div class="bt"><h2>السور المطلوبة</h2>${L.length ? `<span class="tag ok">${L.length}</span>` : ""}</div>${L.length ? `<ul class="ls">${L.map((x, i) => `<li><div class="gr"><b class="b">${esc(sura(x.s))}</b><small>${x.f ? `الآيات ${x.f} إلى ${x.t}` : `كاملة، ${cnt(ayat(x.s), "آية", "آيتان", "آيات", "آية")}`}</small></div>${ed ? `<button class="link" data-r="${i}">الآيات</button><button class="link redl" data-x="${i}" aria-label="حذف ${esc(x.s)}">حذف</button>` : ""}</li>`).join("")}</ul>` : empty("لم تُحدَّد السور المطلوبة بعد.")}</section>
    ${ed && sid && own?.L ? '<button class="btn soft" id="h-b">العودة إلى المطلوب العام</button>' : ""}${ed && dirty ? '<button class="btn svb" id="h-s">حفظ المطلوب</button>' : ""}`;
    if (!ed) return;
    $("#h-add", r).onclick = () => { const a = SURAS.indexOf($("#h-a", r).value), z = SURAS.indexOf($("#h-z", r).value), N = []; for (let i = a; a <= z ? i <= z : i >= z; i += a <= z ? 1 : -1) if (!L.some(x => x.s === SURAS[i])) N.push({ s: SURAS[i] }); if (!N.length) return toast("هذه السور موجودة في القائمة", true); L.push(...N); dirty = true; draw(); };
    $$("[data-x]", r).forEach(b => (b.onclick = () => { L.splice(+b.dataset.x, 1); dirty = true; draw(); }));
    $$("[data-r]", r).forEach(b => (b.onclick = () => range(L[b.dataset.r], () => { dirty = true; draw(); })));
    if ($("#h-s", r)) $("#h-s", r).onclick = e => busy(e.currentTarget, async () => { if (sid) await set(`sections/${sid}/x/hifz`, { L }); else { await upd("terms/" + tid, { mem: L }); if (S.term?.id === tid) S.term = { ...S.term, mem: L }; } dirty = false; toast("حُفظ المطلوب"); ctx.again(); });
    if ($("#h-b", r)) $("#h-b", r).onclick = async e => { const b = e.currentTarget; if (await ask("سيُحذف مطلوب هذه الشعبة، ويُعتمد المطلوب العام للنادي.", "العودة إلى العام")) busy(b, async () => { await set(`sections/${sid}/x/hifz`, {}); dirty = false; toast("اعتُمد المطلوب العام"); ctx.again(); }); };
  };
  draw();
});
function range(x, done) {
  const n = ayat(x.s);
  sheet("آيات " + sura(x.s), `<div class="fs"><div class="f half"><label for="r-f">من آية</label><input id="r-f" type="text" inputmode="numeric" dir="ltr" value="${x.f || 1}"></div><div class="f half"><label for="r-t">إلى آية</label><input id="r-t" type="text" inputmode="numeric" dir="ltr" value="${x.t || n}"></div></div><p class="mut sm">عدد آياتها ${n}.</p><div class="row"><button class="btn" data-ok>اعتماد</button></div>`, (w, close) => {
    $("[data-ok]", w).onclick = () => { const a = +en($("#r-f", w).value), z = +en($("#r-t", w).value); if (!Number.isInteger(a) || !Number.isInteger(z) || a < 1 || z > n || z < a) return toast(`اكتب آيات بين 1 و${n}`, true); if (a === 1 && z === n) { delete x.f; delete x.t; } else Object.assign(x, { f: a, t: z }); close(); done(); };
  });
}
