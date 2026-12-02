---
name: ActionsToolkit for .NET
description: Write GitHub Actions steps in top-level C#.
colors:
  compiler-violet: "#5b3cc4"
  compiler-violet-night: "#a891ff"
  violet-ink: "#ffffff"
  violet-ink-night: "#120d24"
  paper: "#fafafa"
  surface: "#ffffff"
  surface-sunken: "#f3f3f5"
  hairline: "#e3e3e8"
  ink: "#17171c"
  ink-muted: "#5b5b66"
  code-bed: "#f6f6f8"
  violet-wash: "#f3f0fd"
  violet-wash-border: "#c9bff0"
  violet-wash-ink-muted: "#544d70"
  violet-wash-night: "#14111f"
  violet-wash-border-night: "#3a3256"
  violet-wash-ink-muted-night: "#aaa3c4"
  night: "#0c0c10"
  night-surface: "#14141a"
  night-sunken: "#1a1a21"
  night-hairline: "#2a2a33"
  night-ink: "#ececf1"
  night-ink-muted: "#a0a0ad"
  night-code-bed: "#101015"
  run-success: "#1a7f37"
  run-success-night: "#3fb950"
  run-failure: "#b42318"
  run-failure-night: "#ff8a80"
typography:
  display:
    fontFamily: "Segoe UI Variable Display, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "clamp(2.8rem, 6vw, 5rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Segoe UI Variable Display, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "clamp(1.8rem, 3vw, 2.4rem)"
    fontWeight: 650
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 650
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  lede:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 400
    lineHeight: 1.6
  small:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 400
    lineHeight: 1.5
  summary-heading:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "1.4rem"
    fontWeight: 600
    lineHeight: 1.25
  icon:
    fontSize: "1.25rem"
    lineHeight: 1
  label:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "0.85rem"
    fontWeight: 600
    lineHeight: 1.4
  code:
    fontFamily: "Cascadia Code, JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.95rem"
    fontWeight: 400
    lineHeight: 1.6
    fontFeature: "\"calt\" 0, \"liga\" 0"
rounded:
  inline: "5px"
  control: "8px"
  panel: "12px"
  step: "50%"
spacing:
  xs: "0.5rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "2rem"
  xl: "4rem"
  section: "6rem"
components:
  button-primary:
    backgroundColor: "{colors.compiler-violet}"
    textColor: "{colors.violet-ink}"
    rounded: "{rounded.control}"
    padding: "0 1.1rem"
    height: "44px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 1.1rem"
    height: "44px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.control}"
    padding: "0 0.85rem"
    height: "44px"
  code-panel:
    backgroundColor: "{colors.code-bed}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.panel}"
    padding: "1rem 1.1rem 1.15rem"
  inline-code:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.ink}"
    rounded: "{rounded.inline}"
    padding: "0.05em 0.35em"
  tab:
    backgroundColor: "transparent"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.control}"
    padding: "0.55rem 0.85rem"
  nav:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-muted}"
    height: "64px"
---

# Design System: ActionsToolkit for .NET

## Overview

**Creative North Star: "The Runner Log"**

The site reads like a good GitHub Actions run: honest, sequential, and terse. Every visual earns its place the way a log line does. Real, copyable code is the main imagery, and the job summary a visitor will see in their own run is the proof. Chrome stays quiet so the code can be read, and the single violet accent marks what to act on next.

Density is moderate. Sections breathe (6rem vertical rhythm) and type does the hierarchy work, while code panels stay full-width and readable. Interactive elements are tactile and confident: they respond to hover and press with visible depth and motion, while static surfaces stay flat. Light and dark themes are equal citizens. The site follows the system setting, and a manual toggle stores an explicit choice.

Motion has one authored moment: the hero's example run plays like a real GitHub run (spinner, log lines streaming in, status check, summary unfolding) and can be replayed from the play button. Everything else is feedback on interaction. Sections do not animate in on scroll.

