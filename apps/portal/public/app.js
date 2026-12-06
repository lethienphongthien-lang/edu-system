const $ = (id) => document.getElementById(id);
const messages = {
  invalid: "Sai email, mã học sinh hoặc mật khẩu.",
  locked: "Tài khoản đã bị khoá. Liên hệ quản trị viên nhà trường.",
  rate_limited: "Thử quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.",
  unavailable: "Hệ thống đăng nhập đang bận. Vui lòng thử lại sau.",
  no_sso: "Tài khoản này không dùng đăng nhập một lần. Hãy đăng nhập trực tiếp trong từng ứng dụng.",
};

const roles = { ADMIN: "Quản trị hệ thống", PRINCIPAL: "Hiệu trưởng", VICE_PRINCIPAL: "Hiệu phó", HOMEROOM_TEACHER: "Giáo viên chủ nhiệm", SUBJECT_TEACHER: "Giáo viên bộ môn", LIBRARIAN: "Thủ thư", STUDENT: "Học sinh" };

function show(signedIn, user) {
  $("login").hidden = signedIn;
  $("signed").hidden = !signedIn;
  if (!signedIn) return;
  const email = user?.email || "";
  const name = user?.name || "";
  $("who-email").textContent = name || email || "Tài khoản của bạn";
  $("who-sub").textContent = name ? email : "";
  $("avatar").textContent = (name || email || "?").trim().split(/\s+/).pop().slice(0, 1).toUpperCase();
  $("who-roles").textContent = (user?.roles || []).map((r) => roles[r] || r).join(" · ");
}

async function boot() {
  document.querySelectorAll(".app-logo[data-own]").forEach((i) => i.closest(".app-icon").classList.add("photo"));
  fetch("/api/brand").then((r) => r.json()).then((b) => {
    if (b.name) { $("school-name").textContent = b.name; document.title = `${b.name} | Cổng truy cập`; }
    if (b.logo) {
      const img = $("logo").querySelector("img");
      img.src = b.logo;
      $("logo").classList.add("photo");
      document.querySelectorAll(".app-logo:not([data-own])").forEach((i) => { i.src = b.logo; i.closest(".app-icon").classList.add("photo"); });
      $("favicon").href = b.logo;
      $("favicon").type = "image/png";
    }
  }).catch(() => {});
  try {
    const s = await (await fetch("/api/session")).json();
    show(s.signedIn, s.user);
  } catch { show(false); }
}

$("toggle").addEventListener("click", () => {
  const f = document.forms.login.password;
  const reveal = f.type === "password";
  f.type = reveal ? "text" : "password";
  $("toggle").textContent = reveal ? "Ẩn" : "Hiện";
  $("toggle").setAttribute("aria-label", reveal ? "Ẩn mật khẩu" : "Hiện mật khẩu");
});

$("login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.currentTarget);
  const err = $("error");
  err.hidden = true;
  $("submit").disabled = true;
  $("submit").textContent = "Đang đăng nhập…";
  try {
    const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: f.get("username"), password: f.get("password") }) });
    if (r.ok) { document.forms.login.reset(); const s = await (await fetch("/api/session")).json(); show(s.signedIn, s.user); return; }
    const j = await r.json().catch(() => ({}));
    err.textContent = (j.error === "locked" && j.message) || messages[j.error] || messages.unavailable;
    err.hidden = false;
  } catch {
    err.textContent = messages.unavailable;
    err.hidden = false;
  } finally {
    $("submit").disabled = false;
    $("submit").textContent = "Đăng nhập";
  }
});

$("logout").addEventListener("click", async () => {
  $("logout").disabled = true;
  await fetch("/api/logout", { method: "POST" }).catch(() => {});
  $("logout").disabled = false;
  show(false);
});

boot();
