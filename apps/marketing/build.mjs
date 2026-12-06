import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { products, deploymentModes, faq, gallery, publicPortal, productWorkflows, differences, comparisons } from "./content.mjs";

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
inquiry.searchParams.set("title", "Yêu cầu demo EduFactory");
inquiry.searchParams.set("body", "Ứng dụng quan tâm:\n\nQuy trình nhà trường muốn xem trong buổi demo:\n");
const requestDemo = inquiry.href;
const siteTitle = "EduFactory | Phần mềm quản lý trường học";
const galleryCount = Object.values(gallery).flat().length + publicPortal.length;
const siteDescription = `EduFactory kết nối giáo vụ, Đoàn trường, Thư viện và ban giám hiệu bằng Danh bạ học sinh dùng chung. Xem ${galleryCount} ảnh nghiệp vụ và thử demo chuyển lớp, mượn sách.`;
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
  return '<a class="brand" href="' + prefix + '" aria-label="Trang chủ EduFactory"><span class="brand-mark">' + icon("brand") + '</span><span>Edu<span class="brand-accent">Factory</span></span></a>';
}

function header(prefix, isHome) {
  const homeAnchor = (section) => (isHome ? "" : prefix) + "#" + section;
  return `<header class="site-header"><div class="container header-inner">
    ${brand(prefix)}
    <nav class="site-nav" aria-label="Điều hướng chính">
      <a href="${homeAnchor("ung-dung")}">Ứng dụng</a>
      <a href="${prefix}anh-demo/">Ảnh demo</a>
      <a href="${prefix}so-sanh/">Điểm khác biệt</a>
      <a href="${homeAnchor("trai-nghiem")}">Demo tương tác</a>
      <a href="${homeAnchor("trien-khai")}">Triển khai</a>
    </nav>
    <a class="button button-header" href="${text(requestDemo)}">Đăng ký demo</a>
  </div></header>`;
}

function footer(prefix) {
  return `<footer class="site-footer"><div class="container footer-inner">
    ${brand(prefix)}
    <nav aria-label="Liên kết cuối trang"><a href="${prefix}anh-demo/">Ảnh demo</a><a href="${prefix}cong-doan/cong-khai/">Cổng Đoàn công khai</a><a href="${prefix}so-sanh/">Điểm khác biệt</a><a href="${text(repository.href)}">GitHub</a></nav>
  </div></footer>`;
}