**Key Characteristics:**
- Code as hero imagery, highlighted at build time, always copyable.
- One accent, Compiler Violet, reserved for action and current state.
- Flat surfaces at rest; depth belongs to code panels and to interaction.
- Real sequence shown honestly (numbered steps, step-to-step flow), never decorative numbering.
- No Node, no client framework: native CSS custom properties and a small vanilla script.

## Colors

A cool zinc neutral world with a single violet signal that echoes C# and .NET without leaning on gradients.

### Primary
- **Compiler Violet**: primary buttons, focus rings, links, the current onboarding step, completed-step checks, flow arrows, and C# keywords in code. In dark mode it lifts to **Compiler Violet Night** so it keeps contrast on near-black. Ink on the accent is `violet-ink` / `violet-ink-night`.

### Neutral
- **Paper / Night**: page background.
- **Surface / Night Surface**: raised bands (alternate sections, figcaptions, inputs, summary card).
- **Surface Sunken / Night Sunken**: inline code chips, hover fills, copy buttons.
- **Hairline / Night Hairline**: every border and divider. One weight (1px) only.
- **Ink / Night Ink**: primary text.
- **Ink Muted / Night Ink Muted**: secondary text, helper text, inactive tabs and nav links.
- **Code Bed / Night Code Bed**: background of code panels and the log preview.

### Semantic
- **Run Success**: only for real success state (the job summary check, the Copied confirmation).
- **Run Failure**: only for validation errors and invalid inputs.
- **Run Warning** (`#9a6700` light / `#d29922` night): only for warning annotations in run previews, mirroring GitHub.

### Violet Wash
- **Violet Wash / Violet Wash Night**: the background of the one region violet owns, the "See it run in your own repo" band where the primary form lives. Inside it, hairlines and secondary text remap to violet-derived values (**Violet Wash Border**, **Violet Wash Ink Muted**) instead of generic grey, so the band reads as one tinted material. Secondary text stays at 7:1 or better in both themes.

### Syntax
Code highlighting uses a fixed token palette defined in `site/assets/site.css` (`--tok-*`): keywords share Compiler Violet, toolkit modules (`Core`, `Exec`, ...) are teal and semibold, types and numbers amber, strings green, `#:` directives rose, comments muted italic.

### Named Rules
**The One Signal Rule.** Compiler Violet is the only accent. Green and red appear only for real run outcomes and validation, never for decoration.

**The One Region Rule.** Violet may own exactly one band of the page, the place where the visitor acts. Headings inside it stay ink; the tint marks the region, violet text still means "act here".

**The Twin Theme Rule.** Every color token has a light and a night value. A component is not done until it has been checked in both themes.

## Typography

**Display Font:** Segoe UI Variable Display (with system-ui fallback)
**Body Font:** Segoe UI Variable Text (with system-ui fallback)
**Mono Font:** Cascadia Code (with JetBrains Mono, ui-monospace fallback)

**Character:** A native, unbranded sans that feels at home next to Windows Terminal and VS Code, paired with the mono most .NET developers already read every day.

### Hierarchy
- **Display**: the single hero headline. Tight tracking, two lines max.
- **Headline**: one per section. A plain statement, never an eyebrow above it.
- **Title**: step names, sub-headings inside sections.
- **Lede**: hero and section lead paragraphs, capped at about 62ch.
- **Body**: running text, capped at 52 to 65ch.
- **Small**: nav links, table cells, flow captions, footer, summary header.
- **Label**: form labels, figcaptions, table headers.
- **Summary Heading**: only inside the job summary preview, mirroring how GitHub renders a summary heading.
- **Icon**: Octicon size in nav buttons, list markers, and flow arrows.
- **Code**: all code, paths, commands, and inputs that take code-like values. Ligatures are off.
- **Footer**: a closing call to action, then a brand column with 8px icon buttons and three Octicon link columns (Learn, Project, Community), then the legal line plus a mono build-metadata strip (SDK version, commit, build date) stamped by Douze from the `sdk_version` and `commit` vars (`--var`/`--env`, e.g. `--env commit=GITHUB_SHA`) and the build time.

