import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { products, deploymentModes, faq } from "./content.mjs";

const root = new URL("./", import.meta.url);
const output = new URL("./dist/", root);
const site = new URL(process.env.SITE_URL ?? "https://lethienphongthien-lang.github.io/edu-system/");
if (site.protocol !== "https:" || site.search || site.hash || site.username || site.password) {
  throw new Error("SITE_URL must be a public HTTPS site address.");
}
if (!site.pathname.endsWith("/")) site.pathname += "/";
const repository = new URL(process.env.REPOSITORY_URL ?? "https://github.com/lethienphongthien-lang/edu-system");
if (repository.origin !== "https://github.com" || !/^\/[\w.-]+\/[\w.-]+\/?$/.test(repository.pathname)
    || repository.search || repository.hash || repository.username || repository.password) {
  throw new Error("REPOSITORY_URL must be a GitHub repository address.");
}
const inquiry = new URL(repository.href.replace(/\/$/, "") + "/issues/new");
inquiry.searchParams.set("title", "Yêu cầu demo Edu System");
inquiry.searchParams.set("body", "Ứng dụng quan tâm:\n\nQuy trình nhà trường muốn xem trong buổi demo:\n");
const requestDemo = inquiry.href;
const siteTitle = "Edu System | Phần mềm quản lý trường học";
const siteDescription = "Edu System kết nối EduConnect, Cổng Đoàn, Thư viện và Dashboard lãnh đạo bằng Danh bạ học sinh chung và đăng nhập một lần.";
const text = (value) => String(value).replace(/[&<>"']/g, (character) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]
));
const absolute = (relative) => new URL(relative, site).href;
const imagePath = (product) => "assets/" + product.screenshot;

const icons = {
  brand: '<path d="M3 6.5c3.4-.9 6.4-.2 9 2 2.6-2.2 5.6-2.9 9-2v12c-3.4-.9-6.4-.2-9 2-2.6-2.2-5.6-2.9-9-2z"/><path d="M12 8.5v12M7 4l5-2 5 2"/>',
  school: '<path d="M3 10 12 3l9 7v10H3zm6 10v-6h6v6M8 10h.01M16 10h.01"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-3a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3M16 5a3 3 0 0 1 0 6m2 3a3 3 0 0 1 3 3v3"/>',
  book: '<path d="M3 5.5c4-1 6.5 0 9 2 2.5-2 5-3 9-2v13c-4-1-6.5 0-9 2-2.5-2-5-3-9-2zm9 2v13"/>',
  chart: '<path d="M3 4v16h18M8 15v-4m4 4V8m4 7V6m4 9v-3"/>',
  shield: '<path d="M12 22s7-3.5 7-10V5l-7-3-7 3v7c0 6.5 7 10 7 10Z"/><path d="m9 12 2 2 4-4"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5m0 8v5h-5M3 16v5h5"/>',
};
const icon = (name) => '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';

function brand(prefix) {
  return '<a class="brand" href="' + prefix + '" aria-label="Trang chủ Edu System"><span class="brand-mark">' + icon("brand") + '</span><span>Edu<span class="brand-accent"> System</span></span></a>';
}

function header(prefix, isHome) {
  const homeAnchor = (section) => (isHome ? "" : prefix) + "#" + section;
  return `<header class="site-header"><div class="container header-inner">
    ${brand(prefix)}
    <nav class="site-nav" aria-label="Điều hướng chính">
      <a href="${homeAnchor("ung-dung")}">Ứng dụng</a>
      <a href="${homeAnchor("trai-nghiem")}">Demo tương tác</a>
      <a href="${homeAnchor("trien-khai")}">Triển khai</a>
      <a href="${homeAnchor("cau-hoi")}">Câu hỏi</a>
    </nav>
    <a class="button button-header" href="${text(requestDemo)}">Đăng ký demo</a>
  </div></header>`;
}

function footer(prefix) {
  return `<footer class="site-footer"><div class="container footer-inner">
    ${brand(prefix)}
    <nav aria-label="Liên kết cuối trang"><a href="${prefix}#ung-dung">Ứng dụng</a><a href="${prefix}#trai-nghiem">Demo tương tác</a><a href="${text(repository.href)}">GitHub</a><a href="${text(requestDemo)}">Liên hệ demo</a></nav>
  </div></footer>`;
}

