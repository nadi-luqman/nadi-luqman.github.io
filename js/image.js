// الصور: تصغير صورة الإعلان، ورسم البطاقة والتقرير كصورة للمشاركة
export const shrink = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const k = Math.min(1, 1100 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); let q = 0.75, d; do d = c.toDataURL("image/jpeg", q); while (d.length > 7e5 && (q -= 0.15) > 0.2); URL.revokeObjectURL(i.src); ok(d); }; i.onerror = () => no(new Error("img")); i.src = URL.createObjectURL(f); });
export const im = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
export async function sendCanvas(c, name) {
  const b = new Blob([Uint8Array.from(atob(c.toDataURL("image/png").split(",")[1]), x => x.charCodeAt(0))], { type: "image/png" }), f = new File([b], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {});
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click();
}
const FF = '"IBM Plex Sans Arabic", sans-serif';
// الخط بأوزانه كلها قبل الرسم، وإلا رُسم بعض النص بخط الجهاز
export const fonts = () => Promise.all([500, 600, 700].map(w => document.fonts.load(`${w} 30px "IBM Plex Sans Arabic"`, "نادي 12"))).catch(() => {});
const wrap = (x, t, w) => { const o = []; for (const p of String(t).split("\n")) { let l = ""; for (const k of p.split(" ")) { const n = l ? l + " " + k : k; if (l && x.measureText(n).width > w) { o.push(l); l = k; } else l = n; } o.push(l); } return o; };
// صفحة بيضاء برأس أخضر: rows قائمة عناوين وأسطر [يمين، يسار] وجداول
export async function reportImage(title, sub, blocks, name) {
  await fonts();
  const W = 1080, P = 64, mark = await im("mark-cream.svg"), fe = await im("feather.svg"), m = document.createElement("canvas").getContext("2d");
  const run = (x, draw) => {
    let y = 300; const F = (w, s) => (x.font = `${w} ${s}px ${FF}`), T = (t, X, c, al = "right") => { if (!draw) return; x.textAlign = al; x.fillStyle = c; x.fillText(t, X, y); };
    x.direction = "rtl";
    for (const b of blocks) {
      if (b.h) { y += 66; F(700, 36); T(b.h, W - P, "#24594a"); y += 16; if (draw) { x.fillStyle = "#42806d33"; x.fillRect(P, y, W - 2 * P, 2); } y += 8; }
      for (const [a, v, c] of b.l || []) { F(700, 32); const vw = v ? x.measureText(v).width : 0; F(500, 32); wrap(x, a, W - 2 * P - vw - 30).forEach((s, i) => { y += i ? 44 : 54; F(500, 32); T(s, W - P, "#17211d"); if (!i && v) { F(700, 32); T(v, P, c || "#17211d", "left"); } }); }
      if (b.t) { const n = b.t[0].length - 1, cw = 150, X = i => P + cw * (n - i) + cw / 2; b.t.forEach((r, k) => { y += k ? 56 : 58; F(k ? 500 : 600, k ? 30 : 26); let s = r[0]; while (x.measureText(s).width > W - 2 * P - cw * n - 10 && s.length > 4) s = s.slice(0, -2); T(s === r[0] ? s : s + "…", W - P, k ? "#17211d" : "#4c5a54"); r.slice(1).forEach((c, i) => T(String(c), X(i + 1), k ? "#17211d" : "#4c5a54", "center")); }); }
    }
    return y;
  };
  const H = Math.max(900, Math.ceil(run(m, false)) + 130), c = document.createElement("canvas"), x = c.getContext("2d"); c.width = W; c.height = H;
  x.fillStyle = "#fbfdfc"; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(W, 0, 0, 260); g.addColorStop(0.3, "#42806d"); g.addColorStop(1, "#33695a"); x.fillStyle = g; x.fillRect(0, 0, W, 260);
  x.save(); x.beginPath(); x.rect(0, 0, W, 260); x.clip(); x.globalAlpha = 0.13; x.drawImage(fe, 330, -110, 260, 486); x.restore(); x.drawImage(mark, 56, 46, 164, 169);
  x.direction = "rtl"; x.textAlign = "right"; x.fillStyle = "#fff4ee"; let z = 54; do x.font = `700 ${z}px ${FF}`; while (x.measureText(title).width > W - 330 && (z -= 2) > 28); x.fillText(title, W - P, 122); x.font = `500 32px ${FF}`; x.fillText(sub, W - P, 184);
  run(x, true); x.textAlign = "center"; x.fillStyle = "#4c5a54"; x.font = `500 26px ${FF}`; x.fillText("نادي لقمان التربوي", W / 2, H - 48);
  return sendCanvas(c, name);
}

