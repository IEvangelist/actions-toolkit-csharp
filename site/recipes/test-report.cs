#!/usr/bin/env -S dotnet --
#:sdk ActionsToolkit.Sdk

using System.Xml.Linq;
using ActionsToolkit.Core;
using ActionsToolkit.Exec;

// Run the tests, but report before failing the step.
await Exec.RunAsync(
    "dotnet",
    ["test", "--logger", "trx", "--results-directory", "results"],
    new ExecOptions { IgnoreReturnCode = true });

XNamespace trx = "http://microsoft.com/schemas/VisualStudio/TeamTest/2010";

var tests = Directory.GetFiles("results", "*.trx")
    .SelectMany(file => XDocument.Load(file).Descendants(trx + "UnitTestResult"))
    .ToList();

var failures = tests
    .Where(test => test.Attribute("outcome")?.Value is "Failed")
    .ToList();

// Each failure becomes an error annotation on the run page.
foreach (var test in failures)
{
    var name = test.Attribute("testName")?.Value;
    var message = test.Descendants(trx + "Message").FirstOrDefault()?.Value;

    Core.Error(message ?? "Test failed", new AnnotationProperties { Title = name });
}

var commit = GitHubApi.Context.Sha?[..7];

await Core.Summary
    .AddMarkdownHeading($"{tests.Count - failures.Count} of {tests.Count} tests passed at {commit}")
    .AddNewLine()
    .AddMarkdownList(failures.Select(test => $"`{test.Attribute("testName")?.Value}`"))
    .WriteAsync();

if (failures.Count > 0)
{
    Core.SetFailed($"{failures.Count} tests failed.");
}
