#!/usr/bin/env -S dotnet --
#:sdk ActionsToolkit.Sdk

using ActionsToolkit.Core.Markdown;

// Publish the app and fail the build if it outgrows its size budget.
var budgetMb = double.TryParse(Core.GetInput("budget-mb"), out var mb) ? mb : 30;

await Exec.RunAsync("dotnet", ["publish", "src/App", "-c", "Release", "-o", "publish"]);

var files = Directory.GetFiles("publish", "*", SearchOption.AllDirectories)
    .Select(path => new FileInfo(path))
    .OrderByDescending(file => file.Length)
    .ToList();

var sizeMb = files.Sum(file => file.Length) / 1_048_576.0;
var overBudget = sizeMb > budgetMb;

await Core.Summary
    .AddMarkdownHeading($"{GitHubApi.Context.Ref} publishes {sizeMb:F1} MB of {budgetMb} MB")
    .AddNewLine()
    .AddAlert(
        overBudget ? "Over budget. Start with the largest files." : "Within budget.",
        overBudget ? AlertType.Warning : AlertType.Tip)
    .AddMarkdownList(files.Take(5).Select(file => $"`{file.Name}` {file.Length / 1024:N0} KB"))
    .WriteAsync();

await Core.SetOutputAsync("size-mb", Math.Round(sizeMb, 1));

// The summary is already written, so a failed run still explains itself.
if (overBudget)
{
    Core.SetFailed($"Publish output is {sizeMb:F1} MB, over the {budgetMb} MB budget.");
}
