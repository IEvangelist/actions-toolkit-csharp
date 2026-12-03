// Copyright (c) David Pine. All rights reserved.
// Licensed under the MIT License.

using ActionsToolkit.Octokit;
using ActionsToolkit.Octokit.Extensions;
using GitHub;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Kiota.Abstractions.Authentication;
using Microsoft.Kiota.Http.HttpClientLibrary;

namespace ActionsToolkit.Octokit.AotConsumer;

/// <summary>
/// Native AOT dispatcher that exercises the public surface of
/// <see cref="ActionsToolkit.Octokit"/>. Mirrors concerns from the upstream
/// <c>actions/toolkit/packages/github/__tests__/github.test.ts</c>: client
/// instantiation via DI and via the static <see cref="GitHubClientFactory"/>, and
/// access to the workflow <see cref="Context.Current"/>. No network requests are
/// issued — the consumer is invoked with a fake <c>GITHUB_TOKEN</c>.
/// </summary>
internal static class Program
{
    private static int Main(string[] args)
    {
        if (args.Length == 0)
        {
            return Fail("Usage: actions-toolkit-octokit-aot-consumer <case>");
        }

        try
        {
            return args[0] switch
            {
                "instantiate-client" => RunInstantiateClient(),
                "instantiate-via-factory" => RunInstantiateViaFactory(),
                "context-current" => RunContextCurrent(),
                "request-roundtrip" => RunRequestRoundTrip().GetAwaiter().GetResult(),
                _ => Fail($"Unknown case: {args[0]}"),
            };
        }
        catch (Exception ex)
        {
            return Fail($"{ex.GetType().FullName}: {ex.Message}");
        }
    }

    private static int RunInstantiateClient()
    {
        var token = Environment.GetEnvironmentVariable("GITHUB_TOKEN") ?? "fake-aot-token";
        using var services = new ServiceCollection()
            .AddGitHubClientServices(token)
            .BuildServiceProvider();

        var client = services.GetRequiredService<GitHubClient>();
        return client is not null
            ? Ok("instantiate-client", client.GetType().FullName ?? "<unknown>")
            : Fail("GitHubClient resolution returned null.");
    }

    private static int RunInstantiateViaFactory()
    {
        var token = Environment.GetEnvironmentVariable("GITHUB_TOKEN") ?? "fake-aot-token";
        var client = GitHubClientFactory.Create(token);
        return client is not null
            ? Ok("instantiate-via-factory", client.GetType().FullName ?? "<unknown>")
            : Fail("GitHubClientFactory.Create returned null.");
    }

    private static int RunContextCurrent()
    {
        var ctx = Context.Current;
        return ctx is not null
            ? Ok("context-current", $"apiUrl={ctx.ApiUrl}")
            : Fail("Context.Current returned null.");
    }

    // Sends a request through the generated request builders and deserializes generated models,
    // proving Kiota's serialization survives trimming. A stub handler stands in for the network.
    private static async Task<int> RunRequestRoundTrip()
    {
        using var http = new HttpClient(new StubHandler());
        var client = new GitHubClient(new HttpClientRequestAdapter(
            new AnonymousAuthenticationProvider(), httpClient: http));

        var repository = await client.Repos["octo"]["repo"].GetAsync();
        var comment = await client.Repos["octo"]["repo"].Issues.Comments[2310943199].GetAsync();

        return repository is { FullName: "octo/repo", Owner.Login: "octo" } && comment?.Id == 2310943199
            ? Ok("request-roundtrip", $"{repository.FullName} comment={comment.Id}")
            : Fail("Generated models did not round-trip.");
    }

    private sealed class StubHandler : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var json = request.RequestUri!.AbsolutePath.Contains("/comments/", StringComparison.Ordinal)
                ? """{ "id": 2310943199 }"""
                : """{ "full_name": "octo/repo", "owner": { "login": "octo" } }""";
            return Task.FromResult(new HttpResponseMessage(System.Net.HttpStatusCode.OK)
            {
                Content = new StringContent(json, System.Text.Encoding.UTF8, "application/json"),
            });
        }
    }

    private static int Ok(string @case, string detail = "")
    {
        Console.WriteLine($"[OK] {@case}{(detail.Length > 0 ? $" {detail}" : string.Empty)}");
        return 0;
    }

    private static int Fail(string message)
    {
        Console.Error.WriteLine($"[FAIL] {message}");
        return 1;
    }
}
