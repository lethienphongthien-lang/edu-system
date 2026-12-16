import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { products, deploymentModes, applicationPrices, pricingPlans, faq, gallery, publicPortal, productWorkflows, differences, comparisons, problems, solutionSteps, audiences, team, contactEmail, moreFaq, planner, eduLearn } from "./content.mjs";

const root = new URL("./", import.meta.url);
const output = new URL("./dist/", root);
const site = new URL(process.env.SITE_URL ?? "https://edufactory.sonhahub.cloud/");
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
const galleryProducts = [...products, { id: "edulearn", name: eduLearn.name, summary: eduLearn.subtitle }];
const galleryCount = Object.values(gallery).flat().length + publicPortal.length;
const siteDescription = "Khám phá hệ sinh thái EduFactory cho nhà trường, từ quản lý học sinh, Đoàn trường và thư viện đến lập kế hoạch với Planner, học và thi thử với EduLearn.";
const text = (value) => String(value).replace(/[&<>"']/g, (character) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]
));
const absolute = (relative) => new URL(relative, site).href;
const imagePath = (product) => "assets/" + product.screenshot;

const icons = {
  brand: '<path fill="var(--mark-cap)" stroke="none" d="M1 6.4 12 1.5l11 4.9-11 5L1 6.4Z"/><path fill="var(--mark-school)" stroke="none" d="M5.2 9.6 12 12.7l6.8-3.1v4.5L12 17.3l-6.8-3.2Z"/><path stroke="var(--mark-cap)" d="M21.4 7.2v5.3"/><path stroke="var(--mark-book)" d="M2.2 14.3v5.1c3.2-.4 6.4.5 9.8 2.6 3.4-2.1 6.6-3 9.8-2.6v-5.1M5.1 17.7c2.5.1 4.7.9 6.9 2.2 2.2-1.3 4.4-2.1 6.9-2.2"/>',
  school: '<path d="M3 10 12 3l9 7v10H3zm6 10v-6h6v6M8 10h.01M16 10h.01"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-3a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3M16 5a3 3 0 0 1 0 6m2 3a3 3 0 0 1 3 3v3"/>',
  book: '<path d="M3 5.5c4-1 6.5 0 9 2 2.5-2 5-3 9-2v13c-4-1-6.5 0-9 2-2.5-2-5-3-9-2zm9 2v13"/>',
  chart: '<path d="M3 4v16h18M8 15v-4m4 4V8m4 7V6m4 9v-3"/>',
  shield: '<path d="M12 22s7-3.5 7-10V5l-7-3-7 3v7c0 6.5 7 10 7 10Z"/><path d="m9 12 2 2 4-4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  box: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12m-9-5 9 5 9-5"/>',
  network: '<circle cx="12" cy="5" r="2.8"/><circle cx="5" cy="18" r="2.8"/><circle cx="19" cy="18" r="2.8"/><path d="M10.5 7.5 6.4 15.4m7.1-7.9 4.1 7.9M8 18h8"/>',
  check: '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path stroke="var(--check-mark,white)" d="m7.8 12.2 2.7 2.7 5.5-5.6"/>',
  play: '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path fill="var(--on-play,white)" stroke="none" d="m10 7 7 5-7 5Z"/>',
  rocket: '<path d="M8.5 15.5 5 12l4-1.5C12 5 16 3 21 3c0 5-2 9-7.5 12L12 19l-3.5-3.5ZM5 16c-2 .5-3 2.5-3 6 3.5 0 5.5-1 6-3"/><circle cx="16" cy="8" r="1.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18m-13 4h.01m4 0h.01m4 0h.01M8 17h.01m4 0h.01"/>',
  tag: '<path d="M20.5 3H13L3 13a2 2 0 0 0 0 3l5 5a2 2 0 0 0 3 0L21 11V3.5a.5.5 0 0 0-.5-.5Z"/><circle cx="16.5" cy="7.5" r="1.2"/>',
  refresh: '<path d="M20 5v5h-5M4 19v-5h5M5 10a8 8 0 0 1 13-4l2 4M4 14l2 4a8 8 0 0 0 13-4"/>',
  settings: '<path d="m10 3-.7 2.5a8 8 0 0 0-1.7 1l-2.5-.7-2 3.4 1.8 1.8a8 8 0 0 0 0 2l-1.8 1.8 2 3.4 2.5-.7a8 8 0 0 0 1.7 1L10 21h4l.7-2.5a8 8 0 0 0 1.7-1l2.5.7 2-3.4-1.8-1.8a8 8 0 0 0 0-2l1.8-1.8-2-3.4-2.5.7a8 8 0 0 0-1.7-1L14 3Z"/><circle cx="12" cy="12" r="3"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  flag: '<path d="M5 22V3m0 2c5-4 8 4 14 0v10c-6 4-9-4-14 0"/>',
  cap: '<path d="m2 10 10-5 10 5-10 5-10-5Zm4 2v5c3 2 9 2 12 0v-5m4-2v6"/>',
  lab: '<path d="M9 3h6m-5 0v6l-5.8 9.6A1.6 1.6 0 0 0 5.6 21h12.8a1.6 1.6 0 0 0 1.4-2.4L14 9V3M7 15h10m-6 3h.01m4-1h.01"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-4 4 4 4-6 5 6"/>',
  screen: '<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 21h8m-4-5v5"/>',
  conversation: '<path d="M21 11.5a9 9 0 0 1-9 8.5 10 10 0 0 1-4-.8L3 21l1.5-4.8A8 8 0 0 1 3 11.5a9 9 0 0 1 18 0ZM8 11.5h.01m4 0h.01m4 0h.01"/>',
  headset: '<path d="M3 14v-2a9 9 0 0 1 18 0v4a5 5 0 0 1-5 5h-2M3 13h3v5H5a2 2 0 0 1-2-2v-3Zm18 0h-3v5h1a2 2 0 0 0 2-2v-3Z"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5m0 8v5h-5M3 16v5h5"/>',
};
const icon = (name) => '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';

