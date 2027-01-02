// التبويبات والتنقل: العنوان مثل #sec/ID/meets ليعمل زر الرجوع في الهاتف
import { ICONS } from "./icons.js";
import { signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { auth } from "./fb.js";
import { ROLES, S, has, isStu, roleOf, seeAll } from "./state.js";
import { ask } from "./ui.js";
import { $, $$, esc } from "./util.js";
export const PAGES = {};
// الكمبيوتر: قائمة جانبية بدل الشريط السفلي، وقائمة بجانب التفاصيل
const WIDE = matchMedia("(min-width:1000px)");
export const wide = () => WIDE.matches;
export const SIDE = { f: null };
export const page = (k, title, f) => (PAGES[k] = { title, f });
export const go = h => (location.hash === "#" + h ? render() : (location.hash = h));
// لكل صفحة رقمها في سجل التصفح: يُعرف منه الرجوع من التقدّم، ومكان التمرير الذي كانت عليه
let N = history.state?.n || 0, GUARD = null, SKIP = 0;
const SCR = {};
const mark = () => { if (history.state?.n === undefined) history.replaceState({ n: N }, ""); else N = history.state.n; };
export const swap = h => history.replaceState({ n: N }, "", h);
// الصفحة التي فوق كل صفحة، لمن فتحها من رابط مباشر
const termId = () => S.term?.id;
const UP = { sec: () => (seeAll() && termId() ? "term/" + termId() : "lead"), stu: a => `sec/${a[0]}/st`, meet: a => `sec/${a[0]}/meets`, person: () => "people", fee: () => (seeAll() && termId() ? "fees/" + termId() : "fees"), act: () => "acts", comp: a => (isStu() ? "comps" : !termId() || (a[0] === "all" && !seeAll()) ? "lead" : `comps/${termId()}${seeAll() ? "" : "/" + a[0]}`), term: () => "terms", comps: a => (seeAll() && a[0] ? "term/" + a[0] : "lead"), supatt: a => (a[0] || termId() ? "term/" + (a[0] || termId()) : "lead"), sups: a => (a[0] || termId() ? "term/" + (a[0] || termId()) : "lead"), rep: a => "reports/" + (a[1] || termId() || ""), report: a => (a[1] && a[1] !== "all" && !isStu() ? `report/${a[0]}/all` : isStu() ? "rec" : `sec/${a[0]}/more`), qall: a => (a[0] || termId() ? "term/" + (a[0] || termId()) : "lead"), grid: a => `sec/${a[0]}/meets`, hifz: a => (a[1] ? "quran/" + a[1] : "term/" + a[0]), honor: () => (seeAll() && termId() ? "term/" + termId() : "lead"), me: () => "home", msg: () => "home", mine: () => "home" };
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
// الشريط السفلي: ما يفتحه صاحب الدور كل يوم. [المفتاح، الاسم، الأيقونة، الرابط]
const compsOn = () => S.term && S.term.comps !== false, atT = (k, none = k) => (termId() ? `${k}/${termId()}` : none);
const ANN = ["ann", "الإعلانات", "ann"], ACTS = ["acts", "الأنشطة", "star"], PPL = ["people", "الأعضاء", "members"], REPS = () => ["reports", "التقارير", "report", atT("reports")], TERM = () => ["term", "الفصل", "plan", atT("term", "terms")], FUND = ["fund", "الصندوق", "fund"];
const BAR = {
  stu: () => [["rec", "سجلي", "rec"], ...(compsOn() ? [["comps", "المسابقات", "trophy"]] : []), ACTS, ANN],
  mgr: () => [TERM(), PPL, REPS()], owner: () => [TERM(), REPS(), FUND],
  sup: () => [["mts", "اللقاءات", "meetings"], ["sts", "الطلاب", "members"], ANN],
  fin: () => [["fees", "الأقساط", "fees", atT("fees")], FUND, ANN], reg: () => [["apps", "الطلبات", "apps"], PPL, ANN],
  media: () => [["shoot", "التصوير", "cam", atT("shoot")], ANN, ACTS],
};
const tabs = () => [["home", "الرئيسية", "home"], ...BAR[roleOf()](), ...(isStu() ? [] : [["lead", "الإدارة", "lead"]])].map(t => [t[0], t[1], t[2], t[3] || t[0]]);
// الاختصارات في الرئيسية: صفحات الدور التي ليست في الشريط
export const shorts = mine => {
  const sup = [["tks", "المهام", "tasks"], ["qrn", "الحفظ", "notes"], ...(compsOn() ? [["cps", "المسابقات", "trophy"]] : [])], cm = compsOn() ? [["comps", "المسابقات", "trophy", atT("comps")]] : [], r = roleOf();
  const L = { stu: [], mgr: [ACTS, ANN, ...cm, ["fees", "الأقساط", "fees", atT("fees")]], owner: [ACTS, ANN, ...cm, PPL], sup: [ACTS, ...sup], fin: [ACTS, ...(termId() ? [["rep", "التقارير", "report", atT("rep/fin")]] : [])], reg: [ACTS], media: [] }[r];
  return [...L, ...(mine && r !== "sup" ? [["mts", "اللقاءات", "meetings"], ["sts", "الطلاب", "members"], ...(["fin", "reg", "media"].includes(r) ? sup : [])] : [])].map(t => [t[0], t[1], t[2], t[3] || t[0]]);
};
// الزر الذي تتبعه كل صفحة ليست في الشريط
const PAR = { act: ["acts"], acts: ["home"], ann: ["home"], person: ["people"], reqs: ["people"], fee: ["fees"], fees: ["term"], rep: ["reports"], report: ["reports"], comp: ["comps", "term"], meet: ["mts", "term"], grid: ["mts", "term"], stu: ["sts", "term"], tks: ["home"], qrn: ["home"], cps: ["home"], mts: ["home"], sts: ["home"], me: ["home"], msg: ["home"], mine: ["home"], ...Object.fromEntries(["terms", "sec", "supatt", "sups", "qall", "hifz", "plan", "quran", "honor", "comps", "shoot"].map(k => [k, ["term"]])) };
export const initial = () => (S.me?.name || "").trim()[0] || "ل";
const mode = () => document.documentElement.dataset.m || "auto";
export const setMode = m => { m === "auto" ? delete document.documentElement.dataset.m : (document.documentElement.dataset.m = m); try { localStorage.setItem("lq_mode", m); } catch {} };
export const modeSeg = () => `<div class="seg">${[["auto", "تلقائي"], ["light", "فاتح"], ["dark", "داكن"]].map(([k, l]) => `<button data-m="${k}" aria-selected="${mode() === k}">${l}</button>`).join("")}</div>`;
export async function leave() { if (await ask("هل تريد تسجيل الخروج من هذا الجهاز؟", "تسجيل الخروج")) { await signOut(auth); location.hash = ""; location.reload(); } }
const closeUM = () => { $("#um")?.remove(); $("#av")?.setAttribute("aria-expanded", "false"); };
function openUM() {
  const d = document.createElement("div"), role = isStu() ? (S.me.grade ? "الصف " + S.me.grade : "طالب") : (S.me.roles || []).map(x => ROLES[x]?.[0]).join("، ") || "مشرف";
  d.id = "um"; d.className = "um"; d.setAttribute("role", "menu");
  d.innerHTML = `<div class="umh"><span class="av">${esc(initial())}</span><div class="gr"><b>${esc(S.me.name)}</b><small><bdi>${S.num}</bdi>، ${esc(role)}</small></div></div><button class="umi" data-u="me" role="menuitem">${ICONS.user}<span>حسابي</span></button><button class="umi" data-card role="menuitem">${ICONS.card}<span>بطاقتي</span></button><div class="umi">${ICONS.look}<span>المظهر</span></div>${modeSeg()}<button class="umi out" data-u="out" role="menuitem">${ICONS.out}<span>تسجيل الخروج</span></button><p class="sig">تصميم وتطوير مؤسسة ميراث العلم والأدب</p>`;
  $("#top").append(d); $("#av").setAttribute("aria-expanded", "true");
  d.onclick = e => { if (e.target.closest("[data-card]")) closeUM(); const u = e.target.closest("[data-u]")?.dataset.u, m = e.target.closest("[data-m]"); if (m) { setMode(m.dataset.m); $$("[data-m]", d).forEach(b => b.setAttribute("aria-selected", b === m)); } if (u) { closeUM(); u === "me" ? go("me") : leave(); } };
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
const slide = (h, isBack) => { const a = LAST === null ? -1 : spot(LAST), b = spot(h), same = LAST === h, d = LAST === null || same || wide() ? 0 : isBack ? 1 : a >= 0 && b >= 0 ? (b > a ? -1 : 1) : b >= 0 ? 1 : -1; LAST = h; return d * 34 + "px"; };
// الشريط السفلي يُبنى مرة واحدة، ثم يتحرك مؤشره فقط
export const drawTabs = () => {
  const cur = location.hash.slice(1).split("/")[0] || "home", T = tabs(), n = $("#tabs"), key = T.map(t => t[3]).join();
  const hasT = k => T.some(t => t[0] === k), on = hasT(cur) ? cur : (PAR[cur] || []).find(hasT) || (cur === "act" ? "home" : isStu() ? "rec" : "lead");
  if (n.dataset.k !== key) { n.dataset.k = key; delete n.dataset.r; n.innerHTML = '<span class="pl" aria-hidden="true"></span>' + T.map(([k, l, i, h]) => `<button data-t="${k}" data-to="${h}" aria-label="${l}">${ICONS[i]}<span>${l}</span></button>`).join(""); $$("[data-t]", n).forEach(b => (b.onclick = () => go(b.dataset.to))); }
  $$("[data-t]", n).forEach(b => (b.dataset.t === on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  pill();
  dot();
};
// نقطة حمراء على الزر الذي فيه جديد أو مطلوب
export const dot = () => { $$("#tabs [data-t],.scs [data-t]").forEach(b => b.classList.toggle("dot", !!S.dots[b.dataset.t])); $$("#side [data-h]").forEach(a => ($(".sd", a).hidden = !S.dots[a.dataset.h])); };
// القائمة الجانبية: كل ما يخص دور صاحب الحساب، بضغطة واحدة
let SG = null, SAT = 0;
const line = i => `<a href="#${i.h}" data-h="${i.h}">${ICONS[i.ic] || ""}<span>${i.t}</span>${i.x || ""}<i class="sd" ${S.dots[i.h] ? "" : "hidden"}></i></a>`;
export async function drawSide(force) {
  const n = $("#side");
  if (!wide()) return;
  if (!SG || force || Date.now() - SAT > 60000) {
    SAT = Date.now();
    const it = (h, ic, t) => ({ h, ic, t }), G = await (isStu()
      ? [["", [it("home", "home", "الرئيسية"), it("rec", "rec", "سجلي"), ...(S.term && S.term.comps !== false ? [it("comps", "trophy", "المسابقات")] : []), it("acts", "star", "الأنشطة"), it("ann", "ann", "الإعلانات"), it("msg", "notes", "ملاحظاتي للنادي"), it("me", "user", "حسابي")]]]
      : SIDE.f(true).then(g => [["", [it("home", "home", "الرئيسية")]], ...g, ["النادي", [it("acts", "star", "الأنشطة"), it("ann", "ann", "الإعلانات")]]]).catch(() => SG || []));
    SG = G;
    const html = `<a class="sl" href="#home"><img src="logo.svg" alt=""><b>نادي لقمان التربوي</b></a><nav>${G.map(([t, l]) => (t ? `<section><h2>${t}</h2>${l.map(line).join("")}</section>` : `<section>${l.map(line).join("")}</section>`)).join("")}</nav>`;
    if (n.dataset.v !== html) { const y = $("nav", n)?.scrollTop || 0; n.dataset.v = html; n.innerHTML = html; $("nav", n).scrollTop = y; }
  }
  let h = location.hash.slice(1) || "home", on = null;
  const A = $$("[data-h]", n);
  if (A.some(x => x.dataset.h === `${h}/${S.term?.id}`)) h += "/" + S.term.id;
  for (let k = 0; k < 4 && !on; k++) { on = A.filter(a => h === a.dataset.h || h.startsWith(a.dataset.h + "/")).sort((x, y) => y.dataset.h.length - x.dataset.h.length)[0]; if (!on) h = upOf("#" + h); }
  A.forEach(a => (a === on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  on?.scrollIntoView({ block: "nearest" });
  dot();
}
WIDE.addEventListener("change", () => S.user && render(true));
// صفحات تُعرض وبجانبها قائمتها
const MASTER = { person: () => "people", fee: a => "fees/" + a[0].split("_")[0], stu: a => "roster/" + a[0] };
const calm = (k, a) => ({ head() {}, guard() {}, side: true, again: () => sideList(k, a) });
async function sideList(k, a, el) {
  const old = $("#main > .pl-list"), n = el || document.createElement("div"), y = old?.scrollTop || 0;
  n.className = "pl-list"; n.dataset.k = [k, ...a].join("/");
  await PAGES[k].f(n, a, calm(k, a));
  if (!el && old) { old.replaceWith(n); n.scrollTop = y; markSel(); }
  return n;
}
// التنقل داخل القائمة الجانبية للتفاصيل لا يضيف إلى السجل، فيعود زر الرجوع إلى الجدول
document.addEventListener("click", e => { const a = e.target.closest?.(".pl-list a[href^='#']"); if (!a || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (a.getAttribute("href") !== location.hash) { swap(a.getAttribute("href")); render(); } });
const markSel = () => { const h = location.hash; $$("#main > .pl-list [href]").forEach(a => a.classList.toggle("sel", a.getAttribute("href") === h)); };
// على الكمبيوتر: أزرار الصفحة في شريط واحد فوق المحتوى، والبطاقة الوحيدة في قسمها تأخذ العرض كله
function tidy(box) {
  if (!wide()) return;
  const K = [...box.children], B = K.filter(e => (e.matches(".btn:not(.svb):not(.redt):not(.red)") || (e.matches(".row") && e.querySelector(".btn") && !e.querySelector(".red,.redt"))) && !e.hidden), at = K.find(e => e.matches("section,.card:not(.fch)") && !e.matches(".hero,.idc")), o = K.find(e => e.matches(".obs"));
  if (o && at) at.before(o);
  if (B.length && at) { const d = document.createElement("div"); d.className = "pbar"; at.before(d); B.sort((a, b) => a.matches(".soft") - b.matches(".soft")).forEach(b => (b.matches(".row") ? d.append(...b.children) : d.append(b))); }
  let g = []; const end = () => { if (g.length === 1) g[0].classList.add("cs"); g = []; };
  for (const e of box.children) getComputedStyle(e).columnSpan === "all" ? end() : e.offsetHeight && g.push(e);
  end();
}
// صفحات لأدوار محددة: من فتحها برابط مباشر وليست له يرى رسالة واضحة. والبيانات نفسها تحميها قواعد القاعدة
const adm = () => has("admin"), staff = () => !isStu(), NEED = { roles: adm, backup: adm, audit: adm, terms: seeAll, reqs: () => seeAll() || has("reg"), rec: isStu, msg: isStu, ...Object.fromEntries(["lead", "reports", "mine", "tks", "qrn", "cps", "mts", "sts", "sec", "hifz", "people"].map(k => [k, staff])) };
export const dirty = () => !!GUARD?.();
export const resetNav = () => { SG = null; };
let tok = 0;
export async function render(quiet, isBack) {
  mark();
  const [k, ...a] = decodeURIComponent(location.hash.slice(1) || "home").split("/"), P = PAGES[k] || PAGES.home, my = ++tok, m = $("#main"), ms = wide() && !isStu() && MASTER[k]?.(a);
  if (!quiet) GUARD = null;
  $$(".mdl").forEach(x => x.remove());
  const root = tabs().some(t => t[3] === [k, ...a].join("/") || (t[0] === k && t[3] === k)) || k === "" || !PAGES[k];
  let H = [P.title, ""];
  const head = () => {
    const [t, s] = H;
    $("#top").innerHTML = `${root ? "" : `<button class="ib" id="bk" aria-label="رجوع"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>`}<button class="lgb" id="lg" aria-label="الرئيسية"><img src="logo.svg" alt="شعار نادي لقمان التربوي"></button><h1>${esc(t)}${s ? `<small>${esc(s)}</small>` : ""}</h1><button class="av" id="av" aria-haspopup="menu" aria-expanded="false" aria-label="حسابك">${esc(initial())}</button>`;
    $("#lg").onclick = () => go("home");
    if (!root) $("#bk").onclick = back;
  };
  drawTabs();
  drawSide();
  // الصفحة القديمة تبقى حتى تجهز الجديدة، ولا يظهر الهيكل إلا إذا تأخرت
  const slow = quiet ? 0 : setTimeout(() => { if (my === tok) { head(); (ms && $(".pl-det", m) ? $(".pl-det", m) : m).innerHTML = '<div class="sk"></div><div class="sk"></div>'; if (!ms) m.className = ""; scrollTo(0, 0); } }, m.firstChild ? 220 : 0);
  try {
    if (NEED[k] && !NEED[k]()) throw { code: "permission-denied" };
    const box = document.createElement("div");
    box.style.display = "contents";
    const L0 = ms && $(".pl-list", m), same = L0 && L0.dataset.k === ms, [mk, ...ma] = (ms || "").split("/");
    const side = ms && (!same || quiet) ? sideList(mk, ma, document.createElement("div")).catch(() => null) : null;
    await P.f(box, a, { head: (t, s) => { H = [t, s]; if (box.isConnected && my === tok) head(); }, again: () => render(true), guard: f => (GUARD = f) });
    clearTimeout(slow);
    if (my !== tok) return;
    const y = scrollY, LS = side && (await side);
    if (my !== tok) return;
    head(); m.dataset.p = k;
    if (ms && (same || LS)) {
      const d = document.createElement("div"), ly = L0?.scrollTop || 0; d.className = "pl-det"; d.append(...box.childNodes); box.isSplit = d;
      m.className = "split";
      if (same && !LS) $(".pl-det", m).replaceWith(d); else m.replaceChildren(LS, d);
      if (same) $(".pl-list", m).scrollTop = ly;
      markSel(); tidy(d);
      if (!same) $(".pl-list .sel", m)?.scrollIntoView({ block: "nearest" });
      if (!quiet) d.classList.add("in");
      scrollTo(0, quiet ? y : 0); LASTY = scrollY; LAST = location.hash.slice(1);
      return;
    }
    m.className = ""; m.replaceChildren(box); tidy(box); if (k === "sec" && $("#b", box)) tidy($("#b", box));
    scrollTo(0, quiet ? y : isBack ? SCR[N] || 0 : 0); LASTY = scrollY;
    if (!quiet) { m.style.setProperty("--dx", slide(location.hash.slice(1) || "home", isBack)); m.classList.remove("in"); void m.offsetWidth; m.classList.add("in"); }
  } catch (e) {
    clearTimeout(slow);
    if (e?.code !== "permission-denied") console.error(e);
    if (my === tok) { head(); m.innerHTML = `<div class="card empty"><i aria-hidden="true"></i><p>${e?.code === "permission-denied" ? "هذه الصفحة ليست ضمن صلاحياتك." : "تعذّر تحميل الصفحة. تأكد من الإنترنت."}</p><button class="btn soft mt" onclick="location.reload()">إعادة المحاولة</button></div>`; }
  }
}
