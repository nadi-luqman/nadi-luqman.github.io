// لقطة الفتح: تُكتب داخل index.html نفسه، فتبدأ الريشة من أول لحظة قبل تنزيل بقية الموقع
import { ENG, LOGO, PEN } from "./logo.js";
const $ = (q, r = document) => r.querySelector(q), G = () => $("#auth");
const HTML = `<div class="cur">${ENG}${ENG}<div class="hd"><div><button class="bk" aria-label="رجوع"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><h1><span></span><small></small></h1></div><div class="pr"><i></i><b></b>${PEN}</div></div>${LOGO}</div><div class="gm"><div class="dh"><button class="bk" aria-label="رجوع"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><h1><span></span><small></small></h1></div><div class="gc"></div><div class="gx"><button class="btn soft" data-v="act">أول مرة تدخل؟ فعّل حسابك</button><p class="sp"><span>طالب جديد؟</span></p><div class="row"><button class="btn soft" data-v="app">تسجيل طالب</button><button class="btn soft" data-v="st">متابعة الطلب</button></div></div></div>`;
// ---------- الافتتاحية: الريشة تكتب «لقمان» ثم ترتفع الستارة ----------
export const calm = () => window.__notour || matchMedia("(prefers-reduced-motion:reduce)").matches;
const K = 0.29527, TIP = [163.4, 344.6], R = -64, SC = 0.62, ez = t => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const T1 = 260, T2 = T1 + 1200, T3 = T2 + 230, T4 = T3 + 520, T5 = T4 + 480, END = T5 + 1250; // يثبت الشعار والاسم كاملين 0.9 ثانية قبل أن ترتفع الستارة
let raf, qt, fin = null, hold = false, ended = false;
const segs = () => ["l", "q", "m", "a", "n"].map(k => { const p = $("#w-" + k); return { p, L: p.getTotalLength() }; });
const ink = (s, l) => { s.p.style.strokeDasharray = s.L + 1; s.p.style.strokeDashoffset = s.L + 1 - l; s.p.style.visibility = l > 0 ? "" : "hidden"; };
function done() {
  cancelAnimationFrame(raf);
  const q = $("#quill"), l = $("#logo"), op = G().classList.contains("op");
  if (fin) { fin(); fin = null; }
  if (!q) return;
  segs().forEach(s => ink(s, s.L + 1)); q.removeAttribute("transform"); q.style.opacity = ""; l.classList.remove("wr1", "dot", "nam"); ended = true;
  if (hold) return G().classList.add("wait"); // انتهت الكتابة والموقع لم يجهز: تبقى الريشة تتحرك
  if (!op) G().classList.remove("intro");
}
function quick() {
  if (calm()) return;
  G().classList.add("now", "intro"); void G().offsetWidth; G().classList.remove("now"); G().classList.add("quick");
  clearTimeout(qt); qt = setTimeout(() => { G().classList.remove("intro"); setTimeout(() => G().classList.remove("quick"), 500); }, 380);
}
function play() {
  cancelAnimationFrame(raf);
  if (calm()) return;
  const q = $("#quill"), lg = $("#logo"), sg = segs(), A = sg.slice(0, 4), AL = A.reduce((s, x) => s + x.L, 0);
  const put = (x, y, r, s) => q.setAttribute("transform", `translate(${x} ${y}) rotate(${r}) scale(${s}) translate(${-TIP[0]} ${-TIP[1]})`), at = (s, l) => { const a = s.p.getPointAtLength(l); return [a.x * K, a.y * K]; }, mv = (a, b, k, h) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * h];
  G().classList.add("intro"); lg.classList.remove("dot", "nam"); lg.classList.add("wr1"); sg.forEach(s => ink(s, 0)); q.style.opacity = 0;
  const s0 = at(sg[0], 0), aE = at(sg[3], sg[3].L), nS = at(sg[4], 0), nE = at(sg[4], sg[4].L);
  let t0;
  const f = n => {
    t0 ??= n; const x = n - t0;
    if (x >= END || !q.isConnected) return done();
    if (x < T1) { const k = 1 - (1 - x / T1) ** 3; q.style.opacity = k; put(s0[0] + 40 * (1 - k), s0[1] - 50 * (1 - k), R, SC); }
    else {
      q.style.opacity = 1;
      // «لقما» جرّة واحدة، ثم قوس النون، والريشة مائلة على الجهة الفارغة
      let l = ez(Math.min(1, (x - T1) / (T2 - T1))) * AL, p = aE, hit = false;
      for (const s of A) { const c = Math.min(s.L, Math.max(0, l)); ink(s, l >= s.L ? s.L + 1 : c); if (!hit && l <= s.L) { p = at(s, c); hit = true; } l -= s.L; }
      if (x < T2) put(p[0], p[1], R + Math.sin(x / 110) * 2, SC);
      else if (x < T3) put(...mv(aE, nS, ez((x - T2) / (T3 - T2)), 14), R, SC);
      else if (x < T4) { const c = ez((x - T3) / (T4 - T3)) * sg[4].L; ink(sg[4], c); put(...at(sg[4], c), R, SC); }
      else { ink(sg[4], sg[4].L + 1); lg.classList.add("dot"); const k = ez(Math.min(1, (x - T4) / (T5 - T4))); put(...mv(nE, TIP, k, 34), R * (1 - k), SC + (1 - SC) * k); if (x > T5 - 120) lg.classList.add("nam"); }
    }
    raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
}

