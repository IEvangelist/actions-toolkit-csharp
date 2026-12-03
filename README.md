<!-- https://socialify.git.ci/IEvangelist/actions-toolkit-csharp?description=1&font=Rokkitt&language=1&name=1&owner=1&pattern=Plus&theme=Dark -->

![actions-toolkit-csharp](https://socialify.git.ci/IEvangelist/actions-toolkit-csharp/image?description=1&font=Rokkitt&language=1&name=1&owner=1&pattern=Plus&theme=Dark)

# GitHub Actions Workflow .NET SDK

[![build-and-test](https://github.com/IEvangelist/actions-toolkit-csharp/actions/workflows/build-and-test.yml/badge.svg)](https://github.com/IEvangelist/actions-toolkit-csharp/actions/workflows/build-and-test.yml)
[![code analysis](https://github.com/IEvangelist/actions-toolkit-csharp/actions/workflows/codeql-analysis.yml/badge.svg)](https://github.com/IEvangelist/actions-toolkit-csharp/actions/workflows/codeql-analysis.yml)
[![publish nuget](https://github.com/IEvangelist/actions-toolkit-csharp/actions/workflows/publish.yml/badge.svg)](https://github.com/IEvangelist/actions-toolkit-csharp/actions/workflows/publish.yml)
[![NuGet](https://img.shields.io/nuget/v/ActionsToolkit.Core.svg?style=flat)](https://www.nuget.org/packages/ActionsToolkit.Core) <!-- ALL-CONTRIBUTORS-BADGE:START - Do not remove or modify this section -->
[![All Contributors](https://img.shields.io/badge/all_contributors-4-orange.svg?style=flat-square)](#contributors-)
<!-- ALL-CONTRIBUTORS-BADGE:END -->

The .NET equivalent of the official GitHub [actions/toolkit](https://github.com/actions/toolkit) repository, and is currently a work in progress. While there isn't currently 100% feature complete compatibility between these two repositories, that is the eventual goal.

> [!NOTE]
> Package IDs moved from `GitHub.Actions.*` to `ActionsToolkit.*` ([#5][issue-5]). Starting with
> **11.0.0**, `ActionsToolkit.*` versions track the .NET major version they target. All ten upstream
> `@actions/toolkit` packages, plus `ActionsToolkit.Scripting` and `ActionsToolkit.Sdk`, release together
> under one version. Native AOT correctness is verified per package via dedicated `tests/<pkg>.Aot.Tests` projects.

[issue-5]: https://github.com/IEvangelist/actions-toolkit-csharp/issues/5

## File-based C# Actions

Install the .NET SDK with `actions/setup-dotnet`, then write a step's C# inline with
`shell: dotnet run --file {0}`, or run a checked-in file with `dotnet run --file app.cs`.
Our MSBuild SDK supplies all ten toolkit libraries and clean module imports:

```yaml
- uses: actions/setup-dotnet@v6
  with:
    dotnet-version: 11.0.x
- shell: dotnet run --file {0}
  run: |
    #:sdk ActionsToolkit.Sdk@11.0.0

    var name = GitHubApi.Context.Actor;
    Core.Info($"Hello, {name}!");
    await Core.SetOutputAsync("greeting", $"Hello, {name}!");
```

To try unreleased changes from this checkout, run `pwsh ./eng/Stage-SdkShowcase.ps1`, then
`cd .showcase`; its generated `global.json` pins the exact locally packed version.

The [13 independent showcase workflows](samples/ActionsToolkit.Sdk.Sample/README.md)
demonstrate inline scripts, C#-to-C# step outputs, summaries, verified files,
typed clients, caching, native AOT, and provenance. The optional
[native .NET Docker action](actions/run-csharp/README.md) provides the runner
runtime environment for credential-dependent operations on Linux. It does not
replace cross-platform host execution or reuse a host-installed SDK.

## Blog

[🔗 Hello from the GitHub Actions: Core .NET SDK](https://davidpine.net/blog/github-actions-sdk)

## GitHub Actions .NET Toolkit

The GitHub Actions .NET ToolKit provides a set of packages to make creating actions easier.

## Packages

:heavy_check_mark: [`ActionsToolkit.Core`](src/ActionsToolkit.Core)

Provides functions for inputs, outputs, results, logging, secrets and variables. Read more [here](src/ActionsToolkit.Core)

```
dotnet add package ActionsToolkit.Core
```

For more information, see [📦 ActionsToolkit.Core](https://www.nuget.org/packages/ActionsToolkit.Core).

:ice_cream: [`ActionsToolkit.Glob`](src/ActionsToolkit.Glob)

Provides functions to search for files matching glob patterns. Read more [here](src/ActionsToolkit.Glob)

```
dotnet add package ActionsToolkit.Glob
```

For more information, see [📦 ActionsToolkit.Glob](https://www.nuget.org/packages/ActionsToolkit.Glob).

:pencil2: [`ActionsToolkit.IO`](src/ActionsToolkit.IO)

Provides disk i/o functions like cp, mv, rmRF, which etc. Read more [here](src/ActionsToolkit.IO)

```bash
dotnet add package ActionsToolkit.IO
```

For more information, see [📦 ActionsToolkit.IO](https://www.nuget.org/packages/ActionsToolkit.IO).

:rocket: [`ActionsToolkit.Exec`](src/ActionsToolkit.Exec)

Provides functions to exec command-line tools and process their output. Read more [here](src/ActionsToolkit.Exec)

```bash
dotnet add package ActionsToolkit.Exec
```

For more information, see [📦 ActionsToolkit.Exec](https://www.nuget.org/packages/ActionsToolkit.Exec).

:octocat: [`ActionsToolkit.Octokit`](src/ActionsToolkit.Octokit)

Provides an Octokit client hydrated with the context that the current action is being run in. Read more [here](src/ActionsToolkit.Octokit)

```bash
dotnet add package ActionsToolkit.Octokit
```

For more information, see [📦 ActionsToolkit.Octokit](https://www.nuget.org/packages/ActionsToolkit.Octokit).

:package: [`ActionsToolkit.ToolCache`](src/ActionsToolkit.ToolCache)

Provides functions for downloading, extracting, and caching tools (such as language runtimes) on the runner — the .NET equivalent of `@actions/tool-cache`. Read more [here](src/ActionsToolkit.ToolCache).

```bash
dotnet add package ActionsToolkit.ToolCache
```

For more information, see [📦 ActionsToolkit.ToolCache](https://www.nuget.org/packages/ActionsToolkit.ToolCache).

:lock: [`ActionsToolkit.Attest`](src/ActionsToolkit.Attest)

Provides functions for generating signed artifact attestations — Sigstore keyless signing of in-toto statements (including SLSA-style provenance) and persistence to GitHub's attestations REST endpoint. Read more [here](src/ActionsToolkit.Attest).

```bash
dotnet add package ActionsToolkit.Attest
```

For more information, see [📦 ActionsToolkit.Attest](https://www.nuget.org/packages/ActionsToolkit.Attest).

:floppy_disk: [`ActionsToolkit.Cache`](src/ActionsToolkit.Cache)

Provides functions for saving and restoring caches against the GitHub Actions cache service — the .NET equivalent of `@actions/cache`. Tar+zstd archive pipeline (managed via `System.Formats.Tar` + `ZstdSharp.Port`), Twirp+signed-URL transport for the V2 cache backend, and AOT-clean source-gen JSON. Read more [here](src/ActionsToolkit.Cache).

```bash
dotnet add package ActionsToolkit.Cache
```

For more information, see [📦 ActionsToolkit.Cache](https://www.nuget.org/packages/ActionsToolkit.Cache).

## Contributors ✨

Thanks goes to these wonderful people ([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="http://www.chethusk.com"><img src="https://avatars.githubusercontent.com/u/573979?v=4?s=100" width="100px;" alt="Chet Husk"/><br /><sub><b>Chet Husk</b></sub></a><br /><a href="https://github.com/IEvangelist/actions-toolkit-csharp/commits?author=baronfel" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/js6pak"><img src="https://avatars.githubusercontent.com/u/35262707?v=4?s=100" width="100px;" alt="js6pak"/><br /><sub><b>js6pak</b></sub></a><br /><a href="https://github.com/IEvangelist/actions-toolkit-csharp/commits?author=js6pak" title="Code">💻</a> <a href="https://github.com/IEvangelist/actions-toolkit-csharp/commits?author=js6pak" title="Tests">⚠️</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://david.gardiner.net.au"><img src="https://avatars.githubusercontent.com/u/384747?v=4?s=100" width="100px;" alt="David Gardiner"/><br /><sub><b>David Gardiner</b></sub></a><br /><a href="https://github.com/IEvangelist/actions-toolkit-csharp/commits?author=flcdrg" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://thnetii.td.org.uit.no/"><img src="https://avatars.githubusercontent.com/u/8759693?v=4?s=100" width="100px;" alt="Fredrik Høisæther Rasch"/><br /><sub><b>Fredrik Høisæther Rasch</b></sub></a><br /><a href="https://github.com/IEvangelist/actions-toolkit-csharp/commits?author=fredrikhr" title="Code">💻</a> <a href="#ideas-fredrikhr" title="Ideas, Planning, & Feedback">🤔</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification. Contributions of any kind welcome!
