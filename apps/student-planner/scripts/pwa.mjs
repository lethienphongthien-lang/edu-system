// Chạy sau `expo export -p web`: thêm manifest, biểu tượng, service worker và gắn vào dist/index.html để cài được như ứng dụng (PWA).
import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const dist = new URL("../dist/", import.meta.url);
const app = JSON.parse(await readFile(new URL("../app.json", import.meta.url), "utf8")).expo;
const web = app.web;
if (!existsSync(new URL("index.html", dist))) throw new Error("Chưa có dist/index.html. Chạy `expo export -p web` trước.");

await mkdir(new URL("icons/", dist), { recursive: true });
// Biểu tượng 192 và 512 từ assets/icon.png (cần ImageMagick `convert`/`magick`, hoặc Python Pillow)
const icon = new URL("../assets/icon.png", import.meta.url).pathname;
for (const size of [192, 512]) {
  const out = new URL(`icons/icon-${size}.png`, dist).pathname;
  execFileSync("python3", ["-c", "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGBA').resize((int(sys.argv[3]),)*2,Image.LANCZOS).save(sys.argv[2])", icon, out, String(size)]);
}
await copyFile(new URL("../assets/icon.png", import.meta.url), new URL("icons/apple-touch-icon.png", dist));

await writeFile(new URL("manifest.webmanifest", dist), JSON.stringify({
  name: web.name, short_name: web.shortName, description: web.description, lang: web.lang,
  start_url: "/", scope: "/", display: web.display, orientation: "portrait",
  theme_color: web.themeColor, background_color: web.backgroundColor,
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
}, null, 2));

// Service worker: lưu sẵn vỏ app để mở được khi mất mạng; mạng ưu tiên cho trang, bộ nhớ đệm ưu tiên cho tệp tĩnh có mã băm
const files = [];
async function walk(dir, base) {
  for (const e of await readdir(new URL(dir, dist), { withFileTypes: true })) {
    if (e.isDirectory()) await walk(`${dir}${e.name}/`, base);
    else files.push("/" + dir + e.name);
  }
}
await walk("_expo/", "/"); await walk("assets/", "/").catch(() => {});
const shell = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", ...files];
const version = Date.now().toString(36);
await writeFile(new URL("sw.js", dist), `const CACHE = "student-planner-${version}";
const SHELL = ${JSON.stringify(shell)};
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("/")));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })));
});
`);

// Gắn vào index.html
const indexUrl = new URL("index.html", dist);
let html = await readFile(indexUrl, "utf8");
const head = `<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="${web.themeColor}"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="${web.shortName}">`;
const reg = `<script>if("serviceWorker"in navigator)addEventListener("load",function(){navigator.serviceWorker.register("/sw.js")})</script>`;
if (!html.includes("manifest.webmanifest")) html = html.replace("</head>", head + "</head>");
if (!html.includes("serviceWorker")) html = html.replace("</body>", reg + "</body>");
await writeFile(indexUrl, html);
console.log(`PWA sẵn sàng: ${files.length + 1} tệp trong bộ nhớ đệm, phiên bản ${version}`);