function layout({ route, title, description, image = "assets/chia-se.png", body, prefix = "./", isHome = false, notFound = false }) {
  const canonical = absolute(route);
  const metadata = notFound ? "" : `
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Edu System">
  <meta property="og:locale" content="vi_VN">
  <meta property="og:title" content="${text(title)}">
  <meta property="og:description" content="${text(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${absolute(image)}">
  <meta property="og:image:alt" content="Giao diện minh họa của Edu System">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${text(title)}">
  <meta name="twitter:description" content="${text(description)}">
  <meta name="twitter:image" content="${absolute(image)}">`;
  const structured = JSON.stringify({
    "@context": "https://schema.org",
    "@type": isHome ? "WebSite" : "WebPage",
    name: isHome ? "Edu System" : title,
    description,
    url: canonical,
    inLanguage: "vi",
    ...(isHome ? {
      about: { "@type": "SoftwareApplication", name: "Edu System", applicationCategory: "EducationalApplication", operatingSystem: "Web", url: canonical },
    } : {
      isPartOf: { "@type": "WebSite", name: "Edu System", url: site.href },
    }),
  }).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f4fafb">
  <title>${text(title)}</title>
  <meta name="description" content="${text(description)}">
  <meta name="robots" content="${notFound ? "noindex" : "index, follow, max-image-preview:large"}">
  <link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${prefix}styles.css">${metadata}
  ${notFound ? "" : `<script src="${prefix}site.js" defer></script>`}
  ${notFound ? "" : `<script type="application/ld+json">${structured}</script>`}
</head>
<body>
  <a class="skip" href="#noi-dung">Bỏ qua điều hướng</a>
  ${header(prefix, isHome)}
  <main id="noi-dung">${body}</main>
  ${notFound ? "" : `<dialog id="image-viewer" class="image-viewer" aria-labelledby="image-viewer-title">
    <div class="image-viewer-bar"><strong id="image-viewer-title">Giao diện ứng dụng</strong><form method="dialog"><button type="submit" autofocus>Đóng ảnh</button></form></div>
    <img width="1440" height="900" alt="">
  </dialog>`}
  ${footer(prefix)}
</body>
</html>`;
}

function screenshot(product, prefix, eager = false, zoom = false) {
  const src = prefix + imagePath(product);
  const image = `<img src="${src}" alt="${text(product.alt)}" width="1440" height="900" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  return `<figure class="app-preview">
    <div class="preview-bar"><span class="preview-icon">${icon(product.icon)}</span><span>${text(product.name)}</span><span class="preview-demo">Dữ liệu demo</span>
      ${zoom ? `<a class="zoom" href="${src}" data-zoom data-image-title="${text(product.name)}" data-image-alt="${text(product.alt)}" aria-label="Phóng to giao diện ${text(product.name)}">${icon("expand")}</a>` : ""}
    </div>
    ${image}
  </figure>`;
}

function productPanel(product) {
  return `<section class="product-panel" id="preview-${product.id}" data-app-panel>
    <div class="product-panel-copy">
      <p class="audience">${text(product.audience)}</p>
      <h3>${text(product.name)}</h3>
      <p>${text(product.summary)}</p>
      <ul>${product.highlights.map(([name]) => `<li>${text(name)}</li>`).join("")}</ul>
      <a class="button button-secondary" href="./${product.id}/">Khám phá ${text(product.name)}</a>
    </div>
    ${screenshot(product, "./", false, true)}
  </section>`;
}

function callToAction() {
  return `<section class="container cta-section">
    <div class="cta-panel">
      <div><h2>Xem Edu System theo quy trình của trường bạn</h2>
        <p>Gửi yêu cầu qua GitHub để trao đổi về cách triển khai và các ứng dụng phù hợp với nhà trường.</p>
      </div>
      <a class="button button-primary" href="${text(requestDemo)}">Đăng ký demo</a>
    </div>
  </section>`;
}

