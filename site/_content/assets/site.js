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

const tryRoot = document.getElementById("try");
if (tryRoot) {
  const form = tryRoot.querySelector(".repo-form");
  const repoInput = form.querySelector("#repo");
  const branchInput = form.querySelector("#branch");
  const error = form.querySelector("#repo-error");
  const actionsLink = document.getElementById("actions-link");
  const actionsHelp = document.getElementById("actions-help");
  const steps = [...tryRoot.querySelectorAll(".step")];
  const workflow = () => `${codeText(document.querySelector("#starter-workflow pre code")).trimEnd()}\n`;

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
// Handoff notes and their numbered lines light each other up on hover or focus, in either direction.
for (const note of document.querySelectorAll(".handoff-notes [data-mark]")) {
  const line = note.closest(".handoff")?.querySelector(`.ln[data-mark="${note.dataset.mark}"]`);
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
// Primer popovers open just below their button (flipping above when there is no room) and track it while open.
for (const button of document.querySelectorAll("[popovertarget].primer")) {
  const pop = document.getElementById(button.getAttribute("popovertarget"));
  const place = () => {
    const anchor = button.getBoundingClientRect();
    const width = pop.offsetWidth;
    const height = pop.offsetHeight;
    const left = Math.min(Math.max(16, anchor.left), innerWidth - width - 16);
    const below = anchor.bottom + 8;
    pop.style.left = `${left}px`;
    pop.style.top = `${below + height > innerHeight - 8 ? anchor.top - height - 8 : below}px`;
  };
  pop.addEventListener("toggle", event => {
    const open = event.newState === "open";
    button.classList.toggle("is-open", open);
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
