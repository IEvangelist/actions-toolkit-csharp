document.documentElement.classList.add("js");

// Code lines are block spans; join them so copied text keeps its line breaks.
const codeText = code => {
  const lines = code.querySelectorAll(":scope > .ln");
  return lines.length ? [...lines].map(line => line.textContent).join("\n") : code.textContent;
};

// Resolves which code block a copy button refers to: its own panel or an explicit target.
const copySource = button => {
  const scope = button.dataset.copyTarget ? document.querySelector(button.dataset.copyTarget) : button.closest(".code");
  return scope?.querySelector("pre code");
};

const copyText = async (text, button) => {
  const label = button.querySelector("span");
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
  setTimeout(() => {
    button.classList.remove("copied");
    if (label) label.textContent = previous;
  }, copied ? 1600 : 3200);
};

document.addEventListener("click", event => {
  const button = event.target.closest(".copy, [data-copy-target]");
  if (!button) return;
  const code = copySource(button);
  if (code) copyText(codeText(code), button);
});

const themeButton = document.getElementById("theme");
const isDark = () => document.documentElement.dataset.theme
  ? document.documentElement.dataset.theme === "dark"
  : matchMedia("(prefers-color-scheme: dark)").matches;
themeButton.addEventListener("click", () => {
  const next = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
});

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
  list.forEach(tab => tab.addEventListener("click", event => {
    select(tab, false);
    tabs.dispatchEvent(new CustomEvent("tabselect", { detail: { tab, user: event.isTrusted } }));
  }));
  tabs.querySelector('[role="tablist"]').addEventListener("keydown", event => {
    const index = list.indexOf(document.activeElement);
    if (index < 0) return;
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    if (event.key in keys) {
      event.preventDefault();
      const tab = list[(index + keys[event.key] + list.length) % list.length];
      select(tab, true);
      tabs.dispatchEvent(new CustomEvent("tabselect", { detail: { tab, user: true } }));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const tab = list[event.key === "Home" ? 0 : list.length - 1];
      select(tab, true);
      tabs.dispatchEvent(new CustomEvent("tabselect", { detail: { tab, user: true } }));
    }
  });
  select(list.find(tab => tab.getAttribute("aria-selected") === "true") ?? list[0], false);
}

// A tiny client for GitHub's public REST API, made for anonymous use (60 requests an hour per IP). Responses are kept
// with their ETag, and a repeat request sends If-None-Match: a 304 answer costs nothing against the limit. Once the
// limit is spent, it stops calling until GitHub's reset time instead of failing request after request.
const github = (() => {
  const prefix = "gh:";
  const resetKey = "gh:reset";
  class RateLimited extends Error {
    constructor(reset) {
      super("GitHub API rate limit reached");
      this.reset = reset;
    }
  }
  const limitedUntil = () => {
    const reset = Number(localStorage.getItem(resetKey)) || 0;
    return reset * 1000 > Date.now() ? new Date(reset * 1000) : null;
  };
  const read = key => {
    try {
      return JSON.parse(sessionStorage.getItem(prefix + key) ?? "null");
    } catch {
      return null;
    }
  };
  const write = (key, value) => {
    try {
      sessionStorage.setItem(prefix + key, JSON.stringify(value));
    } catch {
      // Storage full or unavailable: the request still worked, it just will not be reused.
    }
  };

  const get = async (path, { signal } = {}) => {
    const until = limitedUntil();
    const cached = read(path);
    if (until) {
      if (cached) return cached.data;
      throw new RateLimited(until);
    }
    const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    if (cached?.etag) headers["If-None-Match"] = cached.etag;
    const response = await fetch(`https://api.github.com${path}`, { headers, signal });
    if (response.status === 304 && cached) return cached.data;
    if ((response.status === 403 || response.status === 429) && response.headers.get("x-ratelimit-remaining") === "0") {
      localStorage.setItem(resetKey, response.headers.get("x-ratelimit-reset") ?? String(Date.now() / 1000 + 60));
      throw new RateLimited(limitedUntil());
    }
    if (!response.ok) {
      const error = new Error(`GitHub API ${response.status}`);
      error.status = response.status;
      throw error;
    }
    if (response.headers.get("x-ratelimit-remaining") === "0") {
      localStorage.setItem(resetKey, response.headers.get("x-ratelimit-reset") ?? "0");
    }
    const data = await response.json();
    write(path, { etag: response.headers.get("etag"), data });
    return data;
  };

  return { get, RateLimited, limitedUntil };
})();

