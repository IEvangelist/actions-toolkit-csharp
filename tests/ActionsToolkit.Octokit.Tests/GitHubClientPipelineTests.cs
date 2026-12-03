// Copyright (c) David Pine. All rights reserved.
// Licensed under the MIT License.

using System.Net;
using System.Net.Http.Headers;
using System.Text;
using ActionsToolkit.Octokit.Http;

namespace ActionsToolkit.Octokit.Tests;

public class GitHubClientPipelineTests
{
    [Fact]
    public async Task ClientSendsAuthenticatedVersionedRequestAndDeserializesResponse()
    {
        var handler = new RecordingHandler(_ => Json("""{ "full_name": "octo/repo" }"""));
        var client = GitHubClientFactory.Create("secret-token", handler);

        var repository = await client.Repos["octo"]["repo"].GetAsync();

        Assert.Equal("octo/repo", repository?.FullName);
        var request = Assert.Single(handler.Requests);
        Assert.Equal(new Uri("https://api.github.com/repos/octo/repo"), request.RequestUri);
        Assert.Equal(new AuthenticationHeaderValue("Bearer", "secret-token"), request.Headers.Authorization);
        Assert.Equal([GitHubHeadersHandler.ApiVersion], request.Headers.GetValues(GitHubHeadersHandler.ApiVersionHeader));
        Assert.Contains(request.Headers.UserAgent, product => product.Product?.Name == GitHubHeadersHandler.ProductName);
    }

    [Fact]
    public async Task IssueCommentIdsBeyondInt32AreAddressable()
    {
        var handler = new RecordingHandler(_ => Json("""{ "id": 2310943199 }"""));
        var client = GitHubClientFactory.Create("token", handler);

        var comment = await client.Repos["octo"]["repo"].Issues.Comments[2310943199].GetAsync();

        Assert.Equal(2310943199, comment?.Id);
        Assert.EndsWith("/issues/comments/2310943199", Assert.Single(handler.Requests).RequestUri!.AbsolutePath);
    }

    [Fact]
    public async Task RateLimitHandlerRetriesShortRetryAfterThenReturnsSuccess()
    {
        var responses = new Queue<HttpResponseMessage>([RateLimited(TimeSpan.Zero), new(HttpStatusCode.OK)]);
        var inner = new RecordingHandler(_ => responses.Dequeue());
        using var invoker = new HttpMessageInvoker(new GitHubRateLimitHandler { InnerHandler = inner });

        using var response = await invoker.SendAsync(
            new HttpRequestMessage(HttpMethod.Post, "https://api.github.com/x") { Content = new StringContent("body") },
            CancellationToken.None);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(2, inner.Requests.Count);
        Assert.Equal(["body", "body"], inner.Bodies);
    }

    [Fact]
    public async Task RateLimitHandlerReturnsLongWaitsImmediatelyAndStopsAfterMaxRetries()
    {
        var longWait = new RecordingHandler(_ => RateLimited(GitHubRateLimitHandler.MaxWait + TimeSpan.FromSeconds(1)));
        using (var invoker = new HttpMessageInvoker(new GitHubRateLimitHandler { InnerHandler = longWait }))
        using (var response = await invoker.SendAsync(new HttpRequestMessage(HttpMethod.Get, "https://api.github.com/x"), default))
        {
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }

        Assert.Single(longWait.Requests);

        var alwaysLimited = new RecordingHandler(_ => RateLimited(TimeSpan.Zero));
        using (var invoker = new HttpMessageInvoker(new GitHubRateLimitHandler { InnerHandler = alwaysLimited }))
        using (var response = await invoker.SendAsync(new HttpRequestMessage(HttpMethod.Get, "https://api.github.com/x"), default))
        {
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }

        Assert.Equal(GitHubRateLimitHandler.MaxRetries + 1, alwaysLimited.Requests.Count);
    }

    [Fact]
    public void GetWaitReadsPrimaryAndSecondaryLimitsOnly()
    {
        var now = DateTimeOffset.FromUnixTimeSeconds(1_000);

        using var primary = new HttpResponseMessage(HttpStatusCode.Forbidden);
        primary.Headers.Add("x-ratelimit-remaining", "0");
        primary.Headers.Add("x-ratelimit-reset", "1030");
        Assert.Equal(TimeSpan.FromSeconds(30), GitHubRateLimitHandler.GetWait(primary, now));

        using var secondary = RateLimited(TimeSpan.FromSeconds(5));
        Assert.Equal(TimeSpan.FromSeconds(5), GitHubRateLimitHandler.GetWait(secondary, now));

        using var forbidden = new HttpResponseMessage(HttpStatusCode.Forbidden);
        Assert.Null(GitHubRateLimitHandler.GetWait(forbidden, now));

        using var serverError = new HttpResponseMessage(HttpStatusCode.InternalServerError);
        serverError.Headers.RetryAfter = new RetryConditionHeaderValue(TimeSpan.FromSeconds(5));
        Assert.Null(GitHubRateLimitHandler.GetWait(serverError, now));
    }

    private static HttpResponseMessage Json(string json) =>
        new(HttpStatusCode.OK) { Content = new StringContent(json, Encoding.UTF8, "application/json") };

    private static HttpResponseMessage RateLimited(TimeSpan retryAfter)
    {
        var response = new HttpResponseMessage(HttpStatusCode.Forbidden);
        response.Headers.RetryAfter = new RetryConditionHeaderValue(retryAfter);
        return response;
    }

    private sealed class RecordingHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        internal List<HttpRequestMessage> Requests { get; } = [];

        internal List<string> Bodies { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(request);
            if (request.Content is not null)
            {
                Bodies.Add(await request.Content.ReadAsStringAsync(cancellationToken));
            }

            return respond(request);
        }
    }
}