### Named Rules
**The Literal Code Rule.** Code ligatures are disabled everywhere (`font-variant-ligatures: none`). `<<` must read as two characters because visitors copy it.

**The Distinct Step Rule.** Adjacent roles differ by at least one clear step: every size comes from the shared scale in `site.css` (`--text-caption` 0.85rem, the floor; `--text-sm` 0.95rem for secondary text and all code; `--text-base` 1rem; `--text-lg` 1.15rem; `--text-xl` 1.4rem; `--text-h2`; `--text-h1`; inline code `--text-code-inline` 0.9em of its text, never below the caption step), always in rem so it follows the reader's browser font size. Never a literal font size, never below the caption step. Weights are role tokens too (`--weight-regular` 400 prose, `--weight-medium` 500 controls, `--weight-semibold` 600 labels and buttons, `--weight-heading` 650 h2/h3 and note titles, `--weight-bold` 700 the headline and emphasis in code). Prose stays within `--measure` (60ch, about 70 characters); headings balance their lines and paragraphs, list items and captions use pretty wrapping; counts and hashes use tabular figures. Headings use 1.3 line height or tighter, never the body's 1.6. Selected state adds weight (600), not just color. Inputs stay at 1rem so mobile browsers do not zoom on focus.

**The No Eyebrow Rule.** Section headlines stand alone. No small uppercase labels above them.

## Layout

A single centered column, `min(1200px, 100% - 3rem)`, with sections separated by 6rem (4rem under 768px). Sections alternate between paper and surface bands with hairline borders to mark rhythm. The page uses no cards for that.

Two-column compositions use asymmetric fractional grids. The hero is the statement alone: headline, lede and CTAs (left) beside a complete 13-line hello-world workflow to copy and commit as is (right, stacked below the CTAs under 1024px), then a footer row under a hairline with the modules the SDK brings in, labeled "`#:sdk ActionsToolkit.Sdk` brings in" so the directive in the hello workflow is clearly the source: each chip opens a primer-style popover above it (flipping below near the header; hover with a mouse, click or tap pins it) with the module's package, one plain sentence, a short, idiomatic, fully highlighted example (arguments on their own lines when a call runs long; rendered by the same highlighter through the block template's `bare` variant), and a link to its README. The examples follow as their own section ("See a workflow run, start to finish."), a carousel of example workflows: each is a 2fr/1fr row of the workflow beside a sticky activity rail: bubbles for the workflow committed to main, the event that triggers it (matching its `on:`), the job's steps (GitHub-style rows; the C# step tagged and described in one plain line), then the run card with its output. Between commit and trigger sits a row naming the wait ("Waits for a pull request", matching the trigger): the rail is dashed the whole way, and halfway down it stops just short of two close dashed bars in the rail's color and dash rhythm, then resumes; the label aligns with the bubbles (time passes); links from the trigger on are solid (one continuous run). Setup steps tick off, the C# step spins while its run plays, then resolves to the run's outcome. Section headings (h2 with a section id) are links to themselves: a link icon appears on hover or focus (dimly always on touch), and a click puts the section in the address bar and copies the full link, confirmed by a small toast. One share icon sits in the header beside the theme toggle: the system share sheet where available, otherwise it copies a link to the section in view. No native `title` tooltips: `data-tip` (and an optional mono `data-tip-meta` line) drives one custom tooltip card that shows on hover (short delay, instant between neighbors) or keyboard focus, sits above its element (below when the header is in the way), stays in the viewport, and describes the element while shown; any stray `title` is converted at load. Texture is quiet and product-tied, always behind content and faded at its edges: a graph-paper dot grid behind the hero's workflow, a fine film grain on the alternate (`section-alt`) bands, and the same dot grid under the footer's call to action (no line grids). On phones (under 768px) code blocks run edge to edge, square-cornered with no side borders. Code blocks never scroll: long lines wrap with a hanging indent (inside their own indentation, plus two characters; Douze `wrap hangingIndent=2`), and copy takes the original text. YAML and C# comments are rare and earn their place (C#: what the SDK does for you, or where a result shows up on GitHub): one short line where the YAML would otherwise surprise (what `shell: dotnet run --file {0}` does, why a token or permission is there, which input a variable feeds), placed inside the C# step in folded heroes so they stay visible. Step outputs pairs a complete, runnable workflow (scaffolding folded) with numbered notes that light up their line in either direction, ending in the second step's example log. Tabs wrap rather than scroll on narrow screens. Onboarding is 5fr/6fr (steps, with a full-width repository combobox that suggests the owner's public repositories after "owner/" and a spinner at its right edge while those load; a custom branch picker below it, disabled until the repository is known, default branch first, its popup sized to the longest branch name (capped at the content column) with a filter field on top (match highlighted, right-aligned X to clear, typing on the closed picker opens it pre-filtered) / the workflow file GitHub opens, its three requirements (least privilege, .NET 11, a pinned toolkit) marked as numbered lines with a compact legend beneath that lights up with them, the step outputs pattern). The primer buttons ("New to GitHub Actions?", "New to C#?") sit right under the lede as the on-ramp, each opening a popover that behaves exactly like the hero's module chips (above the button, hover with a mouse, click/tap/Enter pins) and shares their shape: a title, three short points, one link out. Every popover is a labeled non-modal dialog, its button carries aria-expanded, Escape and outside clicks dismiss it, and external links announce that they open a new tab. The recipe explorer is an underline tab row; each recipe is its C# file beside a sticky column with its description, module chips, the workflow that runs it (its `run:` line marked) and the permissions it needs. The onboarding column shows the actual workflow file GitHub will open.

