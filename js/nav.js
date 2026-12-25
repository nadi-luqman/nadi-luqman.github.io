// التبويبات والتنقل: العنوان مثل #sec/ID/meets ليعمل زر الرجوع في الهاتف
import { ICONS } from "./icons.js";
import { signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { auth } from "./fb.js";
import { ROLES, S, isStu, seeAll } from "./state.js";
import { ask } from "./ui.js";
import { $, $$, esc } from "./util.js";
export const PAGES = {};
export const page = (k, title, f) => (PAGES[k] = { title, f });
export const go = h => (location.hash === "#" + h ? render() : (location.hash = h));
// لكل صفحة رقمها في سجل التصفح: يُعرف منه الرجوع من التقدّم، ومكان التمرير الذي كانت عليه
let N = history.state?.n || 0, GUARD = null, SKIP = 0;
const SCR = {};
const mark = () => { if (history.state?.n === undefined) history.replaceState({ n: N }, ""); else N = history.state.n; };
export const swap = h => history.replaceState({ n: N }, "", h);
// الصفحة التي فوق كل صفحة، لمن فتحها من رابط مباشر
const termId = () => S.term?.id;
const UP = { sec: () => (seeAll() && termId() ? "term/" + termId() : "lead"), stu: a => `sec/${a[0]}/st`, meet: a => `sec/${a[0]}/meets`, person: () => "people", fee: () => (seeAll() && termId() ? "fees/" + termId() : "fees"), act: () => "acts", comp: a => (isStu() ? "comps" : !termId() || (a[0] === "all" && !seeAll()) ? "lead" : `comps/${termId()}${seeAll() ? "" : "/" + a[0]}`), term: () => "terms", comps: a => (seeAll() && a[0] ? "term/" + a[0] : "lead"), honor: () => (seeAll() && termId() ? "term/" + termId() : "lead"), me: () => "home", msg: () => "home", mine: () => "home" };
export const upOf = (h = location.hash) => { const [k, ...a] = h.slice(1).split("/"); return UP[k]?.(a) || (isStu() ? "home" : "lead"); };
let EV = 0;
export const back = () => { const h = location.hash, ev = EV; if (N > 0) { history.back(); setTimeout(() => ev === EV && go(upOf(h)), 500); } else { swap("#" + upOf(h)); render(); } };
export function onHash() {
  EV++;
  if (SKIP) { SKIP--; mark(); return; }
  const st = history.state?.n, isBack = st !== undefined && st < N, undo = () => { SKIP++; isBack ? history.go(N - st) : history.back(); };
  // زر الرجوع في الهاتف يغلق النافذة المفتوحة أولاً
  if (isBack && $(".mdl")) { $$(".mdl").at(-1).remove(); return undo(); }
  if (GUARD?.()) {
    const to = location.hash, d = st === undefined ? 0 : st - N; undo();
    return void ask("لديك تعديلات لم تُحفظ. هل تخرج دون حفظها؟", "خروج دون حفظ").then(ok => { if (!ok) return; GUARD = null; d ? history.go(d) : go(to.slice(1)); });
  }
  SCR[N] = LASTY;
  if (st === undefined) { N++; history.replaceState({ n: N }, ""); delete SCR[N]; } else N = st;
  render(false, isBack);
}
let LASTY = 0;
addEventListener("scroll", () => (LASTY = scrollY), { passive: true });
const tabs = () => [["home", "الرئيسية", "home"], ...(isStu() ? [["rec", "سجلي", "rec"], ...(S.term && S.term.comps !== false ? [["comps", "المسابقات", "trophy"]] : [])] : []), ["acts", "الأنشطة", "star"], ["ann", "الإعلانات", "ann"], ...(isStu() ? [] : [["lead", "الإدارة", "lead"]])];
export const initial = () => (S.me?.name || "").trim()[0] || "ل";
const mode = () => document.documentElement.dataset.m || "auto";
export const setMode = m => { m === "auto" ? delete document.documentElement.dataset.m : (document.documentElement.dataset.m = m); try { localStorage.setItem("lq_mode", m); } catch {} };
export const modeSeg = () => `<div class="seg">${[["auto", "تلقائي"], ["light", "فاتح"], ["dark", "داكن"]].map(([k, l]) => `<button data-m="${k}" aria-selected="${mode() === k}">${l}</button>`).join("")}</div>`;
export async function leave() { if (await ask("هل تريد تسجيل الخروج من هذا الجهاز؟", "تسجيل الخروج")) { await signOut(auth); location.hash = ""; location.reload(); } }
const closeUM = () => { $("#um")?.remove(); $("#av")?.setAttribute("aria-expanded", "false"); };
function openUM() {
  const d = document.createElement("div"), role = isStu() ? (S.me.grade ? "الصف " + S.me.grade : "طالب") : (S.me.roles || []).map(x => ROLES[x]?.[0]).join("، ") || "مشرف";
  d.id = "um"; d.className = "um"; d.setAttribute("role", "menu");
  d.innerHTML = `<div class="umh"><span class="av">${esc(initial())}</span><div class="gr"><b>${esc(S.me.name)}</b><small><bdi>${S.num}</bdi>، ${esc(role)}</small></div></div><button class="umi" data-u="me" role="menuitem">${ICONS.user}<span>حسابي وبطاقتي</span></button><div class="umi">${ICONS.look}<span>المظهر</span></div>${modeSeg()}<button class="umi out" data-u="out" role="menuitem">${ICONS.out}<span>تسجيل الخروج</span></button><p class="sig">تصميم وتطوير عارف اللبدي</p>`;
  $("#top").append(d); $("#av").setAttribute("aria-expanded", "true");
  d.onclick = e => { const u = e.target.closest("[data-u]")?.dataset.u, m = e.target.closest("[data-m]"); if (m) { setMode(m.dataset.m); $$("[data-m]", d).forEach(b => b.setAttribute("aria-selected", b === m)); } if (u) { closeUM(); u === "me" ? go("me") : leave(); } };
}
document.addEventListener("click", e => { if (e.target.closest("#av")) return $("#um") ? closeUM() : openUM(); if (!e.target.closest("#um")) closeUM(); });
document.addEventListener("keydown", e => e.key === "Escape" && closeUM());
// تُحسب المقاسات النهائية مرة واحدة، ثم يتحرك كل شيء معاً بالسرعة نفسها دون حساب في كل إطار
const pill = still => {
  const n = $("#tabs"), B = $$("[data-t]", n), on = B.findIndex(b => b.hasAttribute("aria-current")), W = n.clientWidth - 12;
  if (on < 0 || W < 50) return;
  still ||= !n.dataset.r; n.dataset.r = 1;
  const L = Math.ceil($("span", B[on]).scrollWidth) + 1, a = Math.min(W - (B.length - 1) * 40, L + 30 + (innerWidth < 360 ? 20 : 32)), w = (W - a) / (B.length - 1);
  n.classList.toggle("still", !!still);
  B.forEach((b, i) => { b.style.setProperty("--w", (i === on ? a : w) + "px"); if (i === on) b.style.setProperty("--l", L + "px"); });
  n.style.setProperty("--pw", a + "px"); n.style.setProperty("--px", -on * w + "px");
  if (still) { void n.offsetWidth; n.classList.remove("still"); }
};
addEventListener("resize", () => pill(true));
document.fonts?.ready.then(() => pill(true));
// اتجاه الدخول: إلى تبويب تالٍ أو صفحة أعمق من اليسار، والرجوع من اليمين
const spot = h => { const T = tabs().map(t => t[0]), i = T.indexOf(h.split("/")[0]); return i; };
let LAST = null;
const slide = (h, isBack) => { const a = LAST === null ? -1 : spot(LAST), b = spot(h), same = LAST === h, d = LAST === null || same ? 0 : isBack ? 1 : a >= 0 && b >= 0 ? (b > a ? -1 : 1) : b >= 0 ? 1 : -1; LAST = h; return d * 34 + "px"; };
// الشريط السفلي يُبنى مرة واحدة، ثم يتحرك مؤشره فقط
export const drawTabs = () => {
  const cur = location.hash.slice(1).split("/")[0] || "home", T = tabs(), n = $("#tabs"), key = T.map(t => t[0]).join();
  const on = T.some(t => t[0] === cur) ? cur : cur === "act" ? "acts" : cur === "comp" && isStu() ? "comps" : ["me", "msg", "mine"].includes(cur) ? "home" : isStu() ? "rec" : "lead";
  if (n.dataset.k !== key) { n.dataset.k = key; delete n.dataset.r; n.innerHTML = '<span class="pl" aria-hidden="true"></span>' + T.map(([k, l, i]) => `<button data-t="${k}" aria-label="${l}">${ICONS[i]}<span>${l}</span></button>`).join(""); $$("[data-t]", n).forEach(b => (b.onclick = () => go(b.dataset.t))); }
  $$("[data-t]", n).forEach(b => (b.dataset.t === on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  pill();
  dot();
};
// نقطة حمراء على الزر الذي فيه جديد أو مطلوب
export const dot = () => $$("#tabs [data-t]").forEach(b => b.classList.toggle("dot", !!S.dots[b.dataset.t]));
let tok = 0;
export async function render(quiet, isBack) {
  mark();
  const [k, ...a] = decodeURIComponent(location.hash.slice(1) || "home").split("/"), P = PAGES[k] || PAGES.home, my = ++tok, m = $("#main");
  if (!quiet) GUARD = null;
  $$(".mdl").forEach(x => x.remove());
  const root = tabs().some(t => t[0] === k) || k === "" || !PAGES[k];
  let H = [P.title, ""];
  const head = () => {
    const [t, s] = H;
    $("#top").innerHTML = `${root ? "" : `<button class="ib" id="bk" aria-label="رجوع"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>`}<button class="lgb" id="lg" aria-label="الرئيسية"><img src="logo.svg" alt="شعار نادي لقمان"></button><h1>${esc(t)}${s ? `<small>${esc(s)}</small>` : ""}</h1><button class="av" id="av" aria-haspopup="menu" aria-expanded="false" aria-label="حسابك">${esc(initial())}</button>`;
    $("#lg").onclick = () => go("home");
    if (!root) $("#bk").onclick = back;
  };
  drawTabs();
  // الصفحة القديمة تبقى حتى تجهز الجديدة، ولا يظهر الهيكل إلا إذا تأخرت
  const slow = quiet ? 0 : setTimeout(() => { if (my === tok) { head(); m.innerHTML = '<div class="sk"></div><div class="sk"></div>'; scrollTo(0, 0); } }, m.firstChild ? 220 : 0);
  try {
    const box = document.createElement("div");
    box.style.display = "contents";
    await P.f(box, a, { head: (t, s) => { H = [t, s]; if (box.isConnected && my === tok) head(); }, again: () => render(true), guard: f => (GUARD = f) });
    clearTimeout(slow);
    if (my !== tok) return;
    const y = scrollY; head(); m.replaceChildren(box);
    scrollTo(0, quiet ? y : isBack ? SCR[N] || 0 : 0); LASTY = scrollY;
    if (!quiet) { m.style.setProperty("--dx", slide(location.hash.slice(1) || "home", isBack)); m.classList.remove("in"); void m.offsetWidth; m.classList.add("in"); }
  } catch (e) {
    clearTimeout(slow);
    console.error(e);
    if (my === tok) { head(); m.innerHTML = `<div class="card empty"><i aria-hidden="true"></i><p>${e?.code === "permission-denied" ? "هذه الصفحة ليست ضمن صلاحياتك." : "تعذّر تحميل الصفحة. تأكد من الإنترنت."}</p><button class="btn soft mt" onclick="location.reload()">إعادة المحاولة</button></div>`; }
  }
}
