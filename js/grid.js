// جداول الحضور: المشرفون للإدارة، والطلاب لكل شعبة. في الهاتف يُعرض يوم واحد
import { batch, get, list, upd, where } from "./fb.js";
import { ICONS } from "./icons.js";
import { page, wide } from "./nav.js";
import { CAME, KIND, S, SST, ST, mgr, seeAll } from "./state.js";
import { $, $$, byName, cnt, dayN, dm, esc, meetList, today } from "./util.js";
import { ask, busy, empty, oops, tag, toast } from "./ui.js";
import { loadSec, roster, subForm } from "./sec.js";
import { bindFix, fixBar, fx, work } from "./fix.js";
const TONE = { p: "ok", l: "wa", e: "wa", b: "wa", x: "wa", a: "no" }, PER = 8;
const shut = () => $$(".pop").forEach(x => x.remove());
addEventListener("keydown", e => e.key === "Escape" && shut());
addEventListener("scroll", shut, { passive: true, capture: true });
document.addEventListener("click", e => !e.target.closest(".pop,.cel") && shut());
// قائمة صغيرة عند الخانة
function menu(btn, items) {
  shut();
  const p = document.createElement("div"), q = btn.getBoundingClientRect();
  p.className = "pop"; p.setAttribute("role", "menu");
  p.innerHTML = items.map(([, l, t, on], i) => `<button role="menuitem" data-i="${i}" class="${t || ""}" ${on ? 'aria-current="true"' : ""}>${l}</button>`).join("");
  document.body.append(p);
  const h = p.offsetHeight, w = p.offsetWidth;
  p.style.left = Math.min(innerWidth - w - 8, Math.max(8, q.left + q.width / 2 - w / 2)) + "px";
  p.style.top = (q.bottom + h + 12 > innerHeight ? Math.max(8, q.top - h - 6) : q.bottom + 6) + "px";
  $$("button", p).forEach(b => (b.onclick = () => { shut(); btn.focus(); items[b.dataset.i][0](); }));
  p.onkeydown = e => { const B = $$("button", p), i = B.indexOf(document.activeElement); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); B[(i + (e.key === "ArrowDown" ? 1 : -1) + B.length) % B.length].focus(); } };
  $("[aria-current]", p)?.focus() ?? $("button", p).focus();
}
// rows: {id,name,sub} و cols: {id,d,k,soon} و val تعيد null إن لم يكن للصف لقاء في ذلك العمود
function grid(el, o) {
  let from = Math.max(0, o.cols.length - PER);
  const cell = (r, c) => { const v = o.val(r, c); if (v === null) return '<td class="na">—</td>'; const x = o.mark?.(r, c) || ""; return `<td><button class="cel ${TONE[v] || ""}" data-r="${r.id}" data-c="${c.id}" ${o.ed ? "" : "disabled"} aria-label="${esc(r.name)}، ${dayN(c.d)} ${dm(c.d)}">${c.soon ? (x ? "" : "قادم") : v ? o.st[v] : o.ed ? "سجّل" : "—"}${x ? `<small>${x}</small>` : ""}</button></td>`; };
  const draw = () => {
    const C = o.cols.slice(from, from + PER), t = today();
    el.innerHTML = `<section class="card ct"><div class="bt gb"><div class="lg2">${o.legend}</div>${o.cols.length > PER ? `<div class="pg"><button class="btn soft s" data-pg="-1" ${from ? "" : "disabled"}>الأقدم</button><button class="btn soft s" data-pg="1" ${from + PER < o.cols.length ? "" : "disabled"}>الأحدث</button></div>` : ""}</div><div class="tw"><table class="tbl atg"><thead><tr><th>${o.head}</th>${C.map(c => `<th class="${c.d === t ? "now" : ""}"><b>${dayN(c.d)} <bdi>${dm(c.d)}</bdi></b><small>${KIND[c.k]}</small>${o.ed && !c.soon && o.rows.some(r => o.val(r, c) === "") ? `<button class="link" data-all="${c.id}">الباقي حاضر</button>` : ""}</th>`).join("")}<th>المجموع</th></tr></thead><tbody>${o.rows.map(r => `<tr><th scope="row"><b>${o.link ? `<a href="#${o.link(r)}">${esc(r.name)}</a>` : esc(r.name)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ""}</th>${C.map(c => cell(r, c)).join("")}<td class="sum" data-sum="${r.id}">${o.sum(r)}</td></tr>`).join("")}</tbody></table></div></section>`;
    $$("[data-pg]", el).forEach(b => (b.onclick = () => { from = Math.min(Math.max(0, o.cols.length - PER), Math.max(0, from + b.dataset.pg * PER)); draw(); }));
    $$("[data-all]", el).forEach(b => (b.onclick = () => busy(b, async () => { await o.all(o.cols.find(c => c.id === b.dataset.all)); draw(); toast("حُفظ الحضور"); })));
    $$(".cel", el).forEach(b => (b.onclick = () => {
      const r = o.rows.find(x => x.id === b.dataset.r), c = o.cols.find(x => x.id === b.dataset.c), v = o.val(r, c);
      const put = async n => { if (n === v) return; try { const p = o.set(r, c, n); draw(); $(`.cel[data-r="${r.id}"][data-c="${c.id}"]`, el)?.focus(); await p; } catch (e) { oops(e); o.back(r, c, v); draw(); } };
      menu(b, [...(c.soon ? [] : [...Object.entries(o.st).map(([k, l]) => [() => put(k), l, TONE[k], k === v]), ...(v ? [[() => put(""), "مسح"]] : [])]), ...(o.extra?.(r, c) || [])]);
    }));
  };
  draw();
  return draw;
}

