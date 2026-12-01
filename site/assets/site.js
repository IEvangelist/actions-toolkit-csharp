document.documentElement.classList.add("js");

const copyText = async (text, button) => {
  await navigator.clipboard.writeText(text);
  const label = button.querySelector("span");
  const icon = button.querySelector("i");
  const previous = label?.textContent;
  button.classList.add("copied");
  if (label) label.textContent = "Copied";
  icon?.classList.replace("ph-copy", "ph-check");
  setTimeout(() => {
    button.classList.remove("copied");
    if (label) label.textContent = previous;
    icon?.classList.replace("ph-check", "ph-copy");
  }, 1600);
};

document.addEventListener("click", event => {
  const button = event.target.closest(".copy, [data-copy-target]");
  if (!button) return;
  const scope = button.dataset.copyTarget
    ? document.querySelector(button.dataset.copyTarget)
    : button.closest(".code");
  const code = scope?.querySelector("pre code");
  if (code) copyText(code.innerText, button);
});

const themeButton = document.getElementById("theme");
const isDark = () => document.documentElement.dataset.theme
  ? document.documentElement.dataset.theme === "dark"
  : matchMedia("(prefers-color-scheme: dark)").matches;
const syncThemeIcon = () => {
  themeButton.querySelector("i").className = `ph ${isDark() ? "ph-sun" : "ph-moon"}`;
};
themeButton.addEventListener("click", () => {
  const next = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
  syncThemeIcon();
});
syncThemeIcon();

for (const tabs of document.querySelectorAll("[data-tabs]")) {
  const list = [...tabs.querySelectorAll('[role="tab"]')];
  const select = (tab, focus) => {
    for (const other of list) {
      const selected = other === tab;
      other.setAttribute("aria-selected", String(selected));
      other.tabIndex = selected ? 0 : -1;
      document.getElementById(other.getAttribute("aria-controls")).hidden = !selected;
    }
    if (focus) tab.focus();
  };
  list.forEach(tab => tab.addEventListener("click", () => select(tab, false)));
  tabs.querySelector('[role="tablist"]').addEventListener("keydown", event => {
    const index = list.indexOf(document.activeElement);
    if (index < 0) return;
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    if (event.key in keys) {
      event.preventDefault();
      select(list[(index + keys[event.key] + list.length) % list.length], true);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      select(list[event.key === "Home" ? 0 : list.length - 1], true);
    }
  });
  select(list.find(tab => tab.getAttribute("aria-selected") === "true") ?? list[0], false);
}

const revealed = document.querySelectorAll(".section .wrap > *");
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.add("in");
      observer.unobserve(entry.target);
    }
  }
}, { rootMargin: "0px 0px -10% 0px" });
revealed.forEach(element => {
  element.classList.add("reveal");
  observer.observe(element);
});
