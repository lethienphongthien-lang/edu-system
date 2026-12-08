import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { products, deploymentModes, faq, gallery, publicPortal, productWorkflows, differences, comparisons, problems, solutionSteps, audiences, team, contactEmail, moreFaq, planner } from "./content.mjs";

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
const siteTitle = "EduFactory – Không gian kiến tạo và cung cấp các nền tảng giáo dục số";
const galleryCount = Object.values(gallery).flat().length + publicPortal.length;
const siteDescription = `EduFactory là không gian kiến tạo và cung cấp các nền tảng giáo dục số. Bốn ứng dụng quản lý trường học kết nối giáo vụ, Đoàn trường, Thư viện và ban giám hiệu bằng Danh bạ học sinh dùng chung. Xem ${galleryCount} ảnh nghiệp vụ và thử demo chuyển lớp, mượn sách.`;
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

const allFaq = [...faq, ...moreFaq];
const mailto = "mailto:" + contactEmail + "?subject=" + encodeURIComponent("Yêu cầu demo EduFactory");
const navItems = [["ung-dung", "Ứng dụng"], ["hoc-sinh", "Planner"], ["khach-hang", "Khách hàng"], ["so-sanh", "So sánh"], ["faq", "Hỏi đáp"]];

function brand(prefix) {
  return `<a class="brand" href="${prefix}" aria-label="Trang chủ EduFactory">${icon("brand")}<span>Edu<span>Factory</span></span></a>`;
}

function header(prefix, isHome) {
  const link = (id, label) => `<a href="${isHome ? "" : prefix}#${id}">${label}</a>`;
  const items = navItems.map(([id, label]) => link(id, label)).join("");
  return `<header class="nav"><div class="wrap">
    ${brand(prefix)}
    <nav class="main" aria-label="Điều hướng chính">${items}<a href="${prefix}anh-demo/">Ảnh demo</a></nav>
    <button class="theme-toggle" id="themeToggle" type="button" aria-label="Chuyển chế độ sáng/tối" title="Chuyển chế độ sáng/tối"><span class="sun">☀</span><span class="moon">☾</span></button>
    <a class="btn sm" href="${isHome ? "" : prefix}#lien-he">Đăng ký demo</a>
  </div>
  <div class="navbar-mobile"><div class="wrap">${items}<a href="${prefix}anh-demo/">Ảnh demo</a></div></div></header>`;
}

function footer(prefix) {
  return `<footer><div class="wrap">
    <div><b style="color:var(--text)">EduFactory</b><br>Không gian kiến tạo và cung cấp các nền tảng giáo dục số: EduConnect, Cổng Đoàn, Thư viện và Dashboard lãnh đạo.<br>Mọi ảnh và số liệu trên trang là dữ liệu giả lập.</div>
    <nav aria-label="Liên kết cuối trang"><a href="${prefix}anh-demo/">Ảnh demo</a><a href="${prefix}student-planner/">Planner</a><a href="${prefix}cong-doan/cong-khai/">Cổng Đoàn công khai</a><a href="${prefix}so-sanh/">Điểm khác biệt</a><a href="${text(repository.href)}">GitHub</a><a href="mailto:${contactEmail}">Liên hệ</a></nav>
  </div></footer>`;
}