const tryRoot = document.getElementById("try");
if (tryRoot) {
  const form = tryRoot.querySelector(".repo-form");
  const repoInput = form.querySelector("#repo");
  const list = form.querySelector("#repo-options");
  const status = form.querySelector("#repo-status");
  const branchButton = form.querySelector("#branch");
  const branchValue = branchButton.querySelector(".select-value");
  const branchList = form.querySelector("#branch-options");
  const submit = form.querySelector("button[type=submit]");
  const error = form.querySelector("#repo-error");
  const actionsLink = document.getElementById("actions-link");
  const actionsHelp = document.getElementById("actions-help");
  const steps = [...tryRoot.querySelectorAll(".step")];
  const workflow = () => `${codeText(document.querySelector("#starter-workflow pre code")).trimEnd()}\n`;
  const ownerPattern = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
  const time = date => date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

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

  const setStatus = (message, ok = false) => {
    status.innerHTML = message;
    status.classList.toggle("is-ok", ok);
  };

  const showError = show => {
    error.hidden = !show;
    repoInput.setAttribute("aria-invalid", String(show));
  };

  const syncActions = repo => {
    if (repo) {
      actionsLink.href = `https://github.com/${repo}/actions/workflows/hello.yml`;
      actionsLink.removeAttribute("aria-disabled");
      actionsHelp.hidden = true;
    } else {
      actionsLink.href = "#run";
      actionsLink.setAttribute("aria-disabled", "true");
      actionsHelp.hidden = false;
    }
  };

  // Suggestions ----------------------------------------------------------------------------------------------------
  let owner = null;
  let ownerLoad = Promise.resolve();
  let repos = [];
  let options = [];
  let active = -1;
  let controller = null;
  let debounce = 0;

  const escapeHtml = text => text.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  const highlight = (name, query) => {
    const at = query ? name.toLowerCase().indexOf(query.toLowerCase()) : -1;
    return at < 0 ? escapeHtml(name)
      : `${escapeHtml(name.slice(0, at))}<mark>${escapeHtml(name.slice(at, at + query.length))}</mark>${escapeHtml(name.slice(at + query.length))}`;
  };

  const close = () => {
    list.hidden = true;
    repoInput.setAttribute("aria-expanded", "false");
    repoInput.removeAttribute("aria-activedescendant");
    active = -1;
  };

  const setActive = index => {
    active = index;
    [...list.children].forEach((item, i) => item.setAttribute("aria-selected", String(i === index)));
    const item = list.children[index];
    if (item) {
      repoInput.setAttribute("aria-activedescendant", item.id);
      item.scrollIntoView({ block: "nearest" });
    } else {
      repoInput.removeAttribute("aria-activedescendant");
    }
  };

  const render = query => {
    const q = query.toLowerCase();
    options = repos
      .filter(repo => repo.name.toLowerCase().includes(q))
      .sort((a, b) => Number(!a.name.toLowerCase().startsWith(q)) - Number(!b.name.toLowerCase().startsWith(q)))
      .slice(0, 8);
    list.innerHTML = options.map((repo, i) => `<li role="option" id="repo-option-${i}" aria-selected="false">
      <span class="combo-name">${escapeHtml(repo.owner.login)}/${highlight(repo.name, query)}</span>
      ${repo.description ? `<span class="combo-desc">${escapeHtml(repo.description)}</span>` : ""}</li>`).join("");
    // Once the input names a repository exactly, there is nothing left to suggest.
    const settled = options.some(repo => repo.name.toLowerCase() === q);
    const open = options.length > 0 && !settled && document.activeElement === repoInput;
    list.hidden = !open;
    repoInput.setAttribute("aria-expanded", String(open));
    if (open) setActive(0);
  };

  // Concurrent keystrokes share one request per owner.
  const loadOwner = name => {
    if (owner !== name) ownerLoad = fetchOwner(name);
    return ownerLoad;
  };
  const fetchOwner = async name => {
    owner = name;
    repos = [];
    controller?.abort();
    controller = new AbortController();
    setStatus("");
    repoInput.closest(".combo").classList.add("is-busy");
    repoInput.setAttribute("aria-busy", "true");
    try {
      const data = await github.get(`/users/${encodeURIComponent(name)}/repos?per_page=100&sort=pushed`, { signal: controller.signal });
      if (owner !== name) return;
      repos = data.filter(repo => !repo.archived);
      setStatus(repos.length ? "" : `No public repositories for ${escapeHtml(name)}.`);
    } catch (problem) {
      if (problem.name === "AbortError" || owner !== name) return;
      owner = null;
      setStatus(problem instanceof github.RateLimited
        ? `Suggestions pause until ${time(problem.reset)} (GitHub's limit for anonymous requests). Type the full name.`
        : problem.status === 404 ? `No GitHub user or organization named ${escapeHtml(name)}.` : "Suggestions are unavailable. Type the full name.");
    } finally {
      // Only the latest owner lookup clears the spinner; an aborted one hands it over to its replacement.
      if (owner === name || owner === null) {
        repoInput.closest(".combo").classList.remove("is-busy");
        repoInput.removeAttribute("aria-busy");
      }
    }
  };

  // Branches: a select-only combobox, the default branch first ----------------------------------------------------
  const icon = name => document.getElementById("branch-icons")?.content.querySelector(`.icon-${name}`)?.outerHTML ?? "";
  let branchFor = null;
  let branches = [];
  let branch = "";
  let branchActive = -1;

  const branchPop = form.querySelector("#branch-pop");
  const branchFilter = form.querySelector("#branch-filter");
  let shown = [];
  const branchOptions = () => branchList.querySelectorAll('[role="option"]');

  const closeBranches = () => {
    branchPop.hidden = true;
    branchPop.style.width = "";
    branchButton.setAttribute("aria-expanded", "false");
    branchFilter.removeAttribute("aria-activedescendant");
  };
  const markBranch = index => {
    branchActive = index;
    branchOptions().forEach((item, i) => item.setAttribute("aria-selected", String(i === index)));
    const item = branchOptions()[index];
    if (item) {
      branchFilter.setAttribute("aria-activedescendant", item.id);
      item.scrollIntoView({ block: "nearest" });
    } else branchFilter.removeAttribute("aria-activedescendant");
  };
  const pickBranch = name => {
    branch = name;
    branchValue.textContent = name;
    branchOptions().forEach(item => item.setAttribute("aria-checked", String(item.dataset.value === name)));
  };
  // Shows the branches whose names contain the filter text, with the match highlighted, keeping the recency order.
  const branchClear = branchPop.querySelector(".combo-clear");
  const renderBranches = () => {
    const query = branchFilter.value.trim().toLowerCase();
    branchClear.hidden = !branchFilter.value;
    shown = query ? branches.filter(name => name.toLowerCase().includes(query)) : branches;
    const label = name => {
      const at = query ? name.toLowerCase().indexOf(query) : -1;
      return at < 0 ? escapeHtml(name)
        : `${escapeHtml(name.slice(0, at))}<mark>${escapeHtml(name.slice(at, at + query.length))}</mark>${escapeHtml(name.slice(at + query.length))}`;
    };
    branchList.innerHTML = shown.length
      ? shown.map((name, i) => `<li role="option" class="branch-option" id="branch-option-${i}" data-value="${escapeHtml(name)}" aria-selected="false" aria-checked="${name === branch}">
      ${icon("git-branch")}<span class="combo-name">${label(name)}</span>${name === branches[0] ? '<span class="branch-default">default</span>' : ""}</li>`).join("")
      : `<li class="combo-empty" role="presentation">No branches match <code>${escapeHtml(branchFilter.value.trim())}</code></li>`;
    markBranch(shown.length ? Math.max(0, shown.indexOf(branch)) : -1);
  };
  const fitBranches = () => {
    // Up to the right edge of the page's content column, so it may overlap the neighboring column but never the viewport.
    const edge = (branchButton.closest(".wrap") ?? document.documentElement).getBoundingClientRect().right;
    const room = Math.min(edge, document.documentElement.clientWidth - 16) - branchButton.getBoundingClientRect().left;
    branchPop.style.setProperty("--list-max", `${Math.max(room, branchButton.offsetWidth)}px`);
  };
  addEventListener("resize", () => {
    if (branchPop.hidden) return;
    branchPop.style.width = "";
    fitBranches();
  });
  const openBranches = (seed = "") => {
    if (branchButton.disabled || !branches.length) return;
    fitBranches();
    branchFilter.value = seed;
    branchFilter.parentElement.hidden = branches.length < 2;
    // Size to every branch first, then hold that width so the popup doesn't jump around while filtering.
    branchFilter.value = "";
    renderBranches();
    branchPop.hidden = false;
    branchPop.style.width = `${branchPop.offsetWidth}px`;
    branchFilter.value = seed;
    if (seed) renderBranches();
    branchButton.setAttribute("aria-expanded", "true");
    (branches.length < 2 ? branchButton : branchFilter).focus();
  };
  const chooseBranch = name => {
    pickBranch(name);
    closeBranches();
    branchButton.focus();
  };

  const setBranches = (names, preferred, note) => {
    branches = names;
    const saved = localStorage.getItem("try-branch");
    branch = names.includes(saved) && branchFor === localStorage.getItem("try-repo") ? saved : preferred;
    branchValue.textContent = branch;
    branchButton.disabled = false;
    submit.disabled = false;
    if (note) setStatus(note);
  };
  const loadBranches = async repo => {
    if (branchFor === repo) return;
    branchFor = repo;
    const known = repos.find(r => r.full_name.toLowerCase() === repo.toLowerCase());
    let fallback = known?.default_branch ?? "main";
    branchButton.disabled = true;
    branchValue.textContent = "Loading branches…";
    try {
      const info = known ?? await github.get(`/repos/${repo}`);
      if (branchFor !== repo) return;
      fallback = info.default_branch;
      // Branches carry no dates, so recent activity comes from the repository's event feed (pushes and branch
      // creations, up to 90 days back) in one more request. Without it, branches keep GitHub's order.
      const [list, events] = await Promise.all([
        github.get(`/repos/${repo}/branches?per_page=100`),
        github.get(`/repos/${repo}/events?per_page=100`).catch(() => []),
      ]);
      if (branchFor !== repo) return;
      const active = new Map();
      for (const event of events) {
        const name = event.type === "PushEvent" ? event.payload?.ref?.replace(/^refs\/heads\//, "")
          : event.type === "CreateEvent" && event.payload?.ref_type === "branch" ? event.payload.ref : null;
        const at = Date.parse(event.created_at);
        if (name && !(active.get(name) >= at)) active.set(name, at);
      }
      const others = list.map(b => b.name).filter(name => name !== fallback)
        .sort((a, b) => (active.get(b) ?? 0) - (active.get(a) ?? 0));
      setBranches([fallback, ...others], fallback);
      setStatus("");
    } catch (problem) {
      if (branchFor !== repo) return;
      setBranches([fallback], fallback, problem instanceof github.RateLimited
        ? `Branches pause until ${time(problem.reset)} (GitHub's anonymous limit). Using <code>${escapeHtml(fallback)}</code>.`
        : problem.status === 404
          ? `Can't see ${escapeHtml(repo)} publicly. If it's private, GitHub will open it for you; using <code>${escapeHtml(fallback)}</code>.`
          : `Couldn't list branches. Using <code>${escapeHtml(fallback)}</code>.`);
    }
  };

  const resetBranches = () => {
    branchFor = null;
    branches = [];
    branch = "";
    branchList.innerHTML = "";
    branchValue.textContent = "Choose a repository first";
    branchButton.disabled = true;
    submit.disabled = true;
    closeBranches();
  };

  const branchCombo = branchButton.closest(".combo");
  branchButton.addEventListener("click", () => (branchPop.hidden ? openBranches() : closeBranches()));
  branchCombo.addEventListener("focusout", event => {
    if (!branchCombo.contains(event.relatedTarget)) setTimeout(() => branchCombo.contains(document.activeElement) || closeBranches(), 150);
  });
  branchButton.addEventListener("keydown", event => {
    if (!branchPop.hidden) {
      if (event.key === "Escape") { event.preventDefault(); closeBranches(); }
      return;
    }
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      openBranches();
    } else if (event.key.length === 1 && /\S/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typing on the closed picker opens it already filtered by what was typed.
      event.preventDefault();
      openBranches(event.key);
    }
  });
  branchFilter.addEventListener("input", renderBranches);
  branchClear.addEventListener("pointerdown", event => event.preventDefault());
  branchClear.addEventListener("click", () => {
    branchFilter.value = "";
    renderBranches();
    branchFilter.focus();
  });
  branchFilter.addEventListener("keydown", event => {
    if (["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      if (shown.length) markBranch((branchActive + (event.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (shown[branchActive]) chooseBranch(shown[branchActive]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (branchFilter.value) { branchFilter.value = ""; renderBranches(); }
      else { closeBranches(); branchButton.focus(); }
    } else if (event.key === "Tab") closeBranches();
  });
  branchList.addEventListener("pointerdown", event => event.preventDefault());
  branchList.addEventListener("click", event => {
    const item = event.target.closest('[role="option"]');
    if (item) chooseBranch(item.dataset.value);
  });

  // Typing ---------------------------------------------------------------------------------------------------------
  const update = () => {
    const value = repoInput.value.trim();
    const slash = value.indexOf("/");
    const repo = parseRepo(value);
    syncActions(repo);
    if (!error.hidden && repo) showError(false);
    if (slash < 0) {
      owner = null;
      repos = [];
      close();
      resetBranches();
      setStatus("");
      return;
    }
    const name = value.slice(0, slash);
    if (!ownerPattern.test(name)) {
      close();
      return;
    }
    const query = value.slice(slash + 1);
    clearTimeout(debounce);
    debounce = setTimeout(async () => {
      await loadOwner(name);
      render(query);
      const exact = repos.some(r => r.name.toLowerCase() === query.toLowerCase());
      // Branches load for an exact match here; a pick, leaving the field, or a full name pasted in covers the rest.
      if (repo && exact) loadBranches(repo);
      else if (branchFor && branchFor.toLowerCase() !== (repo ?? "").toLowerCase()) resetBranches();
    }, 250);
  };

  const choose = index => {
    const repo = options[index];
    if (!repo) return;
    repoInput.value = repo.full_name;
    close();
    update();
    loadBranches(repo.full_name);
  };

  repoInput.addEventListener("input", update);
  repoInput.addEventListener("focus", () => update());
  repoInput.addEventListener("blur", () => setTimeout(() => {
    close();
    const repo = parseRepo(repoInput.value);
    if (repo) loadBranches(repo);
  }, 150));
  repoInput.addEventListener("keydown", event => {
    if (list.hidden) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((active + step + options.length) % options.length);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      choose(active);
    } else if (event.key === "Tab" && active >= 0 && repoInput.value !== options[active].full_name) {
      choose(active);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  });
  list.addEventListener("pointerdown", event => event.preventDefault());
  list.addEventListener("click", event => {
    const item = event.target.closest('[role="option"]');
    if (item) choose([...list.children].indexOf(item));
  });

  // Restore ---------------------------------------------------------------------------------------------------------
  repoInput.value = localStorage.getItem("try-repo") ?? "";
  resetBranches();
  const restored = parseRepo(repoInput.value);
  syncActions(restored);
  if (restored) loadBranches(restored);
  setStep(Math.min(Number(localStorage.getItem("try-step")) || 0, steps.length));

  form.addEventListener("submit", event => {
    event.preventDefault();
    const repo = parseRepo(repoInput.value);
    if (!repo) {
      showError(true);
      repoInput.focus();
      return;
    }
    showError(false);
    repoInput.value = repo;
    localStorage.setItem("try-repo", repo);
    localStorage.setItem("try-branch", branch || "main");
    const url = `https://github.com/${repo}/new/${encodeURIComponent(branch || "main")}` +
      `?filename=${encodeURIComponent(".github/workflows/hello.yml")}&value=${encodeURIComponent(workflow())}`;
    window.open(url, "_blank", "noopener");
    setStep(Math.max(1, Number(localStorage.getItem("try-step")) || 0));
  });

  actionsLink.addEventListener("click", event => {
    // Until a repository is known the link goes nowhere: no stray tab, no false progress.
    if (actionsLink.getAttribute("aria-disabled") === "true") {
      event.preventDefault();
      repoInput.focus();
      return;
    }
    setStep(steps.length);
  });
}
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const ease = "cubic-bezier(0.16, 1, 0.3, 1)";
// One knob for the hero's pace: every wait and animation in its story is scaled by it (the timer is --slide-time).
const tempo = 1.5;

// The hero's story is held while the hero is scrolled out of view or the browser tab is hidden. While held, waits stop counting, typing stops
// between characters, and running animations freeze where they are; releasing every reason resumes in place.
const hold = {
  reasons: new Set(),
  waiters: [],
  animations: new Set(),
  get on() { return this.reasons.size > 0; },
  gate() {
    return this.on ? new Promise(resolve => this.waiters.push(resolve)) : Promise.resolve();
  },
  track(animation) {
    this.animations.add(animation);
    animation.finished.finally(() => this.animations.delete(animation)).catch(() => {});
    if (this.on) animation.pause();
    return animation;
  },
  set(reason, on) {
    const was = this.on;
    on ? this.reasons.add(reason) : this.reasons.delete(reason);
    if (was === this.on) return;
    for (const animation of this.animations) this.on ? animation.pause() : animation.play();
    if (!this.on) this.waiters.splice(0).forEach(resolve => resolve());
  },
};
const wait = async ms => {
  for (let left = ms; left > 0; left -= 50) {
    await hold.gate();
    await new Promise(resolve => setTimeout(resolve, Math.min(50, left) * tempo));
  }
};
const animate = (element, keyframes, options) => hold.track(element.animate(keyframes, {
  ...options,
  duration: (options.duration ?? 0) * tempo,
  delay: (options.delay ?? 0) * tempo,
}));

// Each hero example run plays like a real one: spinner, streamed output, status, then the summary.
// Markup ships in its finished state, so content stays visible if this never runs.
const createReplay = runResult => {
  if (!("animate" in Element.prototype)) return () => Promise.resolve();
  const status = runResult.querySelector(".run-status");
  const line = runResult.querySelector(".log-line");
  const summary = runResult.querySelector(".run-summary");
  let playing = [];
  let generation = 0;

  const play = (element, keyframes, options) => {
    const animation = animate(element, keyframes, { fill: "both", ...options });
    playing.push(animation);
    return animation.finished;
  };

  // instant: show the finished run without playing it.
  return async ({ instant = false } = {}) => {
    const current = ++generation;
    playing.forEach(animation => animation.cancel());
    playing = [];
    status.classList.remove("is-running");
    if (instant) return;
    const still = () => current === generation;
    const hidden = [{ opacity: 0 }, { opacity: 0 }];

    status.classList.add("is-running");
    play(line, hidden, { duration: 1 });
    play(summary, hidden, { duration: 1 });

    try {
      await wait(reduceMotion.matches ? 300 : 700);
      if (!still()) return;
      if (reduceMotion.matches) {
        status.classList.remove("is-running");
        play(line, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        await play(summary, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        return;
      }

      await play(line, [{ opacity: 1, clipPath: "inset(0 100% 0 0)" }, { opacity: 1, clipPath: "inset(0 0 0 0)" }], { duration: 320, easing: "steps(14, end)" });
      if (!still()) return;
      status.classList.remove("is-running");
      play(status, [{ transform: "scale(0.6)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }], { duration: 320, easing: ease, fill: "none" });
      await play(summary, [
        { opacity: 0, clipPath: "inset(0 0 100% 0)", transform: "translateY(-4px)" },
        { opacity: 1, clipPath: "inset(0 0 0 0)", transform: "none" },
      ], { duration: 520, delay: 100, easing: ease });
    } catch {
      // Interrupted by a newer run; it owns the state.
    }
  };
};

const replays = new Map();
for (const runResult of document.querySelectorAll(".run-result")) {
  const replay = createReplay(runResult);
  replays.set(runResult, replay);
  runResult.querySelector(".run-replay")?.addEventListener("click", () => replay());
}

// Folds and unfolds collapsed code: the lines shrink away while the summary bar grows in, and back.
const foldEase = "cubic-bezier(0.65, 0, 0.35, 1)";
// user: a reader's own click, which plays at once and is never held by the hero's pause.
const setFolded = async (details, folded, { instant = false, user = false } = {}) => {
  const run = (element, keyframes, options) => user ? element.animate(keyframes, options) : animate(element, keyframes, options);
  const body = details.querySelector(".collapse-body");
  const summary = details.querySelector("summary");
  details.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
  if (instant || !body || reduceMotion.matches || !("animate" in Element.prototype)) {
    details.open = !folded;
    return;
  }
  if (folded) {
    const height = body.offsetHeight;
    const summaryHeight = summary.offsetHeight;
    const shrink = run(body,
      [{ height: `${height}px`, opacity: 1, filter: "blur(0)" }, { height: "0px", opacity: 0, filter: "blur(2px)" }],
      { duration: 700, easing: foldEase }).finished;
    // The automatic fold slides the bar in; a reader's own click already has it on screen.
    const grow = user ? Promise.resolve() : run(summary,
      [{ height: "0px", opacity: 0, marginBlock: "0px" }, { height: `${summaryHeight}px`, opacity: 1 }],
      { duration: 700, easing: foldEase }).finished;
    await Promise.all([shrink, grow]).catch(() => {});
    details.open = false;
  } else {
    details.open = true;
    const height = body.scrollHeight;
    await run(body, [{ height: "0px", opacity: 0 }, { height: `${height}px`, opacity: 1 }], { duration: 550, easing: foldEase })
      .finished.catch(() => {});
  }
};
for (const details of document.querySelectorAll(".code-collapse")) {
  details.querySelector("summary").addEventListener("click", event => {
    event.preventDefault();
    setFolded(details, details.open, { user: true });
  });
}

// The hero cycles through its examples. Each one types its workflow, folds the YAML before the C# step, and tells
// the story beside it: committed, triggered, then the run. Only then does the tab's progress bar start timing it.
// Hovering, focusing or scrolling away pauses the timer; the pause button holds everything; choosing an example
// yourself stops the cycle. Reduced motion never cycles or types.
const carousel = document.querySelector("[data-carousel]");
if (carousel) {
  const tabs = [...carousel.querySelectorAll('[role="tab"]')];
  const toggle = carousel.querySelector(".hero-animate");
  // The Animate switch: off (the default) shows every example finished, with no typing, folding motion or cycling.
  // Turning it on is remembered; reduced motion keeps it off.
  const stored = localStorage.getItem("hero-animate");
  let animating = stored === "1" && !reduceMotion.matches;
  const panelOf = tab => document.getElementById(tab.getAttribute("aria-controls"));
  const pauses = new Set();
  const pause = (reason, paused) => {
    paused ? pauses.add(reason) : pauses.delete(reason);
    carousel.classList.toggle("is-paused", pauses.size > 0);
  };

  // Reveals each line left to right in character steps, up to the end of its text.
  const typeIn = async (figure, still) => {
    const lines = [...figure.querySelectorAll(".ln")];
    const range = document.createRange();
    lines.forEach(line => line.classList.remove("is-typed"));
    figure.classList.add("is-typing");
    for (const line of lines) {
      await hold.gate();
      if (!still()) return false;
      line.classList.add("is-typed");
      const chars = line.textContent.trim().length;
      if (!chars) {
        await wait(20);
        continue;
      }
      range.selectNodeContents(line);
      const end = Math.max(0, line.getBoundingClientRect().right - range.getBoundingClientRect().right);
      await animate(line,
        [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: `inset(0 ${end}px 0 0)` }],
        { duration: Math.min(160, 20 + chars * 3), easing: `steps(${Math.min(chars, 30)}, end)` },
      ).finished.catch(() => {});
    }
    figure.classList.remove("is-typing");
    return still();
  };

  // Examples whose story has played to the end; choosing one again shows it finished instead of replaying.
  const played = new Set();
  let generation = 0;
  const show = async (tab, { user = false } = {}) => {
    const current = ++generation;
    const still = () => current === generation;
    const panel = panelOf(tab);
    const figure = panel.querySelector(".code");
    const details = figure.querySelector(".code-collapse");
    const run = panel.querySelector(".run-result");
    const events = ["commit", "trigger", "steps", "run"].map(name => panel.querySelector(`.tl-event[data-event="${name}"]`));
    const [committed, triggered, stepping, running] = events;
    const jobSteps = [...panel.querySelectorAll(".tl-step")];
    const setStep = (step, state) => {
      step.classList.toggle("is-queued", state === "queued");
      step.classList.toggle("is-running", state === "running");
    };
    const pop = step => animate(step.querySelector(".step-status"),
      [{ transform: "scale(0.6)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }],
      { duration: 320, easing: ease }).finished.catch(() => {});
    const reveal = event => {
      if (!event) return Promise.resolve();
      event.classList.remove("is-pending");
      return animate(event,
        [{ opacity: 0, transform: "translateY(10px) scale(0.98)" }, { opacity: 1, transform: "none" }],
        { duration: 450, easing: ease }).finished.catch(() => {});
    };
    carousel.classList.remove("is-ready");

    // Held, reduced motion, or a reader returning to an example they have seen: show it finished, folded, with its
    // whole story.
    const finished = !animating || reduceMotion.matches || (user && played.has(panel.id));
    if (finished) {
      panel.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
      figure.classList.remove("is-typing");
      events.forEach(event => event?.classList.remove("is-pending"));
      jobSteps.forEach(step => setStep(step, "done"));
      run.classList.remove("is-pending");
      if (details) setFolded(details, true, { instant: true });
      await replays.get(run)?.({ instant: !animating || played.has(panel.id) });
      if (still()) carousel.classList.add("is-ready");
      return;
    }

    events.forEach(event => event?.classList.add("is-pending"));
    jobSteps.forEach(step => setStep(step, "queued"));
    run.classList.add("is-pending");
    if (details) setFolded(details, false, { instant: true });
    if (!await typeIn(figure, still)) return;
    await reveal(committed);
    // Give readers a moment with the whole workflow before folding the scaffolding away.
    await wait(2000);
    if (!still()) return;
    if (details) await setFolded(details, true);
    if (!still()) return;
    await reveal(triggered);
    await wait(600);
    if (!still()) return;
    // The job's steps run in order: setup steps tick off, then the C# step runs while its output plays beside it.
    await reveal(stepping);
    const csharpStep = jobSteps.at(-1);
    for (const step of jobSteps.slice(0, -1)) {
      setStep(step, "running");
      await wait(500);
      if (!still()) return;
      setStep(step, "done");
      pop(step);
    }
    if (csharpStep) setStep(csharpStep, "running");
    await wait(500);
    if (!still()) return;
    await reveal(running);
    run.classList.remove("is-pending");
    await replays.get(run)?.();
    if (!still()) return;
    if (csharpStep) {
      setStep(csharpStep, "done");
      pop(csharpStep);
    }
    played.add(panel.id);
    carousel.classList.add("is-ready");
  };

  const current = () => tabs.find(tab => tab.getAttribute("aria-selected") === "true") ?? tabs[0];
  const setAnimating = on => {
    animating = on;
    localStorage.setItem("hero-animate", on ? "1" : "0");
    toggle.setAttribute("aria-checked", String(on));
    carousel.classList.toggle("is-autoplay", on);
  };
  toggle.addEventListener("click", () => {
    setAnimating(!animating);
    played.clear();
    show(current());
  });
  setAnimating(animating);
  toggle.hidden = reduceMotion.matches;
  carousel.addEventListener("tabselect", event => {
    if (event.detail.user) carousel.classList.remove("is-autoplay");
    show(event.detail.tab, { user: event.detail.user });
  });
  carousel.addEventListener("animationend", event => {
    if (!event.target.classList.contains("tab-progress") || !carousel.classList.contains("is-autoplay")) return;
    const index = tabs.findIndex(tab => tab.getAttribute("aria-selected") === "true");
    tabs[(index + 1) % tabs.length].click();
  });
  carousel.addEventListener("pointerenter", () => pause("hover", true));
  carousel.addEventListener("pointerleave", () => pause("hover", false));
  carousel.addEventListener("focusin", event => {
    if (event.target !== toggle) pause("focus", true);
  });
  carousel.addEventListener("focusout", event => {
    if (!carousel.contains(event.relatedTarget)) pause("focus", false);
  });
  document.addEventListener("visibilitychange", () => {
    pause("hidden", document.hidden);
    hold.set("hidden", document.hidden);
  });
  new IntersectionObserver(([entry]) => {
    pause("offscreen", !entry.isIntersecting);
    hold.set("offscreen", !entry.isIntersecting);
  }, { threshold: 0.25 }).observe(carousel);

  setTimeout(() => show(current()), animating ? 400 : 0);
}
// Numbered notes and their marked lines (step outputs, and the run section's workflow) light each other up on hover or
// focus, in either direction.
for (const note of document.querySelectorAll(".handoff-notes [data-mark]")) {
  const line = note.closest(".handoff, .summary-preview")?.querySelector(`.ln[data-mark="${note.dataset.mark}"]`);
  if (!line) continue;
  const toggle = on => () => {
    line.classList.toggle("is-active", on);
    note.classList.toggle("is-active", on);
  };
  for (const target of [note, line]) {
    target.addEventListener("mouseenter", toggle(true));
    target.addEventListener("mouseleave", toggle(false));
  }
  note.addEventListener("focusin", toggle(true));
  note.addEventListener("focusout", toggle(false));
}
// Popovers anchor to their button and track it while open: above it, flipping below when the header is in the way.
for (const button of document.querySelectorAll("[popovertarget].primer, [popovertarget].module-chip")) {
  const pop = document.getElementById(button.getAttribute("popovertarget"));
  const place = () => {
    const anchor = button.getBoundingClientRect();
    const width = pop.offsetWidth;
    const height = pop.offsetHeight;
    const left = Math.min(Math.max(16, anchor.left), innerWidth - width - 16);
    const below = anchor.bottom + 8;
    pop.style.left = `${left}px`;
    const above = anchor.top - height - 8;
    // Above the button, unless the sticky header would cover it.
    pop.style.top = `${above < 72 ? below : above}px`;
  };
  pop.addEventListener("toggle", event => {
    const open = event.newState === "open";
    button.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", String(open));
    if (open) {
      place();
      addEventListener("scroll", place, { passive: true });
      addEventListener("resize", place);
    } else {
      removeEventListener("scroll", place);
      removeEventListener("resize", place);
    }
  });
}
// Primers and module chips also open on hover with a mouse, and close when the pointer leaves both button and popover
// (so it can move into the popover to follow a link). A click, tap, Enter or Space pins it open until Escape, a click
// outside, or another activation of the button; that is all touch and keyboard need.
for (const chip of document.querySelectorAll(".primer, .module-chip")) {
  const pop = document.getElementById(chip.getAttribute("popovertarget"));
  let pinned = false;
  let timer = 0;
  const isOpen = () => pop.matches(":popover-open");
  const show = () => {
    clearTimeout(timer);
    if (!isOpen()) pop.showPopover();
  };
  const hide = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!pinned && isOpen() && !pop.matches(":hover") && !chip.matches(":hover")) pop.hidePopover();
    }, 150);
  };
  chip.addEventListener("pointerenter", event => event.pointerType === "mouse" && show());
  chip.addEventListener("pointerleave", event => event.pointerType === "mouse" && hide());
  pop.addEventListener("pointerenter", () => clearTimeout(timer));
  pop.addEventListener("pointerleave", event => event.pointerType === "mouse" && hide());
  chip.addEventListener("click", event => {
    // Already open from hovering: the click pins it instead of toggling it shut.
    if (isOpen() && !pinned) event.preventDefault();
    pinned = !(isOpen() && pinned);
  });
  pop.addEventListener("toggle", event => {
    if (event.newState === "closed") pinned = false;
  });
}
// Shareable sections: a section heading is a link to itself. Clicking it puts the section in the address bar and copies
// the full link. The header's share button uses the system share sheet where there is one (phones, some desktops),
// otherwise it copies the link to whichever section is in view.
const toast = document.getElementById("toast");
let toastTimer = 0;
const say = message => {
  toast.textContent = message;
  toast.hidden = false;
  toast.classList.remove("is-out");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add("is-out");
    toastTimer = setTimeout(() => (toast.hidden = true), 250);
  }, 1800);
};
const linkTo = hash => `${location.origin}${location.pathname}${hash}`;
const copyLink = async url => {
  try {
    await navigator.clipboard.writeText(url);
    say("Link copied");
  } catch {
    say("Link is in the address bar");
  }
};
for (const anchor of document.querySelectorAll("h2 .anchor")) {
  anchor.addEventListener("click", event => {
    event.preventDefault();
    const hash = anchor.getAttribute("href");
    history.replaceState(null, "", hash);
    copyLink(linkTo(hash));
  });
}
const currentSection = () => {
  let hash = "";
  for (const section of document.querySelectorAll("main section[id]")) {
    if (section.getBoundingClientRect().top < innerHeight * 0.35) hash = `#${section.id}`;
  }
  return hash === "#top" ? "" : hash;
};
document.getElementById("share")?.addEventListener("click", async () => {
  const url = linkTo(currentSection());
  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url });
      return;
    } catch (problem) {
      if (problem.name === "AbortError") return;
    }
  }
  copyLink(url);
});