function layout({ route, title, description, image = "assets/chia-se.png", body, prefix = "./", isHome = false, notFound = false }) {
  const canonical = absolute(route);
  const metadata = notFound ? "" : `
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="EduFactory">
  <meta property="og:locale" content="vi_VN">
  <meta property="og:title" content="${text(title)}">
  <meta property="og:description" content="${text(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${absolute(image)}">
  <meta property="og:image:alt" content="Ảnh chụp giao diện EduFactory với dữ liệu giả lập">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${text(title)}">
  <meta name="twitter:description" content="${text(description)}">
  <meta name="twitter:image" content="${absolute(image)}">`;
  const structured = JSON.stringify({
    "@context": "https://schema.org",
    "@type": isHome ? "WebSite" : "WebPage",
    name: isHome ? "EduFactory" : title,
    description,
    url: canonical,
    inLanguage: "vi",
    ...(isHome ? {
      about: { "@type": "SoftwareApplication", name: "EduFactory", applicationCategory: "EducationalApplication", operatingSystem: "Web", url: canonical },
    } : {
      isPartOf: { "@type": "WebSite", name: "EduFactory", url: site.href },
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
${notFound ? "" : `  <script src="${prefix}site.js" defer></script>`}
${notFound ? "" : `  <script type="application/ld+json">${structured}</script>`}
</head>
<body>
  <a class="skip" href="#noi-dung">Bỏ qua điều hướng</a>
  ${header(prefix, isHome)}
  <main id="noi-dung">${body}</main>
${notFound ? "" : `  <dialog id="image-viewer" class="image-viewer" aria-labelledby="image-viewer-title">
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

function galleryCard(shot, prefix) {
  const src = prefix + "assets/" + shot.file;
  const alt = shot.title + ". " + shot.caption;
  return `<figure class="gallery-card">
    <a class="gallery-image" href="${src}" data-zoom data-image-title="${text(shot.title)}" data-image-alt="${text(alt)}" aria-label="Phóng to ảnh ${text(shot.title)}">
      <img src="${src}" alt="${text(alt)}" width="1440" height="900" loading="lazy" decoding="async">
      <span class="gallery-expand" aria-hidden="true">${icon("expand")}</span>
    </a>
    <figcaption><h3>${text(shot.title)}</h3><p>${text(shot.caption)}</p></figcaption>
  </figure>`;
}

function galleryGrid(shots, prefix) {
  return `<div class="gallery-grid">${shots.map((shot) => galleryCard(shot, prefix)).join("\n")}</div>`;
}

function pageIntro(title, description, prefix, parent = "") {
  return `<section class="detail-hero"><div class="container story-intro">
    <nav class="breadcrumbs" aria-label="Đường dẫn"><a href="${prefix}">Trang chủ</a><span aria-hidden="true">/</span>${parent}<span aria-current="page">${text(title)}</span></nav>
    <h1>${text(title)}</h1><p>${text(description)}</p>
  </div></section>`;
}

function workflowSteps(steps) {
  return `<ol class="workflow-steps">${steps.map(([title, description]) => `<li><h3>${text(title)}</h3><p>${text(description)}</p></li>`).join("\n")}</ol>`;
}

function callToAction() {
  return `<section class="container cta-section">
    <div class="cta-panel">
      <div><h2>Xem EduFactory theo quy trình của trường bạn</h2>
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
      <div class="button-row"><a class="button button-primary" href="#trai-nghiem">Thử demo tương tác</a><a class="button button-secondary" href="./anh-demo/">Xem ${galleryCount} ảnh demo</a></div>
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
<section class="section container gallery-teaser">
  <div class="section-heading-row"><div class="section-head"><h2>Bên trong EduFactory</h2><p>Xem các màn hình nghiệp vụ từ cơ sở dữ liệu giả lập của một trường THPT.</p></div><a class="button button-secondary" href="./anh-demo/">Xem toàn bộ ${galleryCount} ảnh</a></div>
  ${galleryGrid([gallery.educonnect[2], publicPortal[0], gallery["thu-vien"][2], gallery.dashboard[1]], "./")}
  <p class="gallery-group-link"><a class="text-link" href="./cong-doan/cong-khai/">Xem Cổng Đoàn công khai</a></p>
</section>
<section class="home-difference"><div class="container home-difference-inner">
  <div><h2>Một lần chuyển lớp, bốn ứng dụng đọc chung hồ sơ</h2><p>Giáo vụ cập nhật xếp lớp. Chi đoàn hiện tại đổi theo lớp mới. Mã bạn đọc, phiếu mượn và lịch sử hoạt động vẫn đi theo học sinh.</p></div>
  <a class="button button-secondary" href="./so-sanh/">Xem điểm khác biệt</a>
</div></section>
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

for (const relative of ["styles.css", "site.js", "assets/favicon.svg", "assets/chia-se.png",
  ...new Set([...products.map(imagePath), ...Object.values(gallery).flat().concat(publicPortal).map(({ file }) => "assets/" + file)])]) {
  await readFile(new URL(relative, output));
}

await writeFile(new URL("index.html", output), layout({
  route: "", title: siteTitle, description: siteDescription, body: home, isHome: true,
}));

for (const product of products) {
  const route = product.id + "/";
  const related = products.filter((other) => other.id !== product.id);
  const workflow = productWorkflows[product.id];
  const publicSection = product.id === "cong-doan" ? `<section class="section container product-showcase">
    <div class="section-heading-row"><div class="section-head"><h2>Cổng Đoàn dành cho học sinh và phụ huynh</h2><p>Trang công khai có tin tức, thông báo, lịch công tác và lịch tình nguyện đã công bố.</p></div><a class="button button-secondary" href="./cong-khai/">Xem 4 trang công khai</a></div>
    ${galleryGrid(publicPortal.slice(0, 2), "../")}
  </section>` : "";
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
  <section class="section container product-showcase">
    <div class="section-head"><h2>${text(workflow.title)}</h2></div>
    ${workflowSteps(workflow.steps)}
  </section>
  <section class="section container product-showcase">
    <div class="section-head"><h2>Ảnh chụp nghiệp vụ</h2></div>
    ${galleryGrid(gallery[product.id].slice(1), "../")}
  </section>
${publicSection}
  <section class="section container related"><h2>Ứng dụng cùng hệ thống</h2><div class="related-grid">
    ${related.map((other) => `<a href="../${other.id}/"><span class="product-icon">${icon(other.icon)}</span><span><strong>${text(other.name)}</strong><span>${text(other.summary)}</span></span></a>`).join("\n")}
  </div></section>`;
  await mkdir(new URL(route, output), { recursive: true });
  await writeFile(new URL(route + "index.html", output), layout({
    route, title: product.title, description: product.description, image: imagePath(product), body, prefix: "../",
  }));
}

const galleryIntro = "Giao diện thực tế của EduConnect, Cổng Đoàn, Thư viện và Dashboard lãnh đạo, chụp với dữ liệu của trường THPT Minh An giả lập. Chọn một ảnh để xem chi tiết.";
const comparisonIntro = "Xem cách EduFactory dùng chung xếp lớp, quyền truy cập và dữ liệu báo cáo giữa các bộ phận. Đối chiếu với phạm vi nghiệp vụ của vnEdu, Moodle và Koha.";
const publicIntro = "Học sinh và phụ huynh có thể đọc bài viết, thông báo và xem lịch đã công bố ngay trên Cổng Đoàn. Các ảnh dưới đây được chụp ở chế độ khách với dữ liệu giả lập.";

const showcasePages = [
  {
    route: "anh-demo/",
    title: `${galleryCount} ảnh demo phần mềm quản lý trường học | EduFactory`,
    description: galleryIntro,
    image: "assets/dashboard-chuyen-can.webp",
    body: `${pageIntro("Ảnh demo EduFactory", galleryIntro, "../")}
      <div class="container gallery-body">
        <nav class="jump-links" aria-label="Chọn nhóm ảnh">${products.map((product) => `<a href="#anh-${product.id}">${icon(product.icon)}${text(product.name)}</a>`).join("")}<a href="#anh-cong-doan-cong-khai">${icon("people")}Cổng Đoàn công khai</a></nav>
        ${products.map((product) => `<section id="anh-${product.id}" class="gallery-group">
          <div class="section-heading-row"><div class="section-head"><h2>${text(product.name)}</h2><p>${text(product.summary)}</p></div><a class="text-link" href="../${product.id}/">Xem nghiệp vụ ${text(product.name)}</a></div>
          ${galleryGrid(gallery[product.id], "../")}
        </section>`).join("\n")}
        <section id="anh-cong-doan-cong-khai" class="gallery-group">
          <div class="section-heading-row"><div class="section-head"><h2>Cổng Đoàn công khai</h2><p>Những màn hình học sinh và phụ huynh xem được khi chưa đăng nhập.</p></div><a class="text-link" href="../cong-doan/cong-khai/">Xem trang giới thiệu cổng công khai</a></div>
          ${galleryGrid(publicPortal, "../")}
        </section>
      </div>`,
  },
  {
    route: "so-sanh/",
    title: "EduFactory khác gì? So sánh với vnEdu, Moodle và Koha",
    description: comparisonIntro,
    image: "assets/dashboard-chuyen-can.webp",
    body: `${pageIntro("Điểm khác biệt của EduFactory", comparisonIntro, "../")}
      <section class="section container">
        <div class="section-head"><h2>Các bộ phận phối hợp như thế nào?</h2></div>
        <div class="difference-grid">${differences.map((item) => `<article class="difference-card">
          <span class="product-icon">${icon(item.icon)}</span><div><h3>${text(item.title)}</h3><p>${text(item.description)}</p><a class="text-link" href="../${item.href.replace(/^\.\//, "")}">${text(item.proof)}</a></div>
        </article>`).join("\n")}</div>
      </section>
      <section class="section compare-story"><div class="container">
        <div class="section-head"><h2>Khi một học sinh chuyển từ 10A1 sang 10A2</h2></div>
        ${workflowSteps([
          ["Giáo vụ cập nhật lớp", "EduConnect ghi lớp 10A2 vào hồ sơ xếp lớp của năm học hiện tại."],
          ["Cổng Đoàn đọc lớp mới", "Học sinh xuất hiện ở chi đoàn 10A2. Tình trạng đoàn viên và lịch sử hoạt động vẫn gắn với hồ sơ."],
          ["Thư viện tiếp tục mượn trả", "Thủ thư tra bằng mã bạn đọc cũ. Khi lập phiếu mượn, Dashboard tính phiếu mới vào số phiếu đang mở."],
        ])}
        <a class="button button-primary" href="../#trai-nghiem">Tự thử chuyển lớp và lập phiếu mượn</a>
      </div></section>
      <section class="section container comparison-section">
        <div class="section-head"><h2>Đối chiếu với các hệ thống quen thuộc</h2><p>Các tài liệu chính thức bên dưới mô tả nhóm nghiệp vụ của từng hệ thống. Phần EduFactory nêu luồng có thể xem trong bản demo.</p></div>
        <div class="comparison-grid">${comparisons.map((item) => `<article class="comparison-card">
          <h3>${text(item.name)}</h3><dl><dt>Phạm vi theo tài liệu chính thức</dt><dd>${text(item.focus)} <a class="text-link" href="${text(item.source)}">${text(item.sourceName)}</a></dd>
          <dt>Luồng EduFactory trình diễn</dt><dd>${text(item.fit)}</dd></dl>
        </article>`).join("\n")}</div>
      </section>
      ${callToAction()}`,
  },
  {
    route: "cong-doan/cong-khai/",
    prefix: "../../",
    title: "Cổng Đoàn công khai | Tin tức, lịch công tác và tình nguyện | EduFactory",
    description: publicIntro,
    image: "assets/cong-doan-public-trang-chu.webp",
    body: `${pageIntro("Cổng Đoàn công khai", publicIntro, "../../", '<a href="../">Cổng Đoàn</a><span aria-hidden="true">/</span>')}
      <section class="section container"><div class="section-head"><h2>Bốn trang dành cho khách truy cập</h2></div>
        ${galleryGrid(publicPortal, "../../")}
      </section>
      <section class="section container product-showcase"><div class="section-head"><h2>Từ nội dung nội bộ đến thông tin đã công bố</h2></div>
        ${workflowSteps([
          ["Đoàn trường soạn nội dung", "Người phụ trách chuẩn bị bài viết, thông báo hoặc lịch công tác trong khu vực quản trị."],
          ["Công bố nội dung cho khách", "Trang công khai hiển thị các bài viết và lịch đã công bố. Lịch tình nguyện hiển thị các hoạt động đã được duyệt."],
          ["Học sinh xem lịch trước khi tham gia", "Các bạn xem lịch, địa điểm và đơn vị phụ trách. Tài khoản được cấp quyền dùng khu vực nội bộ để đăng ký, duyệt hoặc quản lý."],
        ])}
        <p class="gallery-group-link"><a class="text-link" href="../">Xem phần quản lý chi đoàn</a></p>
      </section>`,
  },
];

for (const page of showcasePages) {
  await mkdir(new URL(page.route, output), { recursive: true });
  await writeFile(new URL(page.route + "index.html", output), layout({ prefix: "../", ...page }));
}

const sitemap = ["", ...products.map((product) => product.id + "/"), ...showcasePages.map(({ route }) => route)];
await writeFile(new URL("sitemap.xml", output), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((route) => `  <url><loc>${text(absolute(route))}</loc></url>`).join("\n")}
</urlset>
`);
await writeFile(new URL("robots.txt", output), `User-agent: *\nAllow: /\nSitemap: ${absolute("sitemap.xml")}\n`);
await writeFile(new URL(".nojekyll", output), "");
await writeFile(new URL("404.html", output), layout({
  route: "404.html", title: "Không tìm thấy trang | EduFactory", description: siteDescription, notFound: true, prefix: site.pathname,
  body: `<section class="container section"><h1>Không tìm thấy trang</h1><a class="button button-primary" href="${site.pathname}">Về trang chủ</a></section>`,
}));
console.log(`Built ${sitemap.length} pages in ${fileURLToPath(output)}`);