const allFaq = [...faq, ...moreFaq];
const mailto = "mailto:" + contactEmail + "?subject=" + encodeURIComponent("Yêu cầu demo EduFactory");
const navItems = [
  ["gioi-thieu/", "Giới thiệu"],
  ["he-sinh-thai/", "Hệ sinh thái"],
  ["anh-demo/", "Trải nghiệm demo"],
  ["goi-giai-phap/", "Gói giải pháp"],
  ["cong-doan/cong-khai/", "Cộng đồng"],
  ["#lien-he", "Liên hệ"],
];
const ecosystem = [
  [products[0].name, "Quản lý nhà trường", "school", "blue", "educonnect/"],
  [products[3].name, "Điều hành ban giám hiệu", "people", "purple", "dashboard/"],
  [products[1].name, "Hoạt động Đoàn trường", "flag", "rose", "cong-doan/"],
  [products[2].name, "Mượn trả và quản lý sách", "book", "green", "thu-vien/"],
  [planner.name, "Trợ lý học tập và giảng dạy", "cap", "cyan", "student-planner/"],
  ["Phòng thí nghiệm ảo", "Mô phỏng Vật lý, Hóa học và Sinh học", "lab", "indigo", "virtual-lab/"],
  [eduLearn.name, eduLearn.subtitle, "teacher", "amber", eduLearn.route],
];
const illustratedIcons = {
  school: '<path class="mark-base" d="M5 42V15a2 2 0 0 1 1.3-1.9L26 5v37H5Zm23 0V18l13 4v20H28Z"/><path class="mark-shade" d="M28 42V18l13 4v20H28Z"/><path class="mark-detail" d="M11 17h4v5h-4zm8-3h4v5h-4zm-8 12h4v5h-4zm8-3h4v5h-4zm-8 12h4v7h-4zm8-3h4v4h-4zm13-8h4v4h-4zm0 8h4v4h-4z"/><path class="mark-base" d="M3 41h42v3H3z"/>',
  people: '<circle class="mark-shade" cx="34" cy="15" r="7"/><path class="mark-shade" d="M29 26c2-2 5-3 8-2 6 1 9 5 9 11v5h-9v-5c0-4-3-8-8-9Z"/><circle class="mark-base" cx="19" cy="14" r="8"/><path class="mark-base" d="M3 40v-5c0-7 7-12 16-12s16 5 16 12v5H3Z"/><path class="mark-detail" d="M10 33c2-3 5-4 9-4v2c-3 0-6 1-9 3v-1Z"/>',
  book: '<path class="mark-shade" d="M3 12c8-2 14 0 21 4 7-4 13-6 21-4v27c-8-1-14 0-21 4-7-4-13-5-21-4V12Z"/><path class="mark-base" d="M6 7c7-1 13 0 17 4v27c-6-4-11-5-17-4V7Zm36 0c-7-1-13 0-17 4v27c6-4 11-5 17-4V7Z"/><path class="mark-line" d="M10 14c3-.2 6 .3 9 2m-9 4c3-.2 6 .3 9 2m10-6c3-1.7 6-2.2 9-2m-9 8c3-1.7 6-2.2 9-2"/>',
  cap: '<path class="mark-shade" d="M10 22v10c4 4 9 6 14 6s10-2 14-6V22l-14 6-14-6Z"/><path class="mark-base" d="M2 17 24 7l22 10-22 10L2 17Zm39 4 3-1v11l1 4h-5l1-4V21Z"/><path class="mark-detail" d="M20 17c0-1 1.8-1.8 4-1.8s4 .8 4 1.8-1.8 1.8-4 1.8-4-.8-4-1.8Z"/>',
  lab: '<path class="mark-base" d="M16 5h16v4h-2v10l12 17c2 3 0 7-4 7H10c-4 0-6-4-4-7l12-17V9h-2V5Z"/><path class="mark-detail" d="M21 10h6v10l5 7c-5-2-9 1-15 0l4-7V10Z"/><path class="mark-shade" d="M16 30c8 2 12-3 18 0l5 8c.6 1-.2 2-1.4 2H10.4c-1.2 0-2-1-1.4-2l7-8Z"/><circle class="mark-detail" cx="20" cy="35" r="2"/><circle class="mark-detail" cx="28" cy="32" r="1.3"/><circle class="mark-detail" cx="31" cy="37" r="1.5"/>',
  leader: '<circle class="mark-base" cx="24" cy="13.5" r="8.5"/><path class="mark-base" d="M6 42v-5c0-7 5.5-12 13-14l5 4 5-4c7.5 2 13 7 13 14v5H6Z"/><path class="mark-detail" d="m18 24 6 4 6-4-6 16-6-16Z"/><path class="mark-shade" d="m24 28 2 3-2 7-2-7 2-3Zm8 7h5v2h-5z"/>',
  teacher: '<path class="mark-shade" d="M9 6h33a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H20v-5h20V11H9V6Z"/><path class="mark-base" d="M31 15h6v2h-6zm-8 5h14v2H23z"/><circle class="mark-base" cx="11.5" cy="23.5" r="6"/><path class="mark-base" d="M2 42v-4a9.5 8 0 0 1 19 0v4H2Zm16-9 9-8 2 2-9 9-2-3Z"/>',
  target: '<path class="mark-shade" fill-rule="evenodd" d="M22 6A19 19 0 1 0 41 25a19 19 0 0 0-1-6l-4 4v2A14 14 0 1 1 22 11h2l4-4a19 19 0 0 0-6-1Z"/><path class="mark-base" d="M22 14a11 11 0 1 0 11 11v-1l-4 4a7 7 0 1 1-10-10l4-4h-1Z"/><path class="mark-base" d="m42 3 1 5 5 1-8 8-5-1-11 11-3-3 11-11-1-5 8-8 1 5Z"/>',
  telescope: '<path class="mark-shade" d="m3 21 8-5 6 10-8 5zm18 6 8-2 11 18h-5l-8-12v12h-5V31l-8 12H9l12-16Z"/><path class="mark-base" d="m12 14 19-9 8 14-19 10zM33 4c2.4-1.2 5.5-2 7-1l6 10c1 2 0 4-5 6Z"/><path class="mark-detail" d="m15 14 12-6 1 2-12 6Z"/><circle class="mark-base" cx="24.5" cy="26" r="4"/>',
  network: '<path class="mark-shade" d="M22 13h4l12 20-3 3H13l-3-3 12-20Zm2 5-9 14h18Z"/><circle class="mark-base" cx="24" cy="10" r="7"/><circle class="mark-base" cx="10" cy="36" r="7"/><circle class="mark-base" cx="38" cy="36" r="7"/><circle class="mark-detail" cx="24" cy="9" r="2"/><circle class="mark-detail" cx="10" cy="35" r="2"/><circle class="mark-detail" cx="38" cy="35" r="2"/>',
  chart: '<path class="mark-shade" d="M6 28h7v12H6zm11-4h7v16h-7zm11-5h7v21h-7zm11-7h6v28h-6z"/><path class="mark-base" d="M5 42h41v3H5zm0-20 12-9 9 2L38 6l-4-1 1-3 10 2-2 10-3-1 1-4-14 10-9-2-11 8z"/>',
  box: '<path class="mark-base" d="M3 14 24 3l21 11v21L24 46 3 35V14Z"/><path class="mark-shade" d="m5 17 17 9v16L5 33zm21 9 17-9v16l-17 9z"/><path class="mark-detail" d="m8 14 16-8 16 8-16 8Zm14 11h4v16l-2 1-2-1z"/>',
  layers: '<path class="mark-shade" d="m3 30 4-2 17 9 17-9 4 2-21 12Zm0-8 4-2 17 9 17-9 4 2-21 12Z"/><path class="mark-base" d="M3 14 24 3l21 11-21 12Z"/><path class="mark-detail" d="m9 14 15-8 15 8-15 8Z"/>',
  shield: '<path class="mark-base" d="M24 3 42 9v13c0 10-7 18-18 23C13 40 6 32 6 22V9l18-6Z"/><path class="mark-shade" d="M24 7v33c8-4 14-11 14-18V12L24 7Z"/><path class="mark-detail" d="m14 23 3-3 5 5 9-10 3 3-12 13z"/>',
};

function illustratedIcon(symbol, prefix) {
  if (symbol === "flag") return `<img class="illustrated-icon" src="${prefix}assets/bieu-trung-doan.webp" alt="" width="100" height="110" decoding="async">`;
  return `<svg class="illustrated-icon" aria-hidden="true" width="48" height="48" viewBox="0 0 48 48">${illustratedIcons[symbol]}</svg>`;
}

function brand(prefix) {
  return `<a class="brand" href="${prefix}" aria-label="Trang chủ EduFactory">${icon("brand")}<span><strong>EduFactory</strong><small>Hệ sinh thái giáo dục số</small></span></a>`;
}