const dashboard = products.find((product) => product.id === "dashboard");
const demo = `
<section id="trai-nghiem" class="demo-section section">
  <div class="container">
    <div class="section-head demo-heading">
      <h2>Thử một nghiệp vụ, xem dữ liệu đổi ở đâu</h2>
      <p>Thao tác trên hồ sơ mẫu để thấy các ứng dụng đọc cùng dữ liệu. Bản mô phỏng chạy ngay trên trang.</p>
    </div>
    <div class="demo-console" data-demo>
      <div class="demo-controls">
        <div class="reader"><span class="reader-avatar">GB</span>
          <div><strong>Trần Gia Bình</strong><small>MA-0042 · Hồ sơ giả lập</small></div>
        </div>
        <div class="actions" aria-label="Thao tác mô phỏng">
          <button class="demo-action" type="button" disabled data-demo-action="move">
            <span class="action-icon">${icon("people")}</span><span><strong data-move-label>Chuyển sang 10A2</strong><small>Cập nhật xếp lớp</small></span>
          </button>
          <button class="demo-action" type="button" disabled data-demo-action="checkout">
            <span class="action-icon">${icon("book")}</span><span><strong data-loan-label>Lập phiếu mượn</strong><small data-loan-hint>Mượn một bản sao từ kho</small></span>
          </button>
        </div>
        <button class="demo-reset" type="button" disabled data-demo-action="reset">Đặt lại dữ liệu demo</button>
        <noscript><p class="no-script">Bật JavaScript để thử các thao tác trên hồ sơ mẫu.</p></noscript>
      </div>
      <div class="demo-results">
        <div class="demo-toolbar"><h3>Dữ liệu trong bốn ứng dụng</h3><span>Trường THPT Minh An · Demo</span></div>
        <div class="demo-grid">
          <article><div class="demo-app">${icon("school")} EduConnect</div><strong data-demo-class>10A1</strong><span>Lớp hiện tại</span></article>
          <article><div class="demo-app">${icon("people")} Cổng Đoàn</div><strong data-demo-chapter>10A1</strong><span>Chi đoàn hiện tại</span></article>
          <article><div class="demo-app">${icon("book")} Thư viện</div><strong data-demo-reader>10A1</strong><span data-demo-loan>Chưa có phiếu đang mượn của bạn đọc</span></article>
          <article><div class="demo-app">${icon("chart")} Dashboard</div><strong data-demo-active>9 phiếu</strong><span>Đang mở trên toàn trường demo</span></article>
        </div>
        <p class="demo-status" data-demo-status role="status">Hồ sơ mẫu đang ở lớp 10A1.</p>
      </div>
    </div>
  </div>
</section>`;

const home = `
<section class="hero">
  <div class="container hero-grid">
    <div class="hero-copy">
      <h1>Quản lý trường học <em>từ một Danh bạ chung</em></h1>
      <p>Giáo vụ, Đoàn trường, Thư viện và ban giám hiệu làm việc trên bốn ứng dụng kết nối với cùng dữ liệu học sinh và lớp học.</p>
      <div class="button-row"><a class="button button-primary" href="#trai-nghiem">Thử demo tương tác</a><a class="button button-secondary" href="#ung-dung">Xem các ứng dụng</a></div>
      <div class="sso-note">${icon("shield")} Một lần đăng nhập. Quyền truy cập theo vai trò.</div>
    </div>
    <div class="hero-visual">
      ${screenshot(dashboard, "./", true, true)}
      <dl class="hero-metrics" aria-label="Dữ liệu trong Dashboard demo">
        <div><dt>Học sinh</dt><dd>180</dd></div>
        <div><dt>Lớp học</dt><dd>6</dd></div>
        <div><dt>Phiếu đang mượn</dt><dd>9</dd></div>
      </dl>
    </div>
  </div>
</section>
<section id="ung-dung" class="section container apps-section">
  <div class="section-head"><h2>Bốn ứng dụng, bốn nhóm công việc</h2><p>Chọn một ứng dụng để xem giao diện và nghiệp vụ tương ứng.</p></div>
  <div class="product-explorer" data-explorer>
    <div class="product-nav" data-explorer-tabs aria-label="Chọn ứng dụng">
      ${products.map((product) => `<button type="button" data-app-tab="${product.id}">${icon(product.icon)}<span>${text(product.name)}</span></button>`).join("\n")}
    </div>
    ${products.map(productPanel).join("\n")}
  </div>
</section>
${demo}
<section id="trien-khai" class="section container deployment">
  <div class="section-head"><h2>Triển khai theo nhu cầu của trường</h2></div>
  <div class="deployment-grid">
    ${deploymentModes.map((mode) => `<article class="deployment-card">
      <span class="product-icon">${icon(mode.icon)}</span>
      <h3>${text(mode.title)}</h3><p>${text(mode.description)}</p>
      <ul>${mode.bullets.map((bullet) => `<li>${text(bullet)}</li>`).join("")}</ul>
      <a class="text-link" href="${mode.href}">${text(mode.link)}</a>
    </article>`).join("\n")}
  </div>
</section>
<section id="cau-hoi" class="section container faq-section">
  <div class="section-head"><h2>Câu hỏi thường gặp</h2></div>
  <div class="faq-list">${faq.map(([question, answer]) => `<details><summary>${text(question)}</summary><p>${text(answer)}</p></details>`).join("\n")}</div>
</section>
${callToAction()}`;

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(new URL("public/", root), output, { recursive: true });

