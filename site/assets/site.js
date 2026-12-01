document.documentElement.classList.add("js");

const copyText = async (text, button) => {
  const label = button.querySelector("span");
  const icon = button.querySelector("i");
  const previous = label?.textContent;
  let copied = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    copied = false;
    const code = (button.dataset.copyTarget ? document.querySelector(button.dataset.copyTarget) : button.closest(".code"))?.querySelector("pre code");
    if (code) getSelection().selectAllChildren(code);
  }
  button.classList.toggle("copied", copied);
  if (label) label.textContent = copied ? "Copied" : "Selected, press Ctrl+C";
  if (copied) icon?.classList.replace("ph-copy", "ph-check");
  setTimeout(() => {
    button.classList.remove("copied");
    if (label) label.textContent = previous;
    icon?.classList.replace("ph-check", "ph-copy");
  }, copied ? 1600 : 3200);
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

const tryRoot = document.getElementById("try");
if (tryRoot) {
  const form = tryRoot.querySelector(".repo-form");
  const repoInput = form.querySelector("#repo");
  const branchInput = form.querySelector("#branch");
  const error = form.querySelector("#repo-error");
  const actionsLink = document.getElementById("actions-link");
  const actionsHelp = document.getElementById("actions-help");
  const steps = [...tryRoot.querySelectorAll(".step")];
  const workflow = () => `${document.querySelector("#quick-start pre code").innerText.trimEnd()}\n`;

  // Accepts owner/name, a pasted github.com URL, or a .git clone URL.
  const parseRepo = value => {
    const match = value.trim()
      .replace(/^https?:\/\/github\.com\//i, "")
      .replace(/\.git$|\/$/g, "")
      .match(/^([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9._-]{1,100})(?:\/.*)?$/);
    return match ? `${match[1]}/${match[2]}` : null;
  };

  const setStep = done => {
    steps.forEach((step, index) => {
      step.classList.toggle("is-done", index < done);
      step.classList.toggle("is-current", index === done);
    });
    localStorage.setItem("try-step", String(done));
  };

  const syncActions = () => {
    const repo = parseRepo(repoInput.value);
    if (repo) {
      actionsLink.href = `https://github.com/${repo}/actions/workflows/hello.yml`;
      actionsLink.removeAttribute("aria-disabled");
      actionsHelp.hidden = true;
    } else {
      actionsLink.href = "#run";
      actionsLink.setAttribute("aria-disabled", "true");
      actionsHelp.hidden = false;
    }
    return repo;
  };

  const showError = show => {
    error.hidden = !show;
    repoInput.setAttribute("aria-invalid", String(show));
  };

  repoInput.value = localStorage.getItem("try-repo") ?? "";
  branchInput.value = localStorage.getItem("try-branch") || "main";
  syncActions();
  setStep(Math.min(Number(localStorage.getItem("try-step")) || 0, steps.length));

  repoInput.addEventListener("input", () => {
    if (!error.hidden && parseRepo(repoInput.value)) showError(false);
    syncActions();
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    const repo = parseRepo(repoInput.value);
    if (!repo) {
      showError(true);
      repoInput.focus();
      return;
    }
    showError(false);
    const branch = branchInput.value.trim() || "main";
    repoInput.value = repo;
    localStorage.setItem("try-repo", repo);
    localStorage.setItem("try-branch", branch);
    const url = `https://github.com/${repo}/new/${encodeURIComponent(branch)}` +
      `?filename=${encodeURIComponent(".github/workflows/hello.yml")}&value=${encodeURIComponent(workflow())}`;
    window.open(url, "_blank", "noopener");
    setStep(Math.max(1, Number(localStorage.getItem("try-step")) || 0));
  });

  actionsLink.addEventListener("click", () => setStep(steps.length));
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