// Tooltips replace native titles: [data-tip] is the text, [data-tip-meta] an optional second line (a path, a package).
// Hover (after a short delay, instant while moving between tips) or keyboard focus shows it above the element, so it is
// never under the pointer; it flips below near the header and stays inside the viewport. Escape, scrolling, a press, or
// leaving hides it. While shown, the element is described by it for assistive technology.
{
  const tip = document.getElementById("tip");
  const tipTitle = tip.querySelector(".tip-title");
  const tipMeta = tip.querySelector(".tip-meta");
  // Any title that slips in later becomes a tip too, so the native one never shows.
  for (const el of document.querySelectorAll("body [title]:not(svg *)")) {
    el.dataset.tip ??= el.title;
    el.removeAttribute("title");
  }
  let target = null;
  let timer = 0;
  let warmUntil = 0;
  const text = el => el.id === "theme"
    ? `Switch to ${isDark() ? "light" : "dark"} theme`
    : el.dataset.tip;
  const place = () => {
    const anchor = target.getBoundingClientRect();
    const width = tip.offsetWidth;
    const height = tip.offsetHeight;
    const left = Math.min(Math.max(8, anchor.left + anchor.width / 2 - width / 2), innerWidth - width - 8);
    const above = anchor.top - height - 8;
    const below = anchor.bottom + 8;
    // Above the sticky header counts as no room.
    const top = above < 72 && anchor.top > 64 ? below : above < 8 ? below : above;
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    tip.classList.toggle("is-below", top === below);
  };
  const show = el => {
    clearTimeout(timer);
    target = el;
    tipTitle.textContent = text(el);
    tipMeta.textContent = el.dataset.tipMeta ?? "";
    tipMeta.hidden = !el.dataset.tipMeta;
    tip.hidden = false;
    place();
    el.setAttribute("aria-describedby", [el.getAttribute("aria-describedby"), "tip"].filter(Boolean).join(" "));
  };
  const hide = () => {
    clearTimeout(timer);
    if (!target) return;
    const rest = (target.getAttribute("aria-describedby") ?? "").split(" ").filter(id => id && id !== "tip");
    if (rest.length) target.setAttribute("aria-describedby", rest.join(" "));
    else target.removeAttribute("aria-describedby");
    target = null;
    tip.hidden = true;
    warmUntil = Date.now() + 400;
  };
  document.addEventListener("pointerover", event => {
    if (event.pointerType !== "mouse") return;
    const el = event.target.closest("[data-tip]");
    if (!el || el === target) return;
    clearTimeout(timer);
    if (target) hide();
    timer = setTimeout(() => show(el), Date.now() < warmUntil ? 0 : 350);
  });
  document.addEventListener("pointerout", event => {
    const el = event.target.closest("[data-tip]");
    if (!el || el.contains(event.relatedTarget)) return;
    clearTimeout(timer);
    if (el === target) hide();
  });
  document.addEventListener("focusin", event => {
    const el = event.target.closest("[data-tip]");
    if (el && el.matches(":focus-visible")) show(el);
  });
  document.addEventListener("focusout", event => {
    if (event.target.closest("[data-tip]") === target) hide();
  });
  document.addEventListener("pointerdown", hide);
  document.addEventListener("keydown", event => event.key === "Escape" && hide());
  addEventListener("scroll", hide, { passive: true });
  addEventListener("resize", hide);
}