for (const relative of ["styles.css", "site.js", "assets/favicon.svg", "assets/chia-se.png", ...products.map(imagePath)]) {
  await readFile(new URL(relative, output));
}

await writeFile(new URL("index.html", output), layout({
  route: "", title: siteTitle, description: siteDescription, body: home, isHome: true,
}));

for (const product of products) {
  const route = product.id + "/";
  const related = products.filter((other) => other.id !== product.id);
  const body = `<section class="detail-hero"><div class="container">
    <nav class="breadcrumbs" aria-label="Đường dẫn"><a href="../">Trang chủ</a><span>/</span><a href="../#ung-dung">Ứng dụng</a><span>/</span><span>${text(product.name)}</span></nav>
    <div class="detail-grid">
      <div><p class="audience">${text(product.audience)}</p><h1>${text(product.name)}</h1><p>${text(product.detail)}</p><a class="button button-primary" href="${text(requestDemo)}">Đăng ký demo</a></div>
      ${screenshot(product, "../", true, true)}
    </div>
  </div></section>
  <section class="section container"><div class="section-head"><h2>Nghiệp vụ chính</h2></div><div class="highlights">
    ${product.highlights.map(([name, description]) => `<article><h3>${text(name)}</h3><p>${text(description)}</p></article>`).join("\n")}
  </div></section>
  <section class="section container related"><h2>Ứng dụng cùng hệ thống</h2><div class="related-grid">
    ${related.map((other) => `<a href="../${other.id}/"><span class="product-icon">${icon(other.icon)}</span><span><strong>${text(other.name)}</strong><span>${text(other.summary)}</span></span></a>`).join("\n")}
  </div></section>`;
  await mkdir(new URL(route, output), { recursive: true });
  await writeFile(new URL(route + "index.html", output), layout({
    route, title: product.title, description: product.description, image: imagePath(product), body, prefix: "../",
  }));
}

const sitemap = ["", ...products.map((product) => product.id + "/")];
await writeFile(new URL("sitemap.xml", output), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((route) => `  <url><loc>${text(absolute(route))}</loc></url>`).join("\n")}
</urlset>
`);
await writeFile(new URL("robots.txt", output), `User-agent: *\nAllow: /\nSitemap: ${absolute("sitemap.xml")}\n`);
await writeFile(new URL(".nojekyll", output), "");
await writeFile(new URL("404.html", output), layout({
  route: "404.html", title: "Không tìm thấy trang | Edu System", description: siteDescription, notFound: true, prefix: site.pathname,
  body: `<section class="container section"><h1>Không tìm thấy trang</h1><a class="button button-primary" href="${site.pathname}">Về trang chủ</a></section>`,
}));
console.log(`Built ${sitemap.length} pages in ${fileURLToPath(output)}`);
