// عمل المشرف عند المدير: للاطلاع، ولا يعدّله إلا بوضع «تصحيح» وسبب مكتوب يراه المشرف
// يُحفظ السبب في sections/{s}/fix/{id}، ولا تقبل القواعد تعديل المدير بلا هذا السجل
import { add, limit, list, orderBy, serverTimestamp } from "./fb.js";
import { ICONS } from "./icons.js";
import { S, mgr } from "./state.js";
import { $, $$, dm, esc, today } from "./util.js";
import { form } from "./ui.js";
// من يعمل في الشعبة: مشرفها أو مساعدها، أو البديل يوم اللقاء واليوم الذي يليه
export const mine = sec => !!sec.open && ((sec.staff || []).includes(S.num) || (sec.sub?.num === S.num && Date.now() >= sec.sub.a && Date.now() < sec.sub.z));
let F = null;
const spot = () => location.hash.slice(1).split("/").slice(0, 3).join("/"), on = sec => F && F.sid === sec.id && F.at === spot() && mgr();
export const work = sec => mine(sec) || !!on(sec);
// حقل يرافق كل كتابة: فارغ للمشرف، ورقم سجل التصحيح للمدير. يُنشأ السجل عند أول تعديل فعلي
export async function fx(sec, k, ref, t = "") {
  if (mine(sec)) return {};
  if (!on(sec)) throw Object.assign(new Error("fix"), { code: "permission-denied" });
  const f = F, key = k + "|" + ref;
  return { fix: await (f.ids[key] ||= add(`sections/${sec.id}/fix`, { k, ref: String(ref), t, why: f.why, by: S.num, n: S.me.name, d: today(), at: serverTimestamp() }).then(r => r.id).catch(e => { delete f.ids[key]; throw e; })) };
}
export const fixBar = sec => (!mgr() || mine(sec) ? "" : on(sec)
  ? `<div class="al warn fxb">${ICONS.edit}<span>وضع التصحيح: ${esc(F.why)}</span><button class="btn s" data-fxe>إنهاء</button></div>`
  : `<div class="al ok fxb"><span>للاطلاع. هذا عمل مشرف الشعبة.</span><button class="btn s" data-fx>تصحيح</button></div>`);
export function bindFix(r, sec, again) {
  $$("[data-fx]", r).forEach(b => (b.onclick = () => form("تصحيح", [{ k: "why", l: "سبب التصحيح", req: 1, max: 160, ph: "مثل: سُجّل غائباً وهو حاضر", h: "يظهر السبب واسمك لمشرف الشعبة." }], async v => { if (v.why.length < 3) return false; F = { sid: sec.id, at: spot(), why: v.why, ids: {} }; again(); }, { ok: "متابعة" })));
  $$("[data-fxe]", r).forEach(b => (b.onclick = () => { F = null; again(); }));
}
// ما صحّحه المدير: للمشرف والإدارة
export const fixes = sid => list(`sections/${sid}/fix`, orderBy("at", "desc"), limit(40)).catch(() => []);
export const KN = { att: "الحضور", run: "المحاور", q: "التسميع", task: "المهام" };
export const fixNote = (L, more = 3) => L.slice(0, more).map(x => `<div class="al fxn">${ICONS.edit}<span>عدّلها المدير: ${esc(x.why)}<small>${KN[x.k] || ""}${x.t ? " " + esc(x.t) : ""}، ${esc(x.n)}، <bdi>${dm(x.d)}</bdi></small></span></div>`).join("");
