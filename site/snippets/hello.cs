#!/usr/bin/env -S dotnet --
#:sdk ActionsToolkit.Sdk

var context = GitHubApi.Context;
var (owner, repo) = context.Repo;

Core.Info($"Hello from C#, {context.Actor}!");

await Core.Summary
    .AddMarkdownHeading("Hello from C#")
    .AddNewLine()
    .AddRawMarkdown($"Run #{context.RunNumber} of `{owner}/{repo}` at `{context.Sha?[..7]}`.", true)
    .WriteAsync();