Below 1024px every grid collapses to one column, the nav links hide, and the tablist becomes a horizontally scrolling row. Below 1024px a recipe stacks: description, chips, C# file, workflow, needs.

The sticky nav is 64px; anchor targets use `scroll-padding-top: 88px`.

## Elevation & Depth

Surfaces are flat at rest and get their structure from hairlines and tonal bands. Depth appears in two places only: lifted code panels and the job summary preview, which carry a soft offset shadow, and interactive controls, which respond to hover and press with color, shadow, and movement.

### Shadow Vocabulary
- **Panel lift** (`0 1px 0 rgb(23 23 28 / 0.04), 0 12px 32px -12px rgb(40 30 90 / 0.14)`; night `0 1px 0 rgb(255 255 255 / 0.03) inset, 0 16px 40px -16px rgb(0 0 0 / 0.6)`): the hero code panel and job summary card.
- **Focus halo** (`0 0 0 3px` accent at 9 to 12% alpha): focused text inputs.

### Named Rules
**The Earned Depth Rule.** A shadow means "this is the artifact" or "this responds to you." Static containers never get one.

**The Press Rule.** Buttons acknowledge a press with `translateY(1px) scale(0.98)` on `:active`. Interactive elements always show a visible response to hover and press.

## Shapes

A three-step radius scale applied by role: **panels** 12px (code panels, summary card, log), **controls** 8px (buttons, inputs, tabs, icon buttons, the brand mark), **inline** 5px (inline code chips). Onboarding step markers are the only circles, apart from the Animate switch: its track is a full pill (9px on an 18px track) and its thumb a circle, because that is what reads as a switch. Borders are 1px hairlines throughout. Accent edges use inset box-shadows (2px), never thick colored borders.

## Components