function layout({ route, title, description, image = "assets/chia-se.png", body, prefix = "./", isHome = false, notFound = false, crumbs = [], extraGraph = [] }) {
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
  const org = { "@type": "Organization", "@id": absolute("#org"), name: "Nhóm EduFactory", url: site.href, email: contactEmail,
    member: team.map((m) => ({ "@type": "Person", name: m.name })) };
  const graph = [];
  if (isHome) {
    graph.push({ "@type": "SoftwareApplication", name: "EduFactory", applicationCategory: "EducationalApplication",
      applicationSubCategory: "Nền tảng giáo dục số cho trường học", operatingSystem: "Web", inLanguage: "vi", url: canonical, description,
      screenshot: absolute("assets/dashboard.webp"), publisher: { "@id": org["@id"] },
      featureList: products.map((p) => p.name + ": " + p.summary),
      audience: audiences.map((a) => ({ "@type": "Audience", audienceType: a.tag })) });
    graph.push(org);
    graph.push({ "@type": "FAQPage", mainEntity: allFaq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  } else {
    graph.push({ "@type": "WebPage", name: title, description, url: canonical, inLanguage: "vi", isPartOf: { "@type": "WebSite", name: "EduFactory", url: site.href } });
    if (crumbs.length) {
      graph.push({ "@type": "BreadcrumbList", itemListElement: [["Trang chủ", ""], ...crumbs].map(([name, href], i) => ({
        "@type": "ListItem", position: i + 1, name, item: absolute(href) })) });
    }
  }
  const structured = JSON.stringify({ "@context": "https://schema.org", "@graph": [...graph, ...extraGraph] }).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${text(title)}</title>
<meta name="description" content="${text(description)}">
${isHome ? `<meta name="keywords" content="nền tảng giáo dục số, phần mềm quản lý trường học, quản lý học sinh, thời khóa biểu, sổ đầu bài, quản lý chi đoàn, phần mềm thư viện trường học, dashboard ban giám hiệu, danh bạ học sinh, EduFactory">\n` : ""}<meta name="author" content="Nhóm EduFactory">
<meta name="robots" content="${notFound ? "noindex" : "index, follow, max-image-preview:large"}">
<meta name="theme-color" content="#0b1b2b">
<link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml">
<script>(function(){var t;try{t=localStorage.getItem('theme')}catch(e){}if(!t){t=window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.setAttribute('data-theme',t)})();</script>
<link rel="stylesheet" href="${prefix}styles.css">${metadata}
${notFound ? "" : `<script src="${prefix}site.js" defer></script>
<script type="application/ld+json">${structured}</script>`}
</head>
<body>
<a class="skip" href="#top">Bỏ qua điều hướng</a>
${header(prefix, isHome)}
<main id="top">${body}</main>
${notFound ? "" : `<dialog id="image-viewer" class="viewer" aria-labelledby="image-viewer-title">
  <div class="bar"><strong id="image-viewer-title">Giao diện ứng dụng</strong><form method="dialog"><button type="submit" autofocus>Đóng ảnh</button></form></div>
  <img width="1440" height="900" alt="">
</dialog>`}
${footer(prefix)}
</body>
</html>`;
}

const img = (src, alt, eager = false) => `<img src="${src}" alt="${text(alt)}" width="1440" height="900" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
const zoomLink = (src, title, alt, inner) => `<a class="zoom" href="${src}" data-zoom data-image-title="${text(title)}" data-image-alt="${text(alt)}" aria-label="Phóng to ảnh ${text(title)}">${inner}</a>`;
const shotFigure = (product, prefix, eager = false) => `<figure class="shot in">${zoomLink(prefix + imagePath(product), product.name, product.alt, img(prefix + imagePath(product), product.alt, eager))}<figcaption style="padding:0 14px 12px">${text(product.name)} · dữ liệu demo</figcaption></figure>`;

function galleryGrid(shots, prefix) {
  return `<div class="gallery${shots.length === 4 ? " four" : ""}">${shots.map((shot) => {
    const src = prefix + "assets/" + shot.file;
    const alt = shot.title + ". " + shot.caption;
    return `<figure>${zoomLink(src, shot.title, alt, img(src, alt))}<figcaption><b>${text(shot.title)}</b>${text(shot.caption)}</figcaption></figure>`;
  }).join("\n")}</div>`;
}

const phoneGrid = (shots, prefix) => `<div class="phones">${shots.map((shot) => {
  const alt = "Planner, màn hình " + shot.title + ". " + shot.caption;
  const img = `<div class="frame"><img src="${prefix}assets/${shot.file}" alt="${text(alt)}" width="780" height="1688" loading="lazy" decoding="async"></div>`;
  return `<figure class="phone">${zoomLink(prefix + "assets/" + shot.file, shot.title, alt, img)}<figcaption><b>${text(shot.title)}</b>${text(shot.caption)}</figcaption></figure>`;
}).join("\n")}</div>`;

function pageHero(title, description, prefix, crumbs) {
  return `<div class="hero sub-hero"><div class="wrap">
    <h1>${text(title)}</h1><p class="lead">${text(description)}</p>
  </div></div>`;
}

const steps = (list) => `<ol class="steps">${list.map(([title, description]) => `<li><h3>${text(title)}</h3><p>${text(description)}</p></li>`).join("\n")}</ol>`;

function contact() {
  return `<section id="lien-he" class="contact"><div class="wrap"><div class="contact-grid">
    <div>
      <h2>Xem EduFactory theo quy trình của trường bạn</h2>
      <p class="sub" style="margin-bottom:22px">Nhóm EduFactory muốn đưa phần mềm quản lý trường học liên thông đến gần hơn với giáo vụ, Đoàn trường, thủ thư và ban giám hiệu. Bạn muốn xem demo, góp ý hay triển khai thử? Hãy liên hệ với chúng tôi.</p>
      <a class="btn" href="${text(mailto)}">Gửi email cho nhóm</a>
      <p class="small" style="margin-top:12px">${text(contactEmail)} · hoặc <a href="${text(requestDemo)}">gửi yêu cầu trên GitHub</a></p>
    </div>
    <div class="team">${team.map((member, i) => `<div class="member"><span class="ava${i % 2 ? " ava2" : ""}">${text(member.initials)}</span><div><b>${text(member.name)}</b><span>${text(member.role)}</span></div></div>`).join("")}</div>
  </div></div></section>`;
}

const dashboard = products.find((product) => product.id === "dashboard");

const appBlocks = products.map((product, i) => `<div class="split${i % 2 ? " rev" : ""}" id="app-${product.id}">
    <div class="t">
      <span class="tag">${text(product.audience)}</span>
      <h3 style="font-size:26px">${text(product.name)}</h3>
      <p>${text(product.detail)}</p>
      <ul class="ticks">${product.highlights.map(([name, description]) => `<li><b>${text(name)}.</b> ${text(description)}</li>`).join("")}</ul>
      <p><a class="btn ghost sm" href="./${product.id}/">Khám phá ${text(product.name)}</a></p>
    </div>
    ${shotFigure(product, "./", i === 0)}
  </div>`).join("\n");

const home = `
<div class="hero"><div class="wrap">
  <h1>EduFactory – <em>Không gian kiến tạo và cung cấp các nền tảng giáo dục số</em></h1>
  <p class="lead">Bộ phần mềm quản lý trường học gồm bốn ứng dụng: EduConnect cho giáo vụ, Cổng Đoàn, Thư viện và Dashboard lãnh đạo. Dùng riêng từng ứng dụng theo nhu cầu, hoặc dùng cả bốn để đọc chung hồ sơ học sinh, đăng nhập một lần và phân quyền theo vai trò.</p>
  <div class="cta"><a class="btn" href="#lien-he">Đăng ký demo</a><a class="btn ghost" href="./anh-demo/">Xem ${galleryCount} ảnh demo</a></div>
  <p class="small">Mọi ảnh và số liệu trên trang là dữ liệu giả lập của một trường THPT mẫu.</p>
  <div class="strip">
    <div><b>4 ứng dụng</b>Giáo vụ, Đoàn, Thư viện, Ban giám hiệu</div>
    <div><b>1 Danh bạ chung</b>Xếp lớp theo năm học</div>
    <div><b>1 lần đăng nhập</b>Quyền theo vai trò</div>
    <div><b>Từng ứng dụng hoặc trọn bộ</b>Chọn phạm vi phù hợp với trường</div>
  </div>
  <figure class="shot">${zoomLink("./assets/dashboard.webp", dashboard.name, dashboard.alt, img("./assets/dashboard.webp", dashboard.alt, true))}</figure>
</div></div>

<section id="van-de" class="problem"><div class="wrap">
  <h2>Vì sao trường cần một hệ thống liên thông?</h2>
  <p class="sub">Dữ liệu học sinh được dùng ở nhiều bộ phận. Khi mỗi nơi giữ một bản riêng, các sai lệch xuất hiện mỗi lần xếp lớp hay chuyển lớp.</p>
  <div class="grid">${problems.map(([title, body]) => `<div class="card"><h3>${text(title)}</h3><p>${text(body)}</p></div>`).join("")}</div>
</div></section>

<section class="alt" id="giai-phap"><div class="wrap">
  <h2>EduFactory giải quyết bằng dữ liệu dùng chung</h2>
  <p class="sub">Từ hồ sơ học sinh đến báo cáo của ban giám hiệu, mọi bộ phận làm việc trên cùng một nguồn.</p>
  ${steps(solutionSteps)}
</div></section>

<section id="ung-dung"><div class="wrap">
  <h2>Bốn ứng dụng, bốn nhóm công việc</h2>
  <p class="sub">Mỗi ứng dụng có giao diện theo công việc của người dùng. Bấm vào ảnh để phóng to.</p>
  ${appBlocks}
</div></section>

<section class="alt" id="hoc-sinh"><div class="wrap">
  <span class="tag">Ứng dụng di động</span>
  <h2>${text(planner.name)}: trợ lý học tập và sổ tay giáo viên ngay trên điện thoại</h2>
  <p class="sub">${text(planner.summary)} Lưu lại điểm, bài tập, lịch thi và ghi chú qua từng học kỳ để học sinh có một hồ sơ học tập suốt quá trình học. Dữ liệu lưu trên máy của người dùng, cài được như một ứng dụng từ trình duyệt.</p>
  <h3 class="phone-group">Chế độ học sinh</h3>
  ${phoneGrid(planner.shots.slice(0, 4), "./")}
  <h3 class="phone-group">Chế độ giáo viên</h3>
  ${phoneGrid(planner.teacherShots.slice(0, 4), "./")}
  <p style="margin-top:26px"><a class="btn" href="./student-planner/">Xem toàn bộ ${planner.shots.length + planner.teacherShots.length} màn hình</a></p>
</div></section>

<section class="alt" id="khach-hang"><div class="wrap">
  <h2>Dành cho ai?</h2>
  <p class="sub">EduFactory hướng tới năm nhóm người dùng trong nhà trường, mỗi nhóm có nhu cầu và cách dùng riêng.</p>
  ${audiences.map((a) => `<div class="card seg"><div><span class="tag">${text(a.tag)}</span><h3>${text(a.title)}</h3><p>${text(a.need)}</p></div>
    <dl><dt>EduFactory giúp</dt><dd>${text(a.help)}</dd><dt>Xem thêm</dt><dd><a href="./${a.href}">${text(a.link)}</a></dd></dl></div>`).join("\n")}
</div></section>


<section id="trien-khai"><div class="wrap">
  <h2>Triển khai theo nhu cầu của trường</h2>
  <p class="sub">EduFactory được cung cấp theo từng ứng dụng hoặc trọn bộ. Trường chọn phạm vi phù hợp và mở rộng dần.</p>
  <div class="grid">${deploymentModes.map((mode) => `<div class="card"><span style="color:var(--accent)">${icon(mode.icon)}</span><h3 style="margin-top:8px">${text(mode.title)}</h3><p>${text(mode.description)}</p>
    <ul class="ticks">${mode.bullets.map((b) => `<li>${text(b)}</li>`).join("")}</ul><p style="margin-top:14px"><a href="${mode.href}">${text(mode.link)}</a></p></div>`).join("")}</div>
</div></section>

<section class="alt" id="so-sanh"><div class="wrap">
  <h2>EduFactory đứng ở đâu?</h2>
  <p class="sub">Đối chiếu phạm vi nghiệp vụ với các hệ thống quen thuộc, dựa trên tài liệu chính thức của từng hệ thống.</p>
  <div class="compare">${comparisons.map((item) => `<div class="card"><h3>${text(item.name)}</h3><dl>
    <dt>Phạm vi theo tài liệu</dt><dd>${text(item.focus)} <a href="${text(item.source)}" rel="noopener">${text(item.sourceName)}</a></dd>
    <dt>Luồng EduFactory trình diễn</dt><dd>${text(item.fit)}</dd></dl></div>`).join("")}</div>
  <p style="margin-top:22px"><a class="btn ghost sm" href="./so-sanh/">Xem các điểm khác biệt chi tiết</a></p>
</div></section>

<section id="anh"><div class="wrap">
  <div class="group-head"><div><h2>Bên trong EduFactory</h2><p class="sub">Màn hình nghiệp vụ từ cơ sở dữ liệu giả lập của một trường THPT.</p></div><a class="btn ghost sm" href="./anh-demo/">Xem toàn bộ ${galleryCount} ảnh</a></div>
  ${galleryGrid([gallery.educonnect[2], publicPortal[0], gallery["thu-vien"][2], gallery.dashboard[1]], "./")}
</div></section>

<section class="alt" id="faq"><div class="wrap">
  <h2>Câu hỏi thường gặp</h2>
  ${allFaq.map(([q, a]) => `<details><summary>${text(q)}</summary><p>${text(a)}</p></details>`).join("\n")}
</div></section>

${contact()}`;

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(new URL("public/", root), output, { recursive: true });

for (const relative of ["styles.css", "site.js", "assets/favicon.svg", "assets/chia-se.png",
  ...planner.shots.map(({ file }) => "assets/" + file), ...planner.teacherShots.map(({ file }) => "assets/" + file), ...new Set([...products.map(imagePath), ...Object.values(gallery).flat().concat(publicPortal).map(({ file }) => "assets/" + file)])]) {
  await readFile(new URL(relative, output));
}

await writeFile(new URL("index.html", output), layout({ route: "", title: siteTitle, description: siteDescription, body: home, isHome: true }));

for (const product of products) {
  const route = product.id + "/";
  const related = products.filter((other) => other.id !== product.id);
  const workflow = productWorkflows[product.id];
  const publicSection = product.id === "cong-doan" ? `<section class="alt"><div class="wrap">
    <div class="group-head"><div><h2>Cổng Đoàn dành cho học sinh và phụ huynh</h2><p class="sub">Trang công khai có tin tức, thông báo, lịch công tác và lịch tình nguyện đã công bố.</p></div><a class="btn ghost sm" href="./cong-khai/">Xem 4 trang công khai</a></div>
    ${galleryGrid(publicPortal.slice(0, 2), "../")}
  </div></section>` : "";
  const body = `<div class="hero sub-hero"><div class="wrap">
    <span class="tag">${text(product.audience)}</span>
    <h1>${text(product.name)}</h1><p class="lead">${text(product.detail)}</p>
    <div class="cta"><a class="btn" href="../#lien-he">Đăng ký demo</a><a class="btn ghost" href="../anh-demo/">Xem ảnh demo</a></div>
    <figure class="shot">${zoomLink("../" + imagePath(product), product.name, product.alt, img("../" + imagePath(product), product.alt, true))}</figure>
  </div></div>
  <section><div class="wrap"><h2>Nghiệp vụ chính</h2><div class="grid" style="margin-top:20px">
    ${product.highlights.map(([name, description]) => `<div class="card"><h3>${text(name)}</h3><p>${text(description)}</p></div>`).join("\n")}
  </div></div></section>
  <section class="alt"><div class="wrap"><h2>${text(workflow.title)}</h2><p class="sub"></p>${steps(workflow.steps)}</div></section>
  <section><div class="wrap"><h2>Ảnh chụp nghiệp vụ</h2><p class="sub"></p>${galleryGrid(gallery[product.id].slice(1), "../")}</div></section>
  ${publicSection}
  <section class="${publicSection ? "" : "alt"}"><div class="wrap"><h2>Ứng dụng cùng hệ thống</h2><p class="sub"></p><div class="grid">
    ${related.map((other) => `<a class="card" style="text-decoration:none;color:inherit" href="../${other.id}/"><span style="color:var(--accent)">${icon(other.icon)}</span><h3 style="margin-top:6px">${text(other.name)}</h3><p>${text(other.summary)}</p></a>`).join("\n")}
  </div></div></section>
  ${contact()}`;
  await mkdir(new URL(route, output), { recursive: true });
  await writeFile(new URL(route + "index.html", output), layout({
    route, title: product.title, description: product.description, image: imagePath(product), body, prefix: "../",
    crumbs: [["Ứng dụng", "#ung-dung"], [product.name, route]],
  }));
}

const galleryIntro = "Giao diện thực tế của EduConnect, Cổng Đoàn, Thư viện và Dashboard lãnh đạo, chụp với dữ liệu của trường THPT Minh An giả lập. Chọn một ảnh để xem chi tiết.";
const comparisonIntro = "Xem cách EduFactory dùng chung xếp lớp, quyền truy cập và dữ liệu báo cáo giữa các bộ phận. Đối chiếu với phạm vi nghiệp vụ của vnEdu, Moodle và Koha.";
const publicIntro = "Học sinh và phụ huynh có thể đọc bài viết, thông báo và xem lịch đã công bố ngay trên Cổng Đoàn. Các ảnh dưới đây được chụp ở chế độ khách với dữ liệu giả lập.";


const plannerBody = `${pageHero(planner.name, planner.summary, "../", [[planner.name, ""]])}
  <section><div class="wrap"><div class="cta" style="margin-top:-8px"><a class="btn" href="../#lien-he">Đăng ký demo</a><a class="btn ghost" href="../#hoc-sinh">Về trang chủ</a></div>
    <h2 style="margin-top:34px">Tính năng cho học sinh</h2><p class="sub">Thiết kế theo cách học ở trường THPT: điểm hệ số 1, 2, 3, học kỳ, thi giữa kỳ và cuối kỳ.</p>
    <div class="grid three">${planner.features.map(([name, description], i) => `<div class="card${i === 0 ? " wide" : ""}"><h3>${text(name)}</h3><p>${text(description)}</p></div>`).join("\n")}</div>
  </div></section>
  <section class="alt"><div class="wrap"><h2>Chế độ giáo viên</h2><p class="sub">Chọn Giáo viên ở lần mở đầu tiên hoặc đổi trong Cài đặt. Dữ liệu của hai chế độ được lưu riêng, đổi chế độ không làm mất dữ liệu.</p>
    <div class="grid three">${planner.teacherFeatures.map(([name, description], i) => `<div class="card${i === 0 ? " wide" : ""}"><h3>${text(name)}</h3><p>${text(description)}</p></div>`).join("\n")}</div>
    <h3 class="phone-group">Màn hình chế độ giáo viên</h3><p class="sub">Dữ liệu giả lập của giáo viên Toán dạy ba lớp 10A1, 11A2, 11A5. Bấm vào ảnh để xem lớn.</p>${phoneGrid(planner.teacherShots, "../")}
  </div></section>
  <section><div class="wrap"><h2>Màn hình thực tế</h2><p class="sub">Ảnh chụp ở chế độ học sinh, khung điện thoại, dữ liệu giả lập của một học sinh lớp 10A1. Bấm vào ảnh để xem lớn.</p>${phoneGrid(planner.shots, "../")}</div></section>
  <section><div class="wrap"><h2>Dùng như app trên điện thoại</h2><p class="sub"></p>${steps([
    ["Mở bằng trình duyệt", "Truy cập địa chỉ ứng dụng bằng Chrome hoặc Safari trên điện thoại."],
    ["Thêm vào màn hình chính", "Chọn Cài đặt ứng dụng hoặc Thêm vào Màn hình chính để có biểu tượng như app."],
    ["Dùng cả khi mất mạng", "Sau lần mở đầu tiên, ứng dụng mở được khi không có internet. Dữ liệu ở lại trên thiết bị và có thể sao lưu ra tệp để chuyển sang máy khác."],
  ])}</div></section>
  ${contact()}`;

const showcasePages = [
  {
    route: "student-planner/",
    title: planner.title,
    description: planner.description,
    image: "assets/" + planner.shots[0].file,
    crumbs: [["Planner", "student-planner/"]],
    body: plannerBody,
    extraGraph: [{ "@type": "SoftwareApplication", name: planner.name, applicationCategory: "EducationApplication", operatingSystem: "Android, iOS, Web", inLanguage: "vi",
      description: planner.description, url: absolute("student-planner/"), screenshot: [...planner.shots, ...planner.teacherShots].map(({ file }) => absolute("assets/" + file)),
      audience: { "@type": "Audience", audienceType: "Học sinh THPT" }, offers: { "@type": "Offer", price: "0", priceCurrency: "VND" } }],
  },
  {
    route: "anh-demo/",
    title: `${galleryCount} ảnh demo phần mềm quản lý trường học | EduFactory`,
    description: galleryIntro,
    image: "assets/dashboard-chuyen-can.webp",
    crumbs: [["Ảnh demo", "anh-demo/"]],
    body: `${pageHero("Ảnh demo EduFactory", galleryIntro, "../", [["Ảnh demo", ""]])}
      <section><div class="wrap">
        <nav class="jump" aria-label="Chọn nhóm ảnh">${products.map((p) => `<a href="#anh-${p.id}">${text(p.name)}</a>`).join("")}<a href="#anh-cong-doan-cong-khai">Cổng Đoàn công khai</a></nav>
        ${products.map((p) => `<div id="anh-${p.id}" class="group"><div class="group-head"><div><h2>${text(p.name)}</h2><p class="sub">${text(p.summary)}</p></div><a href="../${p.id}/">Xem nghiệp vụ ${text(p.name)}</a></div>${galleryGrid(gallery[p.id], "../")}</div>`).join("\n")}
        <div id="anh-cong-doan-cong-khai" class="group"><div class="group-head"><div><h2>Cổng Đoàn công khai</h2><p class="sub">Những màn hình học sinh và phụ huynh xem được khi chưa đăng nhập.</p></div><a href="../cong-doan/cong-khai/">Xem trang giới thiệu cổng công khai</a></div>${galleryGrid(publicPortal, "../")}</div>
      </div></section>
      ${contact()}`,
  },
  {
    route: "so-sanh/",
    title: "EduFactory khác gì? So sánh với vnEdu, Moodle và Koha",
    description: comparisonIntro,
    image: "assets/dashboard-chuyen-can.webp",
    crumbs: [["Điểm khác biệt", "so-sanh/"]],
    body: `${pageHero("Điểm khác biệt của EduFactory", comparisonIntro, "../", [["Điểm khác biệt", ""]])}
      <section><div class="wrap"><h2>Các bộ phận phối hợp như thế nào?</h2><p class="sub"></p>
        <div class="grid">${differences.map((item) => `<div class="card"><span style="color:var(--accent)">${icon(item.icon)}</span><h3 style="margin-top:6px">${text(item.title)}</h3><p>${text(item.description)}</p><p style="margin-top:10px"><a href="../${item.href.replace(/^\.\//, "")}">${text(item.proof)}</a></p></div>`).join("\n")}</div>
      </div></section>
      <section class="alt"><div class="wrap"><h2>Khi một học sinh chuyển từ 10A1 sang 10A2</h2><p class="sub"></p>
        ${steps([
          ["Giáo vụ cập nhật lớp", "EduConnect ghi lớp 10A2 vào hồ sơ xếp lớp của năm học hiện tại."],
          ["Cổng Đoàn đọc lớp mới", "Học sinh xuất hiện ở chi đoàn 10A2. Tình trạng đoàn viên và lịch sử hoạt động vẫn gắn với hồ sơ."],
          ["Thư viện tiếp tục mượn trả", "Thủ thư tra bằng mã bạn đọc cũ. Khi lập phiếu mượn, Dashboard tính phiếu mới vào số phiếu đang mở."],
        ])}
      </div></section>
      <section><div class="wrap"><h2>Đối chiếu với các hệ thống quen thuộc</h2><p class="sub">Các tài liệu chính thức bên dưới mô tả nhóm nghiệp vụ của từng hệ thống. Phần EduFactory nêu luồng có thể xem trong bản demo.</p>
        <div class="compare">${comparisons.map((item) => `<div class="card"><h3>${text(item.name)}</h3><dl><dt>Phạm vi theo tài liệu chính thức</dt><dd>${text(item.focus)} <a href="${text(item.source)}" rel="noopener">${text(item.sourceName)}</a></dd><dt>Luồng EduFactory trình diễn</dt><dd>${text(item.fit)}</dd></dl></div>`).join("\n")}</div>
      </div></section>
      ${contact()}`,
  },
  {
    route: "cong-doan/cong-khai/",
    prefix: "../../",
    title: "Cổng Đoàn công khai | Tin tức, lịch công tác và tình nguyện | EduFactory",
    description: publicIntro,
    image: "assets/cong-doan-public-trang-chu.webp",
    crumbs: [["Cổng Đoàn", "cong-doan/"], ["Cổng Đoàn công khai", "cong-doan/cong-khai/"]],
    body: `${pageHero("Cổng Đoàn công khai", publicIntro, "../../", [["Cổng Đoàn", "cong-doan/"], ["Cổng Đoàn công khai", ""]])}
      <section><div class="wrap"><h2>Bốn trang dành cho khách truy cập</h2><p class="sub"></p>${galleryGrid(publicPortal, "../../")}</div></section>
      <section class="alt"><div class="wrap"><h2>Từ nội dung nội bộ đến thông tin đã công bố</h2><p class="sub"></p>
        ${steps([
          ["Đoàn trường soạn nội dung", "Người phụ trách chuẩn bị bài viết, thông báo hoặc lịch công tác trong khu vực quản trị."],
          ["Công bố nội dung cho khách", "Trang công khai hiển thị các bài viết và lịch đã công bố. Lịch tình nguyện hiển thị các hoạt động đã được duyệt."],
          ["Học sinh xem lịch trước khi tham gia", "Các bạn xem lịch, địa điểm và đơn vị phụ trách. Tài khoản được cấp quyền dùng khu vực nội bộ để đăng ký, duyệt hoặc quản lý."],
        ])}
        <p style="margin-top:22px"><a href="../">Xem phần quản lý chi đoàn</a></p>
      </div></section>
      ${contact()}`,
  },
];

for (const page of showcasePages) {
  await mkdir(new URL(page.route, output), { recursive: true });
  await writeFile(new URL(page.route + "index.html", output), layout({ prefix: "../", ...page }));
}

const sitemap = ["", ...products.map((product) => product.id + "/"), ...showcasePages.map(({ route }) => route)];
const today = new Date().toISOString().slice(0, 10);
await writeFile(new URL("sitemap.xml", output), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((route) => `  <url><loc>${text(absolute(route))}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`);
await writeFile(new URL("robots.txt", output), `User-agent: *\nAllow: /\n\nSitemap: ${absolute("sitemap.xml")}\n`);
await writeFile(new URL(".nojekyll", output), "");
await writeFile(new URL("404.html", output), layout({
  route: "404.html", title: "Không tìm thấy trang | EduFactory", description: siteDescription, notFound: true, prefix: site.pathname,
  body: `<section><div class="wrap"><h1>Không tìm thấy trang</h1><p><a class="btn" href="${site.pathname}">Về trang chủ</a></p></div></section>`,
}));
console.log(`Built ${sitemap.length} pages in ${fileURLToPath(output)}`);