// ---------- حضور المشرفين ----------
let DAY = "";
page("supatt", "حضور المشرفين", async (r, [tid], ctx) => {
  const t = tid ? await get("terms/" + tid) : S.term;
  if (!t) { r.innerHTML = `<div class="card">${empty("لا يوجد فصل جارٍ.")}</div>`; return; }
  ctx.head("حضور المشرفين", t.name);
  const secs = (await list("sections", where("term", "==", t.id))).sort(byName), now = today(), ids = [...new Set(secs.flatMap(s => s.staff || []))];
  const [X, P, A] = await Promise.all([Promise.all(secs.map(s => get(`sections/${s.id}/x/meets`))), Promise.all(ids.map(n => get("people/" + n))), Promise.all(ids.map(n => get(`staffAtt/${t.id}_${n}`)))]);
  const nm = Object.fromEntries(ids.map((n, i) => [n, P[i]?.name || n])), att = Object.fromEntries(ids.map((n, i) => [n, { ...A[i]?.r }])), ed = mgr() && t.st === "open", M = {}, cols = new Map();
  secs.forEach((s, i) => { const L = meetList(X[i], t.hol).filter(m => !m.off), nx = L.find(m => m.d > now); M[s.id] = Object.fromEntries(L.filter(m => m.d <= now || m === nx).map(m => [m.id, m])); });
  Object.values(M).forEach(o => Object.values(o).forEach(m => cols.has(m.id) || cols.set(m.id, { id: m.id, d: m.d, k: m.k, f: m.f, soon: m.d > now })));
  const C = [...cols.values()].sort((a, b) => (a.d + a.f).localeCompare(b.d + b.f)), rows = secs.flatMap(s => (s.staff || []).map(n => ({ id: s.id + "_" + n, num: n, s, name: nm[n], sub: s.name + ((s.sups || []).includes(n) ? "" : "، مساعد") })));
  if (!rows.length || !C.length) { r.innerHTML = `<div class="card">${empty(rows.length ? "تظهر اللقاءات هنا بعد تحديد جدول الدوام للشعب." : "عيّن مشرفاً لكل شعبة أولاً.")}</div>`; return; }
  const key = (w, c) => `${w.s.id}_${c.id}`, val = (w, c) => (M[w.s.id][c.id] ? att[w.num][key(w, c)] || "" : null), save = L => batch(L.map(([w, c, v]) => ["merge", `staffAtt/${t.id}_${w.num}`, { num: w.num, term: t.id, r: { [key(w, c)]: v } }]));
  const set = (w, c, v) => { att[w.num][key(w, c)] = v; return save([[w, c, v]]); }, back = (w, c, v) => (att[w.num][key(w, c)] = v), left = c => rows.filter(w => val(w, c) === ""), all = async c => { const L = left(c).map(w => [w, c, "p"]); await save(L); L.forEach(([w]) => (att[w.num][key(w, c)] = "p")); };
  const sum = w => { const V = C.filter(c => !c.soon).map(c => val(w, c)).filter(Boolean), k = V.filter(v => "pl".includes(v)).length; return V.length ? `<b>${k}</b> من ${V.length}` : "—"; };
  const subN = (w, c) => (w.s.sub?.mid === c.id && w.s.sub.num ? "له بديل" : ""), extra = (w, c) => (ed && w.s.open && M[w.s.id][c.id] && c.d >= now ? [[() => subForm(w.s, M[w.s.id][c.id], ctx.again), w.s.sub?.mid === c.id && w.s.sub.num ? "تغيير البديل" : "مشرف بديل"]] : []);
  const foot = `<a class="btn soft" href="#sups/${t.id}">${ICONS.overview}التزام المشرفين</a>`;
  if (wide()) { r.innerHTML = `<div id="g"></div>${foot}`; grid($("#g", r), { head: "المشرف", rows, cols: C, val, set, back, all, sum, extra, mark: subN, ed, st: SST, legend: ed ? "اضغط الخانة لاختيار الحالة. يُحفظ كل تغيير فوراً." : "للاطلاع فقط." }); return; }
  // الهاتف: يوم واحد، وتحته المشرفون
  const D = [...new Set(C.map(c => c.d))], past = D.filter(d => d <= now);
  if (!D.includes(DAY)) DAY = past.at(-1) || D[0];
  const draw = () => {
    const i = D.indexOf(DAY), L = C.filter(c => c.d === DAY).flatMap(c => rows.filter(w => M[w.s.id][c.id]).map(w => [w, c])), soon = DAY > now, blank = soon ? 0 : L.filter(([w, c]) => !val(w, c)).length;
    r.innerHTML = `<div class="card dn"><button class="ib flat" data-d="-1" aria-label="اليوم السابق" ${i ? "" : "disabled"}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><div><b>${dayN(DAY)} <bdi>${dm(DAY)}</bdi></b><small>${DAY === now ? "اليوم" : soon ? "اللقاء القادم" : blank ? `بقي ${cnt(blank, "مشرف", "مشرفان", "مشرفين", "مشرفاً")}` : "سُجّل الجميع"}</small></div><button class="ib flat" data-d="1" aria-label="اليوم التالي" ${i < D.length - 1 ? "" : "disabled"}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button></div>
    <section class="card">${ed && blank > 1 ? '<div class="bt" style="margin-bottom:8px"><span class="mut">يُحفظ كل تغيير فوراً</span><button class="btn soft s" id="all">الباقي حاضر</button></div>' : ""}${L.map(([w, c]) => { const v = val(w, c), x = extra(w, c); return `<div class="ar"><div class="bt"><div><b class="b">${esc(w.name)}</b><div class="mut sm">${esc(w.sub)}، ${KIND[c.k]}</div></div>${subN(w, c) ? tag("له بديل", "warn") : ""}</div>${soon ? "" : `<div class="at">${Object.entries(SST).map(([k, l]) => `<button data-w="${w.id}" data-c="${c.id}" data-s="${k}" aria-pressed="${v === k}" ${ed ? "" : "disabled"}>${l}</button>`).join("")}</div>`}${x.length ? `<button class="link" data-x="${w.id}|${c.id}">${x[0][1]}</button>` : ""}</div>`; }).join("")}</section>${foot}`;
    $$("[data-d]", r).forEach(b => (b.onclick = () => { DAY = D[i + +b.dataset.d]; draw(); }));
    $$("[data-s]", r).forEach(b => (b.onclick = async () => { const w = rows.find(x => x.id === b.dataset.w), c = cols.get(b.dataset.c), v = val(w, c), n = v === b.dataset.s ? "" : b.dataset.s; try { const p = set(w, c, n); draw(); await p; } catch (e) { oops(e); back(w, c, v); draw(); } }));
    $$("[data-x]", r).forEach(b => (b.onclick = () => { const [w, c] = b.dataset.x.split("|"); extra(rows.find(x => x.id === w), cols.get(c))[0][0](); }));
    if ($("#all", r)) $("#all", r).onclick = e => busy(e.currentTarget, async () => { for (const c of C.filter(c => c.d === DAY)) await all(c); draw(); toast("حُفظ الحضور"); });
  };
  draw();
});