function header(prefix, isHome, route) {
  const contactHref = route === "404.html" ? prefix + "#lien-he" : "#lien-he";
  const items = `<a href="${prefix}"${isHome ? ' aria-current="page"' : ""}>Trang chủ</a>` + navItems.map(([href, label]) =>
    `<a href="${href === "#lien-he" ? contactHref : prefix + href}"${route === href ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  return `<header class="nav"><div class="wrap nav-top">
    ${brand(prefix)}
    <nav class="main" aria-label="Điều hướng chính">${items}</nav>
    <button class="nav-search" type="button" aria-label="Tìm trên EduFactory" aria-haspopup="dialog" aria-controls="site-search" hidden>${icon("search")}</button>
    <a class="btn sm nav-cta" href="${contactHref}" aria-label="Đặt tư vấn">${icon("calendar")}<span>Đặt tư vấn</span></a>
    <button class="theme-toggle" id="themeToggle" type="button" aria-label="Chuyển chế độ sáng/tối" title="Chuyển chế độ sáng/tối"><span class="sun">☀</span><span class="moon">☾</span></button>
  </div>
  <nav class="navbar-mobile" aria-label="Điều hướng chính"><div class="wrap">${items}</div></nav></header>`;
}

function searchDialog(prefix) {
  const items = [
    ...ecosystem.map(([name, description, , , href]) => [href, name, description]),
    ...navItems.map(([href, name]) => [href, name]),
    ["goi-giai-phap/#bang-gia", "Bảng giá", "Giá ứng dụng và gói theo năm"],
    ["so-sanh/", "Điểm khác biệt"],
    ["goi-giai-phap/#faq", "Câu hỏi thường gặp"],
  ];
  return `<dialog id="site-search" class="search-dialog" aria-labelledby="site-search-title">
    <div class="search-head"><h2 id="site-search-title">Tìm trên EduFactory</h2>
      <form method="dialog"><button type="submit" aria-label="Đóng tìm kiếm">×</button></form>
    </div>
    <input id="site-query" type="search" aria-label="Từ khóa tìm kiếm" placeholder="Tìm ứng dụng hoặc nội dung…" autocomplete="off" autofocus>
    <p class="search-empty" role="status" hidden>Không tìm thấy kết quả.</p>
    <ul>${items.map(([href, name, description]) => `<li><a href="${prefix}${href}"><strong>${text(name)}</strong>${description ? `<span>${text(description)}</span>` : ""}${icon("arrow")}</a></li>`).join("")}</ul>
  </dialog>`;
}

function footer(prefix) {
  return `<footer><div class="wrap">
    <div><b style="color:var(--text)">EduFactory</b><br>Hệ sinh thái giáo dục số cho nhà trường.<br>Ảnh chụp ứng dụng sử dụng dữ liệu giả lập.</div>
    <nav aria-label="Liên kết cuối trang"><a href="${prefix}anh-demo/">Ảnh demo</a><a href="${prefix}goi-giai-phap/#bang-gia">Bảng giá</a><a href="${prefix}student-planner/">Planner</a><a href="${prefix}cong-doan/cong-khai/">Cổng Đoàn công khai</a><a href="${prefix}so-sanh/">Điểm khác biệt</a><a href="${prefix}goi-giai-phap/#faq">Hỏi đáp</a><a href="${text(repository.href)}">GitHub</a><a href="mailto:${contactEmail}">Liên hệ</a></nav>
  </div></footer>`;
}

function layout({ route, title, description, image = "assets/chia-se.png", body, prefix = "./", isHome = false, feature = false, notFound = false, crumbs = [], extraGraph = [] }) {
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
<meta name="theme-color" content="#f7faff">
<link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml">
<script>(function(){var t;try{t=localStorage.getItem('theme')}catch(e){}if(t==='dark')document.documentElement.setAttribute('data-theme','dark')})();</script>
<link rel="stylesheet" href="${prefix}styles.css">
${isHome || feature ? `<link rel="stylesheet" href="${prefix}home.css">` : ""}
${route === eduLearn.route ? `<link rel="stylesheet" href="${prefix}edulearn.css">` : ""}
${route === "goi-giai-phap/" ? `<link rel="stylesheet" href="${prefix}pricing.css">` : ""}${metadata}
<script src="${prefix}site.js" defer></script>
${notFound ? "" : `<script type="application/ld+json">${structured}</script>`}
</head>
<body>
<a class="skip" href="#top">Bỏ qua điều hướng</a>
${header(prefix, isHome, route)}
<main id="top">${body}</main>
${notFound ? "" : `<dialog id="image-viewer" class="viewer" aria-labelledby="image-viewer-title">
  <div class="bar"><strong id="image-viewer-title">Giao diện ứng dụng</strong><form method="dialog"><button type="submit" autofocus>Đóng ảnh</button></form></div>
  <img width="1440" height="900" alt="">
</dialog>`}
${notFound ? "" : searchDialog(prefix)}
${footer(prefix)}
</body>
</html>`;
}

const img = (src, alt, eager = false) => `<img src="${src}" alt="${text(alt)}" width="1440" height="900" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
const zoomLink = (src, title, alt, inner) => `<a class="zoom" href="${src}" data-zoom data-image-title="${text(title)}" data-image-alt="${text(alt)}" aria-label="Phóng to ảnh ${text(title)}">${inner}</a>`;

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

function contact(feature = false) {
  return `<section id="lien-he" class="contact${feature ? " home-contact" : ""}"><div class="wrap"><div class="contact-grid">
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

const overview = [
  ["layers", products.length, "Ứng dụng liên thông"],
  ["people", audiences.length, "Nhóm người dùng"],
  ["box", deploymentModes.length, "Cách triển khai"],
  ["network", 1, "Danh bạ học sinh dùng chung"],
];
const demoHighlights = [
  ["image", galleryCount, "Ảnh chụp nghiệp vụ"],
  ["cap", 2, "Chế độ trong Planner"],
  ["people", 1, "Tài khoản dùng chung"],
  ["screen", galleryProducts.length, "Ứng dụng để khám phá"],
];
const benefits = [
  ["network", "Toàn diện và đồng bộ", "Danh bạ học sinh dùng chung cho các bộ phận."],
  ["chart", "Báo cáo tự tổng hợp", "Theo dõi chuyên cần, hoạt động Đoàn và mượn trả."],
  ["box", "Triển khai linh hoạt", "Chọn từng ứng dụng hoặc kết nối trọn bộ."],
  ["shield", "Phân quyền theo vai trò", "Mỗi người truy cập theo nhiệm vụ được giao."],
  ["layers", "Giảm nhập liệu lặp lại", "Dùng lại hồ sơ học sinh khi xếp lớp hoặc mượn sách."],
  ["cap", "Hỗ trợ học tập và giảng dạy", "Planner theo dõi lịch, bài tập và sổ tay giáo viên."],
];
const rollout = [
  ["conversation", "Tư vấn và khảo sát", "Trao đổi quy trình và nhu cầu của trường."],
  ["screen", "Chọn giải pháp", "Chọn ứng dụng, phạm vi và cách liên thông."],
  ["rocket", "Triển khai và hướng dẫn", "Cấu hình hệ thống và hướng dẫn theo vai trò."],
  ["headset", "Vận hành và hỗ trợ", "Theo dõi, tiếp nhận phản hồi và xử lý vướng mắc."],
  ["chart", "Mở rộng theo nhu cầu", "Bổ sung nghiệp vụ theo kế hoạch của trường."],
];

const iconTile = (name) => `<span class="icon-tile">${Object.hasOwn(illustratedIcons, name) ? illustratedIcon(name, "./") : icon(name)}</span>`;
const statRow = (items) => `<ul class="stat-row">${items.map(([name, value, label]) =>
  `<li>${iconTile(name)}<div><b>${value}</b><span>${text(label)}</span></div></li>`).join("")}</ul>`;
const ecosystemTiles = (prefix, inDevice = false) => ecosystem.map(([name, subtitle, symbol, tone, href]) => {
  const contents = `${illustratedIcon(symbol, prefix)}<strong${!inDevice && href === "student-planner/" ? ' id="hoc-sinh"' : ""}>${text(name)}</strong>${inDevice ? "" : `<span>${text(subtitle)}</span>`}`;
  return inDevice ? `<span class="product-tile tone-${tone}">${contents}</span>`
    : `<a id="app-${href.slice(0, -1)}" class="product-tile tone-${tone}" href="./${href}">${contents}</a>`;
}).join("");

const deviceScene = (prefix, eager = false) => `<div class="device-scene" aria-hidden="true">
  <div class="laptop"><div class="device-screen">${img(prefix + imagePath(dashboard), "", eager)}</div></div>
  <div class="tablet"><div class="tablet-screen">
    <div class="device-brand">${icon("brand")}<div><b>EduFactory</b><span>Hệ sinh thái giáo dục số</span></div></div>
    <div class="device-tiles">${ecosystemTiles(prefix, true)}</div>
  </div></div>
  <div class="handset"><img src="${prefix}assets/${planner.shots[0].file}" alt="" width="780" height="1688" decoding="async"></div>
</div>`;

const rolloutList = () => `<ol class="rollout-list">${rollout.map(([name, title, description]) =>
  `<li>${iconTile(name)}<div><h3>${text(title)}</h3><p>${text(description)}</p></div></li>`).join("")}</ol>`;

const audienceIcons = [
  ["school", "blue"], ["flag", "rose"], ["book", "green"], ["leader", "purple"],
  ["teacher", "amber"], ["cap", "cyan"],
];
const nextDirections = [
  "Mở rộng kết nối giữa các ứng dụng của trường.",
  "Bổ sung bài mô phỏng cho phòng thí nghiệm ảo.",
  "Phát triển công cụ học tập và sổ tay giảng dạy trên Planner.",
];

const home = `
<section class="hero landing-hero" aria-labelledby="landing-title">
  <div class="hero-waves" aria-hidden="true"></div>
  <div class="wrap landing-grid">
    <div class="hero-copy">
      <p class="hero-kicker">Giải pháp chuyển đổi số giáo dục</p>
      <h1 id="landing-title">Kiến tạo trường học số theo cách của bạn</h1>
      <p class="lead">Kết nối quản lý nhà trường, điều hành, giảng dạy và học tập trong một hệ sinh thái có thể triển khai theo nhu cầu của từng trường.</p>
      <div class="cta landing-cta">
        <a class="btn" href="#he-sinh-thai">${icon("rocket")} Khám phá hệ sinh thái</a>
        <a class="btn ghost" href="./anh-demo/">${icon("play")} Trải nghiệm demo</a>
      </div>
      <ul class="hero-checks">${["Dữ liệu đồng bộ", "Đăng nhập một lần", "Triển khai linh hoạt"].map((label) => `<li>${icon("check")}${label}</li>`).join("")}</ul>
    </div>
    ${deviceScene("./", true)}
  </div>
  <div class="wrap landing-stats">${statRow(overview)}</div>
</section>

<section id="he-sinh-thai" class="home-ecosystem"><div class="wrap">
  <div class="section-heading">
    <h2>Hệ sinh thái sản phẩm</h2>
    <p>Ứng dụng cho giáo vụ, ban giám hiệu, Đoàn trường, thủ thư, giáo viên và học sinh.</p>
  </div>
  <div id="ung-dung" class="product-tiles">${ecosystemTiles("./")}</div>
</div></section>

<section id="gioi-thieu" class="home-benefits"><div class="wrap benefits-grid">
  <div class="demo-preview">
    <div class="preview-devices" aria-hidden="true">
      <div class="laptop"><div class="device-screen">${img("./assets/dashboard.webp", "")}</div></div>
      <div class="preview-shot preview-left">${img("./assets/educonnect-thoi-khoa-bieu.webp", "")}</div>
      <div class="preview-shot preview-right">${img("./assets/thu-vien.webp", "")}</div>
    </div>
    <a class="preview-link" href="./anh-demo/"><span>${icon("play")}</span><b>Xem giao diện demo ${icon("arrow")}</b></a>
  </div>
  <div id="van-de">
    <h2>Vì sao chọn EduFactory?</h2>
    <ul class="benefit-list">${benefits.map(([name, title, description]) =>
      `<li>${iconTile(name)}<div><h3>${text(title)}</h3><p>${text(description)}</p></div></li>`).join("")}</ul>
  </div>
</div></section>

<section id="trien-khai" class="home-packages"><div class="wrap">
  <div class="package-grid">
    <div class="package-intro"><div class="package-heading">${icon("layers")}<div><h2>Các gói giải pháp</h2><p>Triển khai theo nhu cầu của trường.</p></div></div>
      <a class="btn sm" href="./goi-giai-phap/#bang-gia">Xem bảng giá ${icon("arrow")}</a>
    </div>
    ${[...deploymentModes].reverse().map((mode) => `<a class="package-option" href="${mode.href}">
      ${iconTile(mode.icon)}<div><h3>${text(mode.title)}</h3><p>${text(mode.description)}</p><span>${text(mode.link)} ${icon("arrow")}</span></div>
    </a>`).join("")}
  </div>
</div></section>

<section id="quy-trinh" class="home-rollout"><div class="wrap">
  <h2 class="ruled-heading">Quy trình triển khai</h2>
  ${rolloutList()}
</div></section>

<div class="home-ending">
  <section id="anh" class="home-demo"><div class="wrap">
    <div class="section-heading"><h2>Khám phá bản demo</h2><p>Ảnh giao diện từ dữ liệu giả lập của một trường THPT.</p></div>
    ${statRow(demoHighlights)}
  </div></section>

  <div class="wrap closing-panels">
    <section id="khach-hang" class="closing-panel">
      <h2>${icon("people")} Đối tượng sử dụng</h2>
      <ul class="audience-tiles">${audiences.map((audience, index) => {
        const [symbol, tone] = audienceIcons[index];
        return `<li><a class="tone-${tone}" href="./${audience.href}">${illustratedIcon(symbol, "./")}${text(audience.tag)}</a></li>`;
      }).join("")}</ul>
    </section>
    <section id="giai-phap" class="closing-panel roadmap">
      <div>
        <h2>${icon("network")} Định hướng phát triển</h2>
        <ul>${nextDirections.map((description) => `<li>${icon("check")}${text(description)}</li>`).join("")}</ul>
        <a id="so-sanh" href="./so-sanh/">Xem cách các ứng dụng liên thông ${icon("arrow")}</a>
      </div>
      <span class="roadmap-visual" aria-hidden="true">${icon("chart")}</span>
    </section>
  </div>

  <section id="lien-he" class="closing-cta">
    <div class="wrap">
      <h2>Sẵn sàng chuyển đổi số cho nhà trường của bạn?</h2>
      <p>Trao đổi với nhóm EduFactory về giải pháp phù hợp với quy trình của trường.</p>
      <div class="cta">
        <a class="btn" href="${text(mailto)}">${icon("calendar")} Đặt tư vấn ngay</a>
        <a class="btn ghost" href="./anh-demo/">${icon("play")} Trải nghiệm demo</a>
      </div>
      <div class="closing-links"><a href="${text(requestDemo)}">Gửi yêu cầu trên GitHub</a><a id="faq" href="./goi-giai-phap/#faq">Câu hỏi thường gặp</a></div>
    </div>
  </section>
</div>`;

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(new URL("public/", root), output, { recursive: true });

for (const relative of ["styles.css", "home.css", "pricing.css", "site.js", "assets/favicon.svg", "assets/chia-se.png", "assets/truong-hoc-minh-hoa.webp", "assets/bieu-trung-doan.webp",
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

const galleryIntro = "Xem giao diện của EduLearn, EduConnect, Cổng Đoàn, Thư viện và Dashboard lãnh đạo với dữ liệu minh họa. Chọn một ảnh để xem chi tiết.";
const comparisonIntro = "Xem cách EduFactory dùng chung xếp lớp, quyền truy cập và dữ liệu báo cáo giữa các bộ phận. Đối chiếu với phạm vi nghiệp vụ của vnEdu, Moodle và Koha.";
const publicIntro = "Học sinh và phụ huynh có thể đọc bài viết, thông báo và xem lịch đã công bố ngay trên Cổng Đoàn. Các ảnh dưới đây được chụp ở chế độ khách với dữ liệu giả lập.";

function featureHero(prefix, title, description, links, visual = deviceScene(prefix, true)) {
  return `<section class="hero feature-hero">
    <div class="hero-waves" aria-hidden="true"></div>
    <div class="wrap landing-grid">
      <div class="hero-copy">
        <h1>${text(title)}</h1><p class="lead">${text(description)}</p>
        <div class="cta landing-cta">${links.map(([href, label, name], i) =>
          `<a class="btn${i ? " ghost" : ""}" href="${href}">${icon(name)} ${text(label)}</a>`).join("")}</div>
      </div>
      ${visual}
    </div>
  </section>`;
}

const featureVisual = (prefix, file, alt) => `<figure class="feature-visual">${img(prefix + "assets/" + file, alt, true)}</figure>`;
const aboutDescription = "EduFactory phát triển phần mềm cho công việc hằng ngày của nhà trường, từ quản lý học sinh đến giảng dạy và học tập.";
const ecosystemDescription = "Khám phá các công cụ quản lý, giảng dạy và học tập của EduFactory. Bốn ứng dụng quản trị có thể kết nối qua Danh bạ học sinh dùng chung.";
const packageDescription = "Bảng giá tham khảo của EduFactory theo năm cho từng trường. Chọn ứng dụng riêng lẻ, gói liên thông hoặc yêu cầu báo giá cho phương án riêng.";
const labDescription = "Học Vật lý, Hóa học và Sinh học qua 30 bài mô phỏng song ngữ Việt – Anh. Học sinh thay đổi thông số, ghi kết quả và kiểm tra kiến thức sau mỗi bài.";

function productCards() {
  const learningHighlights = {
    "student-planner/": ["Thời khóa biểu, bài tập và lịch thi", "Sổ điểm, lịch dạy và giáo án", "Dữ liệu lưu trên thiết bị"],
    "virtual-lab/": ["Mô phỏng tương tác theo từng môn", "Ghi số liệu và làm câu hỏi ôn tập", "Lưu tiến độ theo tài khoản học sinh"],
    [eduLearn.route]: eduLearn.features.map(([title]) => title),
  };
  return `<div class="feature-card-grid">${ecosystem.map(([name, subtitle, symbol, tone, href]) => {
    const product = products.find(({ id }) => href === id + "/");
    const isPlanner = href === "student-planner/";
    const galleryProduct = galleryProducts.find(({ id }) => href === id + "/");
    const shot = galleryProduct ? gallery[galleryProduct.id][0].file : isPlanner ? planner.shots[0].file : null;
    const highlights = product?.highlights.map(([title]) => title) ?? learningHighlights[href];
    const demo = galleryProduct ? `../anh-demo/#anh-${galleryProduct.id}` : isPlanner ? "../student-planner/#man-hinh" : null;
    return `<article class="feature-card product-card tone-${tone}">
      <div class="feature-card-head"><div class="product-identity">
        ${illustratedIcon(symbol, "../")}<div><h3>${text(name)}</h3><p>${text(subtitle)}</p></div>
      </div>${shot ? img("../assets/" + shot, "") : ""}</div>
      <ul class="ticks">${highlights.slice(0, 3).map((title) => `<li>${text(title)}</li>`).join("")}</ul>
      <div class="cta"><a class="btn ghost sm" href="../${href}" aria-label="Chi tiết ${text(name)}">Chi tiết ${icon("arrow")}</a>
        ${demo ? `<a class="btn sm" href="${demo}" aria-label="Demo ${text(name)}">${icon("play")} Demo</a>` : ""}</div>
    </article>`;
  }).join("")}</div>`;
}

const aboutBody = `${featureHero("../", "Giới thiệu EduFactory", aboutDescription, [
  ["../he-sinh-thai/", "Khám phá hệ sinh thái", "rocket"],
  ["../anh-demo/", "Xem giao diện demo", "play"],
])}
<section class="feature-content" id="su-menh"><div class="wrap">
  <div class="feature-card-grid about-mission">
    <article class="feature-card tone-green">${illustratedIcon("target", "../")}<div><h2>Sứ mệnh</h2><p>Giúp nhà trường giảm việc nhập lại dữ liệu và dành thêm thời gian cho công việc giảng dạy, quản lý và hỗ trợ học sinh.</p></div></article>
    <article class="feature-card tone-blue">${illustratedIcon("telescope", "../")}<div><h2>Tầm nhìn</h2><p>Xây dựng hệ sinh thái mà mỗi trường có thể bắt đầu theo nhu cầu hiện tại và mở rộng khi các bộ phận sẵn sàng kết nối.</p></div></article>
    <figure class="about-campus"><img src="../assets/truong-hoc-minh-hoa.webp" alt="Minh họa khuôn viên trường trung học Việt Nam" width="1280" height="853" loading="lazy"></figure>
  </div>
</div></section>
<section class="feature-content alt"><div class="wrap about-grid">
  <div><h2>Giá trị cốt lõi</h2><ul class="benefit-list about-values">${benefits.slice(0, 4).map(([symbol, title, description], index) =>
    `<li class="tone-${["blue", "green", "purple", "cyan"][index]}">${illustratedIcon(symbol, "../")}<div><h3>${text(title)}</h3><p>${text(description)}</p></div></li>`).join("")}</ul></div>
  <div><h2>Đội ngũ dự án</h2><div class="team">${team.map((member, index) =>
    `<div class="member tone-${index ? "green" : "blue"}"><span class="ava">${text(member.initials)}</span><div><b>${text(member.name)}</b><span>${text(member.role)}</span></div></div>`).join("")}</div></div>
</div></section>
<section class="feature-content" id="vai-tro"><div class="wrap">
  <h2 class="ruled-heading">Nhu cầu theo từng vai trò</h2>
  <div class="feature-card-grid">${audiences.map((audience, index) => {
    const [symbol, tone] = audienceIcons[index];
    return `<article class="feature-card audience-card tone-${tone}">
      <div class="product-identity">${illustratedIcon(symbol, "../")}<h3>${text(audience.tag)}</h3></div>
      <b>${text(audience.title)}</b>
      <p>${text(audience.need)} ${text(audience.help)}</p>
      <a href="../${audience.href}">${text(audience.link)} ${icon("arrow")}</a>
    </article>`;
  }).join("")}</div>
</div></section>
<section class="home-demo"><div class="wrap">${statRow(overview)}</div></section>`;

const ecosystemBody = `${featureHero("../", "Hệ sinh thái EduFactory", ecosystemDescription, [
  ["#mo-hinh", "Xem các ứng dụng", "layers"],
  ["../goi-giai-phap/", "Xem gói giải pháp", "box"],
])}
<section id="mo-hinh" class="feature-content"><div class="wrap">
  <h2 class="ruled-heading">Các ứng dụng trong hệ sinh thái</h2>
  ${productCards()}
</div></section>
<section id="lien-thong" class="feature-content alt"><div class="wrap">
  <h2 class="ruled-heading">Kết nối và đồng bộ dữ liệu</h2>
  ${steps(solutionSteps)}
  <p><a href="../so-sanh/">Xem cách các bộ phận dùng chung dữ liệu ${icon("arrow")}</a></p>
</div></section>`;

const formatVnd = new Intl.NumberFormat("vi-VN");
const amount = (price) => formatVnd.format(price) + "\u00a0đ";
const annualPrice = (price) => `<strong>${amount(price)}</strong><span>/năm</span>`;
const pricingCatalog = new Map(ecosystem.map(([name, subtitle, symbol, tone, href]) => {
  const price = href === eduLearn.route ? eduLearn.proPrices[12] : applicationPrices[href];
  if (!Number.isInteger(price) || price < 0) throw new Error(`Invalid EduFactory price for ${href}`);
  return [href, { name, subtitle, symbol, tone, price }];
}));
const plannerRoute = "student-planner/";
const plannerPrice = pricingCatalog.get(plannerRoute).price;
const plannerOffer = "Planner miễn phí khi mua cùng bất kỳ ứng dụng trả phí nào.";

function quoteLink(selection = "Tư vấn gói phù hợp", price, plannerNote) {
  const subject = "Yêu cầu báo giá EduFactory – " + selection;
  const body = [
    "Gói hoặc ứng dụng quan tâm: " + selection,
    ...(price === undefined ? [] : ["Giá tham khảo: " + amount(price) + "/trường/năm"]),
    ...(plannerNote ? [plannerNote] : []),
    "",
    "Tên trường:",
    "Số học sinh dự kiến:",
    "Nhu cầu triển khai:",
  ].join("\r\n");
  return "mailto:" + contactEmail + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
}

function individualPrices() {
  return `<ul class="app-prices">${[...pricingCatalog].map(([href, { name, subtitle, symbol, tone, price }]) => {
    const isPlanner = href === plannerRoute;
    const isLearn = href === eduLearn.route;
    const priceLink = isLearn ? "../" + href + "#goi-giao-vien" : quoteLink(isPlanner ? name + " mua riêng" : name, price, isPlanner ? "" : "Có nhu cầu kèm Planner miễn phí: Có / Không");
    const priceLabel = isLearn ? "Xem giá EduLearn Pro theo tài khoản giáo viên" : `Hỏi giá mua riêng ${name} · ${amount(price)} mỗi năm`;
    return `<li class="tone-${tone}"${isPlanner ? ' id="gia-planner"' : ""}>
      <a class="app-price-product" href="../${href}">${illustratedIcon(symbol, "../")}
        <span><b>${text(name)}</b><small>${text(isLearn ? "Gói Pro cho một giáo viên" : subtitle)}</small></span>
      </a>
      <a class="app-price" href="${text(priceLink)}" aria-label="${text(priceLabel)}">${annualPrice(price)}</a>
    </li>`;
  }).join("")}</ul>`;
}

function pricingCards() {
  return `<div class="pricing-cards">${pricingPlans.map((plan) => {
    const applications = plan.applications.map((href) => {
      const application = pricingCatalog.get(href);
      if (!application) throw new Error(`Unknown EduFactory application in ${plan.name}: ${href}`);
      return application;
    });
    const savings = applications.reduce((total, application) => total + application.price, 0) - plan.price;
    if (savings <= 0) throw new Error(`The bundle must cost less than the sum of its applications: ${plan.name}`);

    return `<article class="pricing-card tone-${plan.tone}${plan.featured ? " featured-plan" : ""}">
      <div class="pricing-card-head">
        ${plan.featured ? '<span class="pricing-badge">Đề xuất</span>' : ""}
        <h3>${icon(plan.icon)}${text(plan.name)}</h3>
        <p>${text(plan.description)}</p>
      </div>
      <ul class="plan-apps">${applications.map(({ name }) =>
        `<li>${icon("check")}<span>${text(name)}</span></li>`).join("")}
        <li>${icon("check")}<span>${text(planner.name)} <small>(miễn phí)</small></span></li>
      </ul>
      <div class="plan-bottom">
        <div class="plan-price">${annualPrice(plan.price)}</div>
        <p>Tiết kiệm ${amount(savings)} khi gộp ứng dụng trả phí</p>
        <a class="btn${plan.featured ? "" : " ghost"}" href="${text(quoteLink(plan.name, plan.price, "Gói đã kèm Planner miễn phí."))}"
          aria-label="${text("Chọn " + plan.name)}">Chọn gói ${icon("arrow")}</a>
      </div>
    </article>`;
  }).join("")}</div>`;
}

const standardSupport = [
  ["screen", "Cài đặt và cấu hình chuẩn"],
  ["book", "Hướng dẫn sử dụng"],
  ["headset", "Hỗ trợ kỹ thuật"],
  ["refresh", "Cập nhật phiên bản"],
];

const packagesBody = `
<section class="hero feature-hero pricing-hero">
  <div class="hero-waves" aria-hidden="true"></div>
  <div class="wrap landing-grid">
    <div class="hero-copy">
      <h1>Gói giải pháp EduFactory</h1>
      <p class="lead">Bắt đầu với ứng dụng trường cần nhất hoặc chọn gói liên thông để dùng chung hồ sơ học sinh.</p>
      <ul class="pricing-hero-links">
        <li><a href="#bang-gia">${icon("tag")} Xem bảng giá</a></li>
        <li><a href="#cac-goi">${icon("layers")} So sánh các gói</a></li>
        <li><a href="#bao-gia-rieng">${icon("settings")} Thiết kế theo yêu cầu</a></li>
      </ul>
    </div>
    <div class="pricing-hero-visual" aria-hidden="true">
      <div class="laptop"><div class="device-screen">${img("../" + imagePath(dashboard), "", true)}</div></div>
    </div>
  </div>
</section>
<section id="bang-gia" class="feature-content pricing-section"><div class="wrap">
  <h2 class="pricing-title">Bảng giá <span>Giá theo năm cho một trường · Riêng EduLearn tính theo giáo viên</span></h2>
  <div class="pricing-grid">
    <section class="pricing-panel individual-panel">
      <header class="pricing-panel-heading">${iconTile("box")}<div><h3>Mua lẻ từng ứng dụng</h3>
        <p>Chọn ứng dụng theo nhu cầu của trường.</p></div></header>
      ${individualPrices()}
      <p class="planner-offer">${icon("check")}${text(plannerOffer)}</p>
    </section>
    <section id="cac-goi" class="pricing-panel bundles-panel">
      <header class="pricing-panel-heading">${iconTile("layers")}<div><h3>Mua trọn gói</h3>
        <p>Dùng chung danh bạ, tiết kiệm so với mua lẻ.</p></div></header>
      ${pricingCards()}
      <p class="plan-note">Phòng thí nghiệm ảo dùng tài khoản riêng. Planner lưu dữ liệu trên thiết bị.</p>
    </section>
    <div class="pricing-sidebar">
      <section class="pricing-panel">
        <header class="pricing-panel-heading">${iconTile("shield")}<div><h3>Sử dụng và duy trì</h3></div></header>
        <dl class="pricing-terms">
          <div>${icon("calendar")}<dt>Thời hạn sử dụng</dt><dd>Gói trường có thời hạn 12 tháng. EduLearn Pro có kỳ hạn 1, 3 hoặc 12 tháng.</dd></div>
          <div>${icon("refresh")}<dt>Nâng cấp phiên bản</dt><dd>Cập nhật ứng dụng trong thời hạn gói.</dd></div>
          <div>${icon("screen")}<dt>Hạ tầng và dữ liệu</dt><dd>Hosting, tên miền và sao lưu được báo giá riêng.</dd></div>
        </dl>
      </section>
      <section id="bao-gia-rieng" class="pricing-panel custom-price">
        <header class="pricing-panel-heading">${iconTile("settings")}<div><h3>Thiết kế theo yêu cầu</h3></div></header>
        <p>Báo giá riêng cho chuyển dữ liệu, tích hợp hệ thống hoặc bổ sung chức năng theo quy trình của trường.</p>
        <a class="btn ghost" href="${text(quoteLink("Thiết kế theo yêu cầu"))}">Liên hệ báo giá ${icon("arrow")}</a>
      </section>
    </div>
  </div>
  <div class="pricing-support">
    <h3>${icon("shield")} Chi phí bao gồm</h3>
    <ul>${standardSupport.map(([symbol, label]) => `<li>${icon(symbol)}${text(label)}</li>`).join("")}</ul>
  </div>
  <div class="pricing-quote">
    <p>Báo giá chính thức được xác nhận theo quy mô sử dụng và phương án triển khai của trường.</p>
    <a class="btn" href="${text(quoteLink())}">${icon("calendar")} Nhận tư vấn và báo giá ${icon("arrow")}</a>
  </div>
</div></section>
<section class="home-rollout"><div class="wrap"><h2 class="ruled-heading">Quy trình triển khai</h2>${rolloutList()}</div></section>
<section id="faq" class="feature-content"><div class="wrap faq-list">
  <h2 class="ruled-heading">Câu hỏi thường gặp</h2>
  ${allFaq.map(([question, answer]) => `<details><summary>${text(question)}</summary><p>${text(answer)}</p></details>`).join("")}
</div></section>`;

const labBody = `${featureHero("../", "Phòng thí nghiệm ảo", labDescription, [
  ["#noi-dung", "Khám phá nội dung", "lab"],
  ["#lien-he", "Trao đổi với nhóm", "conversation"],
], `<div class="lab-visual" aria-hidden="true">${icon("lab")}</div>`)}
<section id="noi-dung" class="feature-content"><div class="wrap">
  <h2 class="ruled-heading">Học qua mô phỏng</h2>
  <div class="feature-card-grid">${[
    ["screen", "Vật lý", "Thay đổi thông số và quan sát chuyển động, điện học hoặc dao động."],
    ["lab", "Hóa học", "Quan sát mô hình dung dịch, phản ứng và các quá trình hóa học."],
    ["network", "Sinh học", "Khám phá di truyền, sinh thái và các mô hình quần thể."],
  ].map(([symbol, title, description]) => `<article class="feature-card tone-blue">${iconTile(symbol)}<h3>${text(title)}</h3><p>${text(description)}</p></article>`).join("")}</div>
  <p>Học sinh dùng tài khoản riêng để lưu tiến độ, từ vựng và số liệu đã ghi.</p>
</div></section>`;

const plannerBody = `${pageHero(planner.name, planner.summary, "../", [[planner.name, ""]])}
  <section><div class="wrap"><div class="cta" style="margin-top:-8px"><a class="btn" href="../#lien-he">Đăng ký demo</a><a class="btn ghost" href="../#hoc-sinh">Về trang chủ</a></div>
    <p class="small">Giá tham khảo mua riêng: <strong>${amount(plannerPrice)}/trường/năm</strong>. ${text(plannerOffer)} <a href="../goi-giai-phap/#gia-planner">Xem bảng giá</a>.</p>
    <h2 style="margin-top:34px">Tính năng cho học sinh</h2><p class="sub">Thiết kế theo cách học ở trường THPT: điểm hệ số 1, 2, 3, học kỳ, thi giữa kỳ và cuối kỳ.</p>
    <div class="grid three">${planner.features.map(([name, description], i) => `<div class="card${i === 0 ? " wide" : ""}"><h3>${text(name)}</h3><p>${text(description)}</p></div>`).join("\n")}</div>
  </div></section>
  <section class="alt"><div class="wrap"><h2>Chế độ giáo viên</h2><p class="sub">Chọn Giáo viên ở lần mở đầu tiên hoặc đổi trong Cài đặt. Dữ liệu của hai chế độ được lưu riêng, đổi chế độ không làm mất dữ liệu.</p>
    <div class="grid three">${planner.teacherFeatures.map(([name, description], i) => `<div class="card${i === 0 ? " wide" : ""}"><h3>${text(name)}</h3><p>${text(description)}</p></div>`).join("\n")}</div>
    <h3 class="phone-group">Màn hình chế độ giáo viên</h3><p class="sub">Dữ liệu giả lập của giáo viên Toán dạy ba lớp 10A1, 11A2, 11A5. Bấm vào ảnh để xem lớn.</p>${phoneGrid(planner.teacherShots, "../")}
  </div></section>
  <section id="man-hinh"><div class="wrap"><h2>Màn hình thực tế</h2><p class="sub">Ảnh chụp ở chế độ học sinh, khung điện thoại, dữ liệu giả lập của một học sinh lớp 10A1. Bấm vào ảnh để xem lớn.</p>${phoneGrid(planner.shots, "../")}</div></section>
  <section><div class="wrap"><h2>Dùng như app trên điện thoại</h2><p class="sub"></p>${steps([
    ["Mở bằng trình duyệt", "Truy cập địa chỉ ứng dụng bằng Chrome hoặc Safari trên điện thoại."],
    ["Thêm vào màn hình chính", "Chọn Cài đặt ứng dụng hoặc Thêm vào Màn hình chính để có biểu tượng như app."],
    ["Dùng cả khi mất mạng", "Sau lần mở đầu tiên, ứng dụng mở được khi không có internet. Dữ liệu ở lại trên thiết bị và có thể sao lưu ra tệp để chuyển sang máy khác."],
  ])}</div></section>
  ${contact()}`;

const learnHome = gallery.edulearn[0];
const learnImage = "../assets/" + learnHome.file;
const learnPreview = `<figure class="feature-visual">${zoomLink(learnImage, learnHome.title, learnHome.caption, img(learnImage, learnHome.title, true))}</figure>`;

const learnBody = `<div class="learn-page">
  ${featureHero("../", "EduLearn", "Tạo lớp, giao bài luyện tập và tổ chức thi thử trực tuyến. Giáo viên theo dõi kết quả của cả lớp, học sinh xem lại từng đáp án và nhận góp ý cho bài viết.", [
    ["#giao-dien", "Xem giao diện EduLearn", "image"],
    ["#goi-giao-vien", "Xem giá EduLearn", "tag"],
  ], learnPreview)}
  <section id="lop-hoc" class="feature-content"><div class="wrap">
    <h2>Một buổi học trên EduLearn</h2>
    <div class="learn-roles">
      <article><h3>${icon("people")} Giáo viên chuẩn bị lớp</h3><ol>
        <li><b>Chọn học liệu.</b> Bắt đầu từ môn mẫu như Tiếng Anh VSTEP, Toán, Ngữ văn, Địa lý hoặc Lịch sử. Sửa câu hỏi và chọn bài học sinh được xem.</li>
        <li><b>Mời học sinh.</b> Cấp tài khoản cho từng em hoặc cho cả lớp quét mã QR để tham gia.</li>
        <li><b>Chấm và trả bài.</b> Lọc bài viết đang chờ chấm, gửi điểm kèm nhận xét và xuất bảng điểm lớp ra CSV.</li>
      </ol></article>
      <article><h3>${icon("cap")} Học sinh luyện tập</h3><ol>
        <li><b>Ôn theo chủ đề.</b> Lật flashcard để nhớ công thức hoặc từ vựng, làm trắc nghiệm rồi xem lại đáp án.</li>
        <li><b>Luyện nói và viết.</b> Ghi âm bài nói để tự nghe lại hoặc gửi bài viết cho giáo viên góp ý.</li>
        <li><b>Vào phòng thi thử.</b> Làm đề theo thời gian giáo viên đặt. Hệ thống lưu câu trả lời trong lúc làm và chấm các đáp án đã nhận khi hết giờ.</li>
      </ol></article>
    </div>
  </div></section>
  <section id="giao-dien" class="feature-content"><div class="wrap">
    <h2>Giao diện dạy và học</h2>
    ${galleryGrid(gallery.edulearn.slice(1, 4), "../")}
  </div></section>
  <section id="giao-dien-thi" class="feature-content"><div class="wrap">
    <h2>Giao diện khi học sinh làm bài thi</h2>
    ${galleryGrid(gallery.edulearn.slice(4), "../")}
  </div></section>
  <section id="goi-giao-vien" class="feature-content alt"><div class="wrap">
    <h2>Gói EduLearn dành cho giáo viên</h2>
    <div class="learn-plans">
      <article><h3>Miễn phí</h3><p class="learn-amount">0 đ</p><p>Tạo một môn học, mở một lớp và mời tối đa 30 học sinh. Các em có thể quét mã QR để vào lớp, làm bài luyện tập và thi thử.</p></article>
      <article><h3>EduLearn Pro</h3><p class="learn-amount">${amount(eduLearn.proPrices[12])} <small>/ giáo viên / năm</small></p>
        <p>Quản lý tối đa 20 môn, 20 lớp và 1.000 học sinh trên một tài khoản giáo viên.</p>
        <p>Cũng có thể đăng ký 1 tháng với ${amount(eduLearn.proPrices[1])} hoặc 3 tháng với ${amount(eduLearn.proPrices[3])}.</p>
      </article>
    </div>
    <p><a href="../goi-giai-phap/#bang-gia">Xem bảng giá các ứng dụng EduFactory</a></p>
  </div></section>
  ${contact(true)}</div>`;

const showcasePages = [
  {
    route: eduLearn.route,
    title: "EduLearn | Học và thi thử trực tuyến | EduFactory",
    description: eduLearn.description,
    crumbs: [["Hệ sinh thái", "he-sinh-thai/"], [eduLearn.name, eduLearn.route]],
    feature: true,
    image: "assets/" + learnHome.file,
    body: learnBody,
    extraGraph: [{
      "@type": "SoftwareApplication", name: eduLearn.name, alternateName: "Edu Learn",
      applicationCategory: "EducationApplication", operatingSystem: "Web", inLanguage: "vi",
      url: absolute(eduLearn.route), screenshot: gallery.edulearn.map(({ file }) => absolute("assets/" + file)),
      description: eduLearn.description, featureList: eduLearn.features.map(([title]) => title),
    }],
  },
  ...[
    ["gioi-thieu/", "Giới thiệu EduFactory", aboutDescription, aboutBody],
    ["he-sinh-thai/", "Hệ sinh thái EduFactory", ecosystemDescription, ecosystemBody],
    ["goi-giai-phap/", "Gói giải pháp EduFactory", packageDescription, packagesBody],
    ["virtual-lab/", "Phòng thí nghiệm ảo | EduFactory", labDescription, labBody],
  ].map(([route, title, description, body]) => ({
    route, title, description, feature: true, crumbs: [[title, route]], body: body + contact(true),
    extraGraph: route === "goi-giai-phap/" ? [{ "@type": "FAQPage", mainEntity: allFaq.map(([question, answer]) => ({
      "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
    })) }] : [],
  })),
  {
    route: "student-planner/",
    title: planner.title,
    description: planner.description,
    image: "assets/" + planner.shots[0].file,
    crumbs: [["Planner", "student-planner/"]],
    body: plannerBody,
    extraGraph: [{ "@type": "SoftwareApplication", name: planner.name, applicationCategory: "EducationApplication", operatingSystem: "Android, iOS, Web", inLanguage: "vi",
      description: planner.description, url: absolute("student-planner/"), screenshot: [...planner.shots, ...planner.teacherShots].map(({ file }) => absolute("assets/" + file)),
      audience: { "@type": "Audience", audienceType: "Học sinh THPT" }, offers: { "@type": "Offer", price: plannerPrice, priceCurrency: "VND",
        description: "Giá tham khảo mua riêng theo năm cho một trường. " + plannerOffer, url: absolute("goi-giai-phap/#gia-planner") } }],
  },
  {
    route: "anh-demo/",
    feature: true,
    title: `${galleryCount} ảnh demo phần mềm quản lý trường học | EduFactory`,
    description: galleryIntro,
    image: "assets/dashboard-chuyen-can.webp",
    crumbs: [["Ảnh demo", "anh-demo/"]],
    body: `${featureHero("../", "Trải nghiệm demo", galleryIntro, [
        ["#bo-suu-tap", "Khám phá ảnh demo", "play"],
        ["../student-planner/#man-hinh", "Xem demo Planner", "cap"],
      ])}
      <section id="bo-suu-tap" class="feature-content"><div class="wrap">
        <nav class="jump" aria-label="Chọn nhóm ảnh">${galleryProducts.map((p) => `<a href="#anh-${p.id}">${text(p.name)}</a>`).join("")}<a href="#anh-cong-doan-cong-khai">Cổng Đoàn công khai</a></nav>
        ${galleryProducts.map((p) => `<div id="anh-${p.id}" class="group"><div class="group-head"><div><h2>${text(p.name)}</h2><p class="sub">${text(p.summary)}</p></div><a href="../${p.id}/">Xem nghiệp vụ ${text(p.name)}</a></div>${galleryGrid(gallery[p.id], "../")}</div>`).join("\n")}
        <div id="anh-cong-doan-cong-khai" class="group"><div class="group-head"><div><h2>Cổng Đoàn công khai</h2><p class="sub">Những màn hình học sinh và phụ huynh xem được khi chưa đăng nhập.</p></div><a href="../cong-doan/cong-khai/">Xem trang giới thiệu cổng công khai</a></div>${galleryGrid(publicPortal, "../")}</div>
      </div></section>
      ${contact(true)}`,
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
      <section class="alt"><div class="wrap"><h2>Vì sao trường cần một hệ thống liên thông?</h2>
        <p class="sub">Khi mỗi bộ phận giữ một bản riêng, hồ sơ học sinh dễ sai lệch mỗi lần xếp lớp hay chuyển lớp.</p>
        <div class="grid">${problems.map(([title, detail]) => `<article class="card"><h3>${text(title)}</h3><p>${text(detail)}</p></article>`).join("")}</div>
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
    feature: true,
    prefix: "../../",
    title: "Cổng Đoàn công khai | Tin tức, lịch công tác và tình nguyện | EduFactory",
    description: publicIntro,
    image: "assets/cong-doan-public-trang-chu.webp",
    crumbs: [["Cổng Đoàn", "cong-doan/"], ["Cổng Đoàn công khai", "cong-doan/cong-khai/"]],
    body: `${featureHero("../../", "Cộng đồng Cổng Đoàn", publicIntro, [
        ["#cong-khai", "Xem giao diện công khai", "flag"],
        ["../", "Tìm hiểu Cổng Đoàn", "people"],
      ], featureVisual("../../", publicPortal[0].file, "Trang chủ Cổng Đoàn với dữ liệu minh họa"))}
      <section id="cong-khai" class="feature-content"><div class="wrap"><h2 class="ruled-heading">Tin tức, thông báo và hoạt động</h2>${galleryGrid(publicPortal, "../../")}</div></section>
      <section class="alt"><div class="wrap"><h2>Từ nội dung nội bộ đến thông tin đã công bố</h2><p class="sub"></p>
        ${steps([
          ["Đoàn trường soạn nội dung", "Người phụ trách chuẩn bị bài viết, thông báo hoặc lịch công tác trong khu vực quản trị."],
          ["Công bố nội dung cho khách", "Trang công khai hiển thị các bài viết và lịch đã công bố. Lịch tình nguyện hiển thị các hoạt động đã được duyệt."],
          ["Học sinh xem lịch trước khi tham gia", "Các bạn xem lịch, địa điểm và đơn vị phụ trách. Tài khoản được cấp quyền dùng khu vực nội bộ để đăng ký, duyệt hoặc quản lý."],
        ])}
        <p style="margin-top:22px"><a href="../">Xem phần quản lý chi đoàn</a></p>
      </div></section>
      ${contact(true)}`,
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
