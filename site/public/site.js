"use strict";

const themeToggle = document.getElementById("themeToggle");
if (themeToggle) {
  const root = document.documentElement;
  const syncTheme = () => {
    const dark = root.dataset.theme === "dark";
    themeToggle.setAttribute("aria-pressed", String(dark));
    document.querySelector('meta[name="theme-color"]').content = dark ? "#0b1b2b" : "#f7faff";
  };
  syncTheme();
  themeToggle.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
    syncTheme();
  });
}

const search = document.querySelector("#site-search");
const openSearch = document.querySelector(".nav-search");
if (search && openSearch && typeof search.showModal === "function") {
  const field = search.querySelector("input");
  const empty = search.querySelector(".search-empty");
  const normalize = (value) => value.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
  const entries = [...search.querySelectorAll("li")].map((item) => [item, normalize(item.textContent)]);
  const filterSearch = () => {
    const words = normalize(field.value.trim()).split(/\s+/);
    let hasResults = false;
    for (const [item, label] of entries) {
      item.hidden = !words.every((word) => label.includes(word));
      if (!item.hidden) hasResults = true;
    }
    empty.hidden = hasResults;
  };

  openSearch.hidden = false;
  openSearch.addEventListener("click", () => {
    field.value = "";
    filterSearch();
    search.showModal();
  });
  field.addEventListener("input", filterSearch);
  field.addEventListener("keydown", (event) => {
    if (event.key === "Enter") search.querySelector("li:not([hidden]) a")?.click();
  });
  search.addEventListener("click", (event) => {
    if (event.target.closest("a")) search.close();
  });
}

const viewer = document.querySelector("#image-viewer");
if (viewer && typeof viewer.showModal === "function") {
  const image = viewer.querySelector("img");
  const title = viewer.querySelector("strong");
  let opener;
  image.addEventListener("load", () => { viewer.dataset.shape = image.naturalHeight > image.naturalWidth ? "portrait" : "wide"; });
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
