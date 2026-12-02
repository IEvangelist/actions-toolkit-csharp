#!/usr/bin/env -S dotnet --
#:sdk ActionsToolkit.Sdk

using ActionsToolkit.Exec;

// Draft release notes from conventional commits since the last tag.
// Check out with `fetch-depth: 0` so tags and history are available.
var context = GitHubApi.Context;
var (owner, repo) = context.Repo;

var lastTag = await Exec.GetOutputAsync(
    "git",
    ["describe", "--tags", "--abbrev=0"],
    new ExecOptions { IgnoreReturnCode = true, Silent = true });

// No tag yet means the whole history.
var range = lastTag.ExitCode is 0
    ? $"{lastTag.Stdout.Trim()}..HEAD"
    : "HEAD";

var log = await Exec.GetOutputAsync(
    "git",
    ["log", range, "--no-merges", "--pretty=format:%h %s"]);

var commits = log.Stdout.Split('\n', StringSplitOptions.RemoveEmptyEntries);

string Section(string title, string type)
{
    var items = commits
        .Select(line => (Sha: line[..line.IndexOf(' ')], Subject: line[(line.IndexOf(' ') + 1)..]))
        .Where(commit => commit.Subject.StartsWith($"{type}:"))
        .Select(commit =>
            $"- {commit.Subject[(type.Length + 1)..].Trim()} " +
            $"([{commit.Sha}]({context.ServerUrl}/{owner}/{repo}/commit/{commit.Sha}))");

    return items.Any() ? $"### {title}\n\n{string.Join('\n', items)}\n\n" : "";
}

var notes = Section("Features", "feat")
    + Section("Fixes", "fix")
    + Section("Performance", "perf");

await Core.SetOutputAsync("notes", notes);

await Core.Summary
    .AddMarkdownHeading($"Release notes for {range}")
    .AddNewLine()
    .AddRawMarkdown(notes)
    .WriteAsync();
