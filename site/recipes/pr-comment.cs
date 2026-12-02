#!/usr/bin/env -S dotnet --
#:sdk ActionsToolkit.Sdk

using GitHub.Repos.Item.Item.Issues.Item.Comments;

// On pull_request: comment with every file this change touches.
// Needs `pull-requests: write` and GITHUB_TOKEN in the step's env.
var context = GitHubApi.Context;
var (owner, repo, number) = context.Issue;

var github = GitHubApi.CreateClient(Environment.GetEnvironmentVariable("GITHUB_TOKEN")!);
var files = await github.Repos[owner][repo].Pulls[(int)number].Files.GetAsync() ?? [];

var rows = files
    .OrderByDescending(file => file.Changes)
    .Select(file => $"| `{file.Filename}` | +{file.Additions} | -{file.Deletions} |");

var body = $"""
    ### {files.Count} files changed by @{context.Actor}

    | File | Added | Removed |
    | --- | ---: | ---: |
    {string.Join('\n', rows)}
    """;

await github.Repos[owner][repo].Issues[(int)number].Comments
    .PostAsync(new CommentsPostRequestBody { Body = body });
