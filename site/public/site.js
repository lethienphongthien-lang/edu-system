"use strict";

const themeToggle = document.getElementById("themeToggle");
themeToggle?.addEventListener("click", () => {
  const root = document.documentElement;
  const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
  root.setAttribute("data-theme", next);
  try { localStorage.setItem("theme", next); } catch (e) {}
});

for (const consolePanel of document.querySelectorAll("[data-demo]")) {
  let currentClass = "10A1";
  let hasLoan = false;
  const controls = consolePanel.querySelectorAll("[data-demo-action]");
  const put = (selector, value) => { consolePanel.querySelector(selector).textContent = value; };
  const nextClass = () => currentClass === "10A1" ? "10A2" : "10A1";

  function render(message) {
    put("[data-demo-class]", currentClass);
    put("[data-demo-chapter]", currentClass);
    put("[data-demo-reader]", currentClass);
    put("[data-demo-active]", (hasLoan ? 10 : 9) + " phiếu");
    put("[data-demo-loan]", hasLoan ? "Đang mượn 1 bản sao" : "Chưa có phiếu đang mượn của bạn đọc");
    put("[data-move-label]", "Chuyển sang " + nextClass());
    put("[data-loan-label]", hasLoan ? "Nhận trả sách" : "Lập phiếu mượn");
    put("[data-loan-hint]", hasLoan ? "Đưa bản sao trở lại kho" : "Mượn một bản sao từ kho");
    put("[data-demo-status]", message);
  }

  for (const button of controls) {
    button.disabled = false;
    button.addEventListener("click", () => {
      switch (button.dataset.demoAction) {
        case "move":
          currentClass = nextClass();
          render("Đã chuyển sang " + currentClass + ". Cổng Đoàn và Thư viện cùng nhận lớp mới.");
          break;
        case "checkout":
          hasLoan = !hasLoan;
          render(hasLoan ? "Đã lập phiếu mượn. Dashboard ghi nhận 10 phiếu đang mở." : "Đã nhận trả. Dashboard còn 9 phiếu đang mở.");
          break;
        case "reset":
          currentClass = "10A1";
          hasLoan = false;
          render("Đã đặt lại dữ liệu. Hồ sơ mẫu đang ở lớp 10A1.");
          break;
      }
    });
  }
}

const viewer = document.querySelector("#image-viewer");
if (viewer && typeof viewer.showModal === "function") {
  const image = viewer.querySelector("img");
  const title = viewer.querySelector("strong");
  let opener;
  for (const link of document.querySelectorAll("[data-zoom]")) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      image.src = link.href;
      image.alt = link.dataset.imageAlt;
      title.textContent = "Giao diện " + link.dataset.imageTitle;
      viewer.showModal();
    });
  }
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("close", () => opener?.focus());
}
