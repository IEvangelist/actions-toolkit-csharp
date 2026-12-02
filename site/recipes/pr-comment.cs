#!/usr/bin/env -S dotnet --
#:sdk ActionsToolkit.Sdk

using GitHub.Repos.Item.Item.Issues.Item.Comments;

// On pull_request: comment with every file this change touches.
// Needs `pull-requests: write` and GITHUB_TOKEN in the step's env.
var baseRef = Environment.GetEnvironmentVariable("GITHUB_BASE_REF");

await Exec.RunAsync("git", ["fetch", "--depth=1", "origin", baseRef!]);

var diff = await Exec.GetOutputAsync(
    "git",
    ["diff", "--name-status", $"origin/{baseRef}...HEAD"]);

var rows = diff.Stdout
    .Split('\n', StringSplitOptions.RemoveEmptyEntries)
    .Select(line => line.Split('\t'))
    .Select(parts => $"| {parts[0]} | `{parts[^1]}` |");

var body = $"""
    ### Files changed

    | Status | File |
    | --- | --- |
    {string.Join('\n', rows)}
    """;

var (owner, repo, number) = GitHubApi.Context.Issue;
var github = GitHubApi.CreateClient(Environment.GetEnvironmentVariable("GITHUB_TOKEN")!);

await github.Repos[owner][repo].Issues[(int)number].Comments
    .PostAsync(new CommentsPostRequestBody { Body = body });