### Buttons
- **Shape:** gently rounded controls (8px), 44px tall, never wrapping.
- **Primary:** Compiler Violet with violet ink, semibold label, optional leading Octicon.
- **Ghost:** transparent with a hairline border; border darkens on hover.
- **Hover / Press:** primary mixes 12% ink on hover; all buttons press down on `:active`. Disabled links use `aria-disabled` at 45% opacity.

### Code Panel (signature)
- Figure with a caption bar (path or title in mono, optional Source link, Copy button) and a highlighted `pre`.
- The hero is a carousel of three example workflows that differ in trigger and modules as well as outcome: a PR size review (pull_request, GitHubApi, warning), release notes (tag push, Exec, success with an output) and a docs link check (schedule, Glob and Http, failure with error annotations), each beside its example run. The active tab's progress bar times each example; hover or focus pauses its timer; scrolling the hero out of view or hiding the browser tab holds the whole story in place until it is visible again; choosing an example stops it (and an example whose story already played shows finished at once instead of replaying), and reduced motion never cycles. The pace is one `tempo` multiplier in site.js (1.5) plus `--slide-time` (13.5s), about 30s per example. An "Animate" switch ends the tab row: off shows every example finished (folded YAML, C#, the whole activity story) with no typing, motion or cycling; on replays the current example and resumes cycling. It defaults off, remembers being turned on, and is hidden under reduced motion. Reduced motion shows the folded workflow and finished run at once.
- The site is built with [Douze](https://github.com/sebastienros/douze) (`site/douze.yml`). Highlighting happens at build time with TextMate grammars (`site/highlight`: `actions-yaml` embeds C# in `run: |` blocks; both grammars scope SDK module names) and two themes carrying the token palette. Snippets and recipes are real files pulled in with `{% code "recipes/x.cs", title: "...", marks: "a|b", dim: true %}`; the `#:sdk` line is pinned to `vars.sdk_version`. Recipes pair the C# file with the workflow that runs it, its `run:` line marked.
- Copy swaps its icon to a check and its label to "Copied" in Run Success for 1.6s.

### Inputs / Fields
- **Style:** surface background, hairline border, 8px radius, 44px tall, mono text. Label above, helper text below.
- **Focus:** accent border plus focus halo.
- **Error:** Run Failure border and an inline `role="alert"` message that names the expected format.

### Navigation
- Sticky 64px bar, translucent paper with blur, hairline bottom border. Brand mark is a violet "C#" tile. Links are muted and turn to ink on hover. A theme toggle and GitHub icon sit at the far right.

### Onboarding Steps
- Ordered list with 2rem circular markers joined by a 1px hairline. Current step: accent ring and tint. Done step: filled accent with a check. Progress persists in `localStorage`.

### Module Explorer
- Tabs are words on a hairline rule, with roving keyboard focus (arrows, Home, End). The selected tab is bright with a 2px accent underline; nothing is boxed, tinted or lifted. Code panels open with a full-width file header on the code background: the C# logo or a workflow icon and the file name, the copy button layered on the right, and a 2px accent underline across the whole header.

## Do's and Don'ts

### Do:
- **Do** source every snippet from a tested sample or `site/snippets` and render it through the build-time highlighter.
- **Do** use Compiler Violet only for actions, focus, and current state.
- **Do** give every interactive element a visible hover and press response, and gate motion behind `prefers-reduced-motion: no-preference`.
- **Do** verify every change in both light and night themes and at 1024px and 768px breakpoints.
- **Do** use GitHub's Octicons only, vendored as SVG in `site/assets/icons` and inlined at build time with `{{icon name-16}}`. Use the current `mark-github` for GitHub links.

### Don't:
- **Don't** add Node, a JS framework, or client-side syntax highlighting.
- **Don't** use eyebrows, decorative section numbers, gradient text, or glows.
- **Don't** add shadows to static containers or wrap sections in cards.
- **Don't** enable code ligatures.
- **Don't** introduce a second accent color or use green and red decoratively.
- **Don't** imply Microsoft or GitHub authorship through logos, badges, or wording.
