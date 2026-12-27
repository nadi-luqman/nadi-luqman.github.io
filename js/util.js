// أدوات عامة وحسابات الحضور والتنبيهات والأقساط
import { CAME, DAYS, S } from "./state.js";
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const en = v => String(v ?? "").replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776);
export const pad4 = n => en(n).replace(/\D/g, "").padStart(4, "0").slice(-4);
export const phone9 = p => en(p).replace(/\D/g, "").slice(-9);
export const normId = n => en(n).replace(/[^0-9A-Za-z]/g, "").toUpperCase();
async function sha(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
export const actKey = (num, phone, dob, nid) => sha(`${pad4(num)}|${phone9(phone)}|${dob}|${normId(nid)}`);
export const appKey = (nid, dob) => sha(`${normId(nid)}|${dob}`);
export const emailFor = (num, gen) => `m${num}r${gen || 0}@nadi-luqman.app`;

const p2 = n => String(n).padStart(2, "0");
export const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const today = () => iso(new Date());
export const D = s => new Date(s + "T12:00");
export const addDays = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
export const dm = s => (s ? `${+s.slice(8, 10)}/${+s.slice(5, 7)}` : "—");
export const dmy = s => (s ? `${dm(s)}/${s.slice(0, 4)}` : "—");
export const stamp = t => { if (!t?.toDate) return ""; const d = t.toDate(); return `<bdi>${dmy(iso(d))}</bdi> الساعة <bdi>${hm(`${d.getHours()}:${p2(d.getMinutes())}`)}</bdi>${d.getHours() < 12 ? " ص" : " م"}`; };
export const dayN = s => DAYS[D(s).getDay()];
export const hm = t => { if (!t) return ""; const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${p2(m)}`; };
export const span = (a, b) => `<bdi>${hm(a)}</bdi> – <bdi>${hm(b)}</bdi>`;
export const mins = t => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + m; };
export const toHM = m => `${p2(Math.floor(m / 60) % 24)}:${p2(m % 60)}`;
export const inDays = s => { const n = Math.round((D(s) - D(today())) / 864e5); return n === 0 ? "اليوم" : n === 1 ? "غداً" : n === 2 ? "بعد يومين" : n > 2 && n < 11 ? `بعد ${n} أيام` : n >= 11 ? `بعد ${n} يوماً` : dm(s); };
export const money = v => `${(+v || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}\u00a0د.أ`;
export const cnt = (n, one, two, few, many) => (n === 0 ? `لا ${one}` : n === 1 ? `${one} واحد` : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const byName = (a, b) => String(a.name).localeCompare(b.name, "ar");
// حركات الأنشطة لها حسابها، ولا يدخل الصندوق منها إلا الصافي بعد ترحيله
export const inFund = x => !x.act || !!x.net;
export const waLink = (phone, text) => { const n = phone9(phone); const p = en(phone).replace(/\D/g, ""); const full = p.startsWith("00") ? p.slice(2) : p.startsWith("0") ? "962" + p.slice(1) : p.length === 9 ? "962" + n : p; return `https://wa.me/${full}?text=${encodeURIComponent(text)}`; };

// ---------- اللقاءات ----------
// يولّد لقاءات الفصل من جدول الشعبة، ويترك ما مضى أو سُجّل حضوره أو عُبّئت محاوره كما هو
export function buildMeets(term, sec, old = {}, from = term.from) {
  const m = {};
  for (const [k, v] of Object.entries(old)) if (v.d < from || v.done || v.x || (v.tp || []).length || v.moved) m[k] = v;
  const hol = new Set(term.hol || []);
  for (let d = from < term.from ? term.from : from; d <= term.to; d = addDays(d, 1)) {
    if (hol.has(d)) continue;
    for (const t of sec.days || []) {
      if (t.d !== D(d).getDay()) continue;
      const id = `${d}_${t.k}`;
      const kept = Object.keys(m).find(i => i === id);
      if (kept) { if (!m[id].done && !m[id].x && !m[id].moved) m[id] = { ...m[id], f: t.f, t: t.t }; }
      else m[id] = { d, k: t.k, f: t.f, t: t.t };
    }
  }
  return m;
}
export const meetList = (x, hol = []) => Object.entries(x?.m || {}).map(([id, v]) => ({ id, ...v, off: v.off || (hol.includes(v.d) && !v.done) })).sort((a, b) => (a.d + a.f).localeCompare(b.d + b.f));
export const nextMeet = l => { const t = today(), n = new Date().toTimeString().slice(0, 5); return l.find(m => !m.off && (m.d > t || (m.d === t && m.t >= n))); };

// ---------- الحضور ----------
export function stats(st, meets) {
  const o = { n: 0, came: 0, a: 0, x: 0, late: 0, early: 0, run: 0, kind: { in: [0, 0], on: [0, 0] } };
  for (const m of meets) {
    const s = st?.r?.[m.id];
    if (!s) continue;
    o.n++;
    o.kind[m.k][1]++;
    if (CAME(s)) { o.came++; o.kind[m.k][0]++; }
    if (s === "a") o.a++;
    if (s === "x") o.x++;
    if ("lb".includes(s)) o.late++;
    if ("eb".includes(s)) o.early++;
    o.run = s === "a" ? o.run + 1 : 0;
  }
  // الغياب بعذر لا يدخل في النسبة
  o.base = o.n - o.x;
  o.pct = o.base ? o.came / o.base : null;
  return o;
}
// من انتقل بين الشعب: سجله السابق محفوظ داخل سجله الحالي، ويُحسبان معاً. المهمة التي سبقت دخوله الشعبة لا تُحسب عليه
export function joined(st, meets) {
  const P = (st?.prev || []).filter(x => x.m);
  if (!P.length) return [st, meets];
  const r = { ...st.r }, M = meets.slice();
  for (const p of P) for (const [id, [d, k]] of Object.entries(p.m)) { const key = p.s + "|" + id; r[key] = p.r[id]; M.push({ id: key, d, k, f: "", t: "", done: true }); }
  return [{ ...st, r }, M.sort((a, b) => (a.d + a.f).localeCompare(b.d + b.f))];
}
export const statsAll = (st, meets) => stats(...joined(st, meets));
export const hisTask = (k, st) => (!k.to?.length || k.to.includes(st.num)) && (!st.in || k.due >= st.in || !!st.k?.[k.id]);
export const okUrl = u => !u || /^https:\/\/[^\s"'<>]+$/.test(u);
export function alertsOf(o) {
  const L = S.set.alerts, a = [];
  if (o.run >= L.run) a.push(["bad", `غاب ${o.run === 2 ? "لقاءين متتاليين" : o.run + " لقاءات متتالية"}`]);
  if (o.a >= L.abs) a.push(["bad", `غاب ${o.a} ${o.a <= 10 ? "مرات" : "مرة"} هذا الفصل`]);
  if (o.x >= L.exc) a.push(["warn", `غاب بعذر ${o.x} ${o.x <= 10 ? "مرات" : "مرة"}`]);
  if (o.late >= L.late) a.push(["warn", `تأخر ${o.late} ${o.late <= 10 ? "مرات" : "مرة"}`]);
  if (o.early >= L.early) a.push(["warn", `غادر مبكراً ${o.early === 2 ? "مرتين" : o.early + " مرات"}`]);
  return a;
}
export const word = p => (p == null ? "بداية موفقة" : p >= 0.95 ? "التزام رائع" : p >= 0.8 ? "التزام جيد" : p >= 0.6 ? "نشجّعه على المزيد" : "يحتاج إلى اهتمامنا");

// ---------- الأقساط ----------
// المتأخر هو ما مضى موعده ولم يُدفع. للدفعة الواحدة مهلة من بداية الفصل، ولكل قسط تاريخه
export function feeInfo(f, t = today()) {
  const plan = f.plan?.length ? f.plan : [{ d: f.due || "", a: f.net }];
  const due = plan.filter(p => p.d && p.d < t).reduce((s, p) => s + +p.a, 0);
  let left = f.paid || 0;
  const rows = plan.map(p => { const got = Math.min(left, +p.a); left -= got; return { ...p, got, ok: got >= +p.a, late: got < +p.a && p.d && p.d < t }; });
  return { rest: Math.max(0, f.net - (f.paid || 0)), over: Math.max(0, (f.paid || 0) - f.net), late: Math.max(0, Math.min(due, f.net) - (f.paid || 0)), rows, next: rows.find(r => !r.ok) };
}
export const netOf = (base, disc) => Math.max(0, +(disc?.k === "pct" ? base * (1 - (+disc.v || 0) / 100) : base - (+disc?.v || 0)).toFixed(2));
// المنسحب: المستحق بنسبة ما انعقد من لقاءات الفصل حتى يوم انسحابه
export function fairDue(net, meets, date) { const l = meets.filter(m => !m.off), k = l.filter(m => m.d <= date).length; return { k, n: l.length, due: l.length ? +((net * k) / l.length).toFixed(2) : 0 }; }
