// يجمع js و css في app/ ويضع رقم نسخة واحداً. التشغيل: node tools/build.mjs
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
let esbuild; try { esbuild = await import("esbuild"); } catch { esbuild = createRequire(process.env.ESB || "/")("esbuild"); }
const v = new Date().toISOString().replace(/\D/g, "").slice(0, 14), o = { bundle: true, minify: true, charset: "utf8", target: ["es2022", "safari16"], logLevel: "warning" };
await esbuild.build({ ...o, entryPoints: ["js/main.js"], outfile: "app/app.js", format: "esm", external: ["https://*"] });
await esbuild.build({ ...o, entryPoints: ["css/app.css"], outfile: "app/app.css", external: ["*.svg"] });
writeFileSync("app/app.css", readFileSync("app/app.css", "utf8").replace(/\.svg\)/g, `.svg?v=${v})`));
// لقطة الفتح داخل الصفحة نفسها، فلا تنتظر أي تنزيل
const op = (await esbuild.build({ ...o, entryPoints: ["js/stage.js"], format: "iife", write: false })).outputFiles[0].text.replace(/<\/script/g, "<\\/script");
writeFileSync("index.html", readFileSync("index.html", "utf8").replace(/<script id="open">[\s\S]*?<\/script>/, () => `<script id="open">${op}</script>`).replace(/(app\/app\.(?:js|css))\?v=\d+/g, `$1?v=${v}`));
writeFileSync("sw.js", readFileSync("sw.js", "utf8").replace(/BUILD = "\d+"/, `BUILD = "${v}"`));
console.log(v);