// ---------- حضور طلاب الشعبة كلها ----------
page("grid", "جدول الحضور", async (r, [sid], ctx) => {
  const L = await loadSec(sid), { sec } = L, R = await roster(sid), ed = work(sec), C = L.meets.filter(m => !m.off && m.d <= today()), att = Object.fromEntries(R.map(s => [s.num, { ...s.r }])), path = `sections/${sid}/x/meets`;
  ctx.head("جدول الحضور", sec.name);
  if (!R.length || !C.length) { r.innerHTML = `<div class="card">${empty(R.length ? "لم يحن أول لقاء بعد." : "لا يوجد طلاب في الشعبة بعد.")}</div>`; return; }
  const rows = R.map(s => ({ id: s.num, name: s.name, sub: s.grade ? "الصف " + s.grade : "" })), val = (w, c) => att[w.id][c.id] || "";
  // يُعدّ اللقاء مسجّلاً عند اكتمال كل طلابه
  const fin = c => (!c.done && rows.every(w => val(w, c)) ? ((c.done = true), [["upd", path, { [`m.${c.id}.done`]: true, ...(c.savedOn ? {} : { [`m.${c.id}.savedOn`]: today() }) }]]) : []);
  const op = (w, c, v, z) => ["upd", `sections/${sid}/st/${w.id}`, { ["r." + c.id]: v, last: c.id, ...z }], why = c => fx(sec, "att", c.id, `${dayN(c.d)} ${dm(c.d)}`);
  const sum = w => { const V = C.map(c => val(w, c)).filter(Boolean), k = V.filter(CAME).length; return V.length ? `<b>${k}</b> من ${V.length}` : "—"; };
  r.innerHTML = fixBar(sec) + '<div id="g"></div>'; bindFix(r, sec, ctx.again);
  grid($("#g", r), { head: "الطالب", rows, cols: C, val, ed, sum, st: ST, link: w => `stu/${sid}/${w.id}`, set: (w, c, v) => { att[w.id][c.id] = v; return why(c).then(z => batch([op(w, c, v, z), ...fin(c)])); }, back: (w, c, v) => (att[w.id][c.id] = v), all: async c => { const l = rows.filter(w => !val(w, c)); l.forEach(w => (att[w.id][c.id] = "p")); const z = await why(c); await batch([...l.map(w => op(w, c, "p", z)), ...fin(c)]); }, legend: ed ? "اضغط الخانة لاختيار الحالة. يُحفظ كل تغيير فوراً." : "للاطلاع فقط." });
});
