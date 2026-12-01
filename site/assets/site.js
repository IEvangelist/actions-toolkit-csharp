document.documentElement.classList.add("js");

// Resolves which code block a copy button refers to: its own panel, an explicit target, or the visible hero workflow.
const copySource = button => {
  if (button.hasAttribute("data-copy-active"))
    return document.querySelector(".mode-panel:not([hidden]) [data-workflow] pre code");
  const scope = button.dataset.copyTarget ? document.querySelector(button.dataset.copyTarget) : button.closest(".code");
  return scope?.querySelector("pre code");
};

const copyText = async (text, button) => {
  const label = button.querySelector("span");
  const icon = button.querySelector("i");
  const previous = label?.textContent;
  let copied = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    copied = false;
    const code = copySource(button);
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
  const button = event.target.closest(".copy, [data-copy-target], [data-copy-active]");
  if (!button) return;
  const code = copySource(button);
  if (code) copyText(code.textContent, button);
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
  const workflow = () => `${document.querySelector("#quick-start pre code").textContent.trimEnd()}\n`;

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

// The hero's example run plays like a real one: spinner, streamed output, check, then the summary.
// Markup ships in its finished state, so content stays visible if this never runs.
const runResult = document.querySelector(".run-result");
const replay = (() => {
  if (!runResult || !("animate" in Element.prototype)) return () => {};
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const status = runResult.querySelector(".run-status");
  const line = runResult.querySelector(".log-line");
  const summary = runResult.querySelector(".run-summary");
  const ease = "cubic-bezier(0.16, 1, 0.3, 1)";
  let playing = [];
  let generation = 0;

  const setStatus = running => {
    status.classList.toggle("is-running", running);
    status.classList.toggle("ph-circle-notch", running);
    status.classList.toggle("ph-check-circle", !running);
  };

  const play = (element, keyframes, options) => {
    const animation = element.animate(keyframes, { fill: "both", ...options });
    playing.push(animation);
    return animation.finished;
  };

  return async () => {
    const current = ++generation;
    playing.forEach(animation => animation.cancel());
    playing = [];
    const still = () => current === generation;
    const hidden = [{ opacity: 0 }, { opacity: 0 }];

    setStatus(true);
    play(line, hidden, { duration: 1 });
    play(summary, hidden, { duration: 1 });

    try {
      await new Promise(resolve => setTimeout(resolve, reduce.matches ? 300 : 700));
      if (!still()) return;
      if (reduce.matches) {
        setStatus(false);
        play(line, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        play(summary, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        return;
      }

      await play(line, [{ opacity: 1, clipPath: "inset(0 100% 0 0)" }, { opacity: 1, clipPath: "inset(0 0 0 0)" }], { duration: 320, easing: "steps(14, end)" });
      if (!still()) return;
      setStatus(false);
      play(status, [{ transform: "scale(0.6)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }], { duration: 320, easing: ease, fill: "none" });
      await play(summary, [
        { opacity: 0, clipPath: "inset(0 0 100% 0)", transform: "translateY(-4px)" },
        { opacity: 1, clipPath: "inset(0 0 0 0)", transform: "none" },
      ], { duration: 520, delay: 100, easing: ease });
    } catch {
      // Interrupted by a newer run; it owns the state.
    }
  };
})();
runResult?.querySelector(".run-replay")?.addEventListener("click", replay);

// Hero mode switch: inline step vs. checked-in C# file. The choice persists and replays the example run.
const modeSwitch = document.querySelector(".mode-switch");
if (modeSwitch) {
  const tabs = [...modeSwitch.querySelectorAll('[role="tab"]')];
  const stepLabel = document.querySelector(".run-step");
  const select = (tab, { focus = false, animate = true } = {}) => {
    for (const other of tabs) {
      const selected = other === tab;
      other.setAttribute("aria-selected", String(selected));
      other.tabIndex = selected ? 0 : -1;
      document.getElementById(other.getAttribute("aria-controls")).hidden = !selected;
    }
    if (stepLabel) stepLabel.textContent = stepLabel.dataset[tab.dataset.mode];
    localStorage.setItem("hero-mode", tab.dataset.mode);
    if (focus) tab.focus();
    if (animate) replay();
  };
  tabs.forEach(tab => tab.addEventListener("click", () => {
    if (tab.getAttribute("aria-selected") !== "true") select(tab);
  }));
  modeSwitch.addEventListener("keydown", event => {
    const index = tabs.indexOf(document.activeElement);
    if (index < 0 || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1
      : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    select(tabs[next], { focus: true });
  });
  const saved = tabs.find(tab => tab.dataset.mode === localStorage.getItem("hero-mode"));
  select(saved ?? tabs[0], { animate: false });
}
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setTimeout(replay, 600);