// التبويبات والتنقل: العنوان مثل #sec/ID/meets ليعمل زر الرجوع في الهاتف
import { ICONS } from "./icons.js";
import { signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { auth } from "./fb.js";
import { ROLES, S, isStu } from "./state.js";
import { ask } from "./ui.js";
import { $, $$, esc } from "./util.js";
export const PAGES = {};
export const page = (k, title, f) => (PAGES[k] = { title, f });
export const go = h => (location.hash === "#" + h ? render() : (location.hash = h));
const tabs = () => [["home", "الرئيسية", "home"], ...(isStu() ? [["rec", "سجلي", "rec"]] : []), ["club", "الأنشطة", "award"], ["ann", "الإعلانات", "ann"], ...(isStu() ? [] : [["lead", "الإدارة", "lead"]])];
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
export const drawTabs = () => {
  const cur = location.hash.slice(1).split("/")[0] || "home", T = tabs();
  const on = T.some(t => t[0] === cur) ? cur : ["act", "comp"].includes(cur) ? "club" : cur === "me" ? "home" : isStu() ? "rec" : "lead";
  $("#tabs").innerHTML = T.map(([k, l, i]) => `<button data-t="${k}" aria-label="${l}" ${k === on ? 'aria-current="page"' : ""}>${ICONS[i]}<span>${l}</span>${k === "ann" && S.newAnn ? "<i></i>" : ""}</button>`).join("");
  $$("#tabs [data-t]").forEach(b => (b.onclick = () => go(b.dataset.t)));
};
let tok = 0;
export async function render(quiet) {
  const [k, ...a] = decodeURIComponent(location.hash.slice(1) || "home").split("/"), P = PAGES[k] || PAGES.home, my = ++tok, m = $("#main");
  $$(".mdl").forEach(x => x.remove());
  const root = tabs().some(t => t[0] === k) || k === "" || !PAGES[k];
  const head = (t, s = "") => {
    $("#top").innerHTML = `${root ? "" : `<button class="ib" id="bk" aria-label="رجوع"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>`}<button class="lgb" id="lg" aria-label="الرئيسية"><img src="logo.svg" alt="شعار نادي لقمان"></button><h1>${esc(t)}${s ? `<small>${esc(s)}</small>` : ""}</h1><button class="av" id="av" aria-haspopup="menu" aria-expanded="false" aria-label="حسابك">${esc(initial())}</button>`;
    $("#lg").onclick = () => go("home");
    if (!root) $("#bk").onclick = () => (history.length > 1 ? history.back() : go("home"));
  };
  head(P.title);
  drawTabs();
  if (!quiet) { m.innerHTML = '<div class="sk"></div><div class="sk"></div>'; scrollTo(0, 0); }
  try {
    const box = document.createElement("div");
    box.style.display = "contents";
    await P.f(box, a, { head: (t, s) => my === tok && head(t, s), again: () => render(true) });
    if (my === tok) { const y = scrollY; m.replaceChildren(box); if (quiet) scrollTo(0, y); }
  } catch (e) {
    console.error(e);
    if (my === tok) m.innerHTML = `<div class="card empty"><i aria-hidden="true"></i><p>${e?.code === "permission-denied" ? "هذه الصفحة ليست ضمن صلاحياتك." : "تعذّر تحميل الصفحة. تأكد من الإنترنت."}</p><button class="btn soft mt" onclick="location.reload()">إعادة المحاولة</button></div>`;
  }
}
