#!/usr/bin/env -S dotnet --
#:sdk ActionsToolkit.Sdk

Core.Info("Hello from C#!");

await Core.Summary
    .AddMarkdownHeading("Hello from C#")
    .AddNewLine()
    .AddRawMarkdown($"Ran on .NET `{Environment.Version}`.", true)
    .WriteAsync();
