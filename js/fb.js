// الاتصال بقاعدة البيانات، وذاكرة قراءات قصيرة تُمسح مع كل تعديل
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import * as F from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { FIREBASE_CONFIG } from "../config.js";
import { S } from "./state.js";

const app = initializeApp(FIREBASE_CONFIG);
export const auth = getAuth(app);
export const db = F.getFirestore(app);
export const { increment, serverTimestamp, deleteField, arrayUnion, runTransaction, Timestamp } = F;
export const ref = path => F.doc(db, path);
export const newRef = path => F.doc(F.collection(db, path));

// شروط الاستعلام مع نصّها، ليُعرف الاستعلام المكرر فلا يُقرأ مرتين
export const where = (f, o, v) => ({ k: `${f}${o}${JSON.stringify(v)}`, c: F.where(f, o, v) });
export const orderBy = (f, d) => ({ k: `~${f}${d || ""}`, c: F.orderBy(f, d) });
export const limit = n => ({ k: "#" + n, c: F.limit(n) });

// الحد المجاني 50 ألف قراءة يومياً: ما قُرئ يبقى 5 دقائق، والتعديل يمسح مجموعته وحدها
const CACHE = new Map(), LIVE = /^(\[\])?(apps|appStatus|msgs|numbers|activations|acts|fees|pays)(\/|\?|$)/;
export const clearCache = () => CACHE.clear();
const drop = path => { const up = path.slice(0, path.lastIndexOf("/")); for (const k of CACHE.keys()) if (k === path || k === "[]" + up || k.startsWith("[]" + up + "?")) CACHE.delete(k); };
const keep = (k, f) => {
  const c = CACHE.get(k);
  if (c && Date.now() - c.at < (LIVE.test(k) ? 60000 : 300000)) return c.p;
  const p = f().catch(e => {
    CACHE.delete(k);
    throw e;
  });
  CACHE.set(k, { p, at: Date.now() });
  return p;
};
// يعيد بيانات المستند، أو null إن لم يوجد
export const get = path => keep(path, async () => {
  const d = await F.getDoc(ref(path));
  return d.exists() ? { id: d.id, ...d.data() } : null;
});
export const list = (path, ...q) => keep(`[]${path}${q.length ? "?" + q.map(x => x.k).join("&") : ""}`, async () => (await F.getDocs(F.query(F.collection(db, path), ...q.map(x => x.c)))).docs.map(d => ({ id: d.id, ...d.data() }))).then(l => l.slice());
// العدد فقط: قراءة واحدة مهما كثرت السجلات
export const count = (path, ...q) => keep(`#${path}?${q.map(x => x.k).join("&")}`, async () => (await F.getCountFromServer(F.query(F.collection(db, path), ...q.map(x => x.c)))).data().count);
const done = path => x => (drop(path), x);
export const set = (path, v, o) => F.setDoc(ref(path), v, o || {}).then(done(path));
export const upd = (path, v) => F.updateDoc(ref(path), v).then(done(path));
export const del = path => F.deleteDoc(ref(path)).then(done(path));
export const add = (path, v) => F.addDoc(F.collection(db, path), v).then(done(path + "/x"));
// كتابة عدة مستندات معاً: تنجح كلها أو لا شيء (الحد 500)
export async function batch(ops) {
  for (let i = 0; i < ops.length; i += 450) {
    const b = F.writeBatch(db);
    for (const [k, path, v] of ops.slice(i, i + 450)) k === "del" ? b.delete(ref(path)) : k === "upd" ? b.update(ref(path), v) : b.set(ref(path), v, { merge: k === "merge" });
    await b.commit();
  }
  ops.forEach(o => drop(o[1]));
}
// العمليات الحساسة فقط: المالية والحذف والأدوار
export const audit = t => F.addDoc(F.collection(db, "audit"), { t: String(t).slice(0, 200), by: S.num, name: S.me?.name || "", at: F.serverTimestamp() }).catch(() => {});