addEventListener("keydown", e => { if (["Escape", "Enter", " "].includes(e.key) && !G().hidden && G().classList.contains("intro") && (fin || !e.target.closest?.("form"))) { e.preventDefault(); done(); } });
const st = (window.__st = { ENG, HTML, calm, play, done, quick, live: false,
  // يستلم الموقع اللقطة وهي تُكتب: من سجّل دخوله تنتظره حتى تنتهي ثم ترتفع، وغيره تنكشف له صفحة الدخول
  take(inn) {
    st.live = hold = false; const c = G().classList; c.remove("wait"); $(".slow")?.remove(); c.toggle("op", inn);
    if (!inn && ended) requestAnimationFrame(() => requestAnimationFrame(() => c.remove("intro")));
    return st.run;
  } });
if (!calm() && !document.hidden) {
  let out = false; try { out = localStorage.getItem("lq_in") === "0"; } catch {}
  window.__op = st.live = hold = true; $("#boot")?.remove();
  G().hidden = false; G().innerHTML = HTML; G().className = out ? "" : "op";
  $(".cur").onclick = () => G().classList.contains("intro") && done();
  st.run = new Promise(r => { fin = r; play(); setTimeout(() => fin && done(), 6500); });
  setTimeout(() => { if (!hold) return; $(".cur").insertAdjacentHTML("beforeend", '<button class="slow">الاتصال بطيء. إعادة المحاولة</button>'); $(".slow").onclick = () => location.reload(); }, 15000);
}

// المكان خلف الساعة والبطارية بلون الشاشة نفسها: أخضر مع الافتتاحية وصفحة الدخول، ثم لون خلفية الموقع، وأغمق خلف النوافذ المنبثقة
const H = document.documentElement, dk = matchMedia("(prefers-color-scheme:dark)"), mix = (c, k) => "#" + c.map((v, i) => Math.round(v * (1 - k) + [8, 20, 16][i] * k).toString(16).padStart(2, "0")).join("");
const bar = () => {
  const g = !!$("#boot") || !G().hidden, d = (H.dataset.m || (dk.matches ? "dark" : "light")) === "dark", k = $("body > .tour, body > .cdm") ? 0.66 : $("body > .mdl") ? 0.5 : 0, c = g ? "#42806d" : mix(d ? [12, 20, 17] : [228, 238, 234], k), m = $('meta[name="theme-color"]');
  H.classList.toggle("grn", g);
  if (m.content !== c) m.content = c;
};
if (navigator.standalone) H.classList.add("ios"), document.body.insertAdjacentHTML("beforeend", '<div class="sbar" aria-hidden="true"></div>');
const ob = new MutationObserver(bar);
ob.observe(document.body, { childList: true }); ob.observe(G(), { attributes: true, attributeFilter: ["hidden"] }); ob.observe(H, { attributes: true, attributeFilter: ["data-m"] });
dk.addEventListener("change", bar); bar();
