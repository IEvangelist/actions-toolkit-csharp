// Copyright (c) David Pine. All rights reserved.
// Licensed under the MIT License.

using System.Net;

namespace ActionsToolkit.Octokit.Http;

/// <summary>
/// Waits and retries when GitHub signals a rate limit with a short, known wait. Longer or unknown
/// waits return the rate-limited response immediately rather than stalling a workflow job.
/// </summary>
/// <remarks>
/// See <a href="https://docs.github.com/rest/using-the-rest-api/rate-limits-for-the-rest-api">
/// rate limits for the REST API</a>: a <c>retry-after</c> header (secondary limits) or
/// <c>x-ratelimit-remaining: 0</c> with <c>x-ratelimit-reset</c> (primary limits).
/// </remarks>
internal sealed class GitHubRateLimitHandler(TimeProvider? timeProvider = null) : DelegatingHandler
{
    internal const int MaxRetries = 3;
    internal static readonly TimeSpan MaxWait = TimeSpan.FromMinutes(1);

    private readonly TimeProvider _time = timeProvider ?? TimeProvider.System;

    protected override async Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request, CancellationToken cancellationToken)
    {
        if (request.Content is not null)
        {
            // Buffer the body so a retry can send it again.
            await request.Content.LoadIntoBufferAsync(cancellationToken).ConfigureAwait(false);
        }

        for (var attempt = 0; ; attempt++)
        {
            var response = await base.SendAsync(request, cancellationToken).ConfigureAwait(false);
            if (attempt == MaxRetries || GetWait(response, _time.GetUtcNow()) is not { } wait || wait > MaxWait)
            {
                return response;
            }

            response.Dispose();
            await Task.Delay(wait, _time, cancellationToken).ConfigureAwait(false);
        }
    }

    internal static TimeSpan? GetWait(HttpResponseMessage response, DateTimeOffset now)
    {
        if (response.StatusCode is not (HttpStatusCode.Forbidden or HttpStatusCode.TooManyRequests))
        {
            return null;
        }

        if (response.Headers.RetryAfter is { } retryAfter)
        {
            var wait = retryAfter.Delta ?? (retryAfter.Date - now);
            return wait > TimeSpan.Zero ? wait : TimeSpan.Zero;
        }

        if (Header(response, "x-ratelimit-remaining") is "0" &&
            long.TryParse(Header(response, "x-ratelimit-reset"), out var reset))
        {
            var wait = DateTimeOffset.FromUnixTimeSeconds(reset) - now;
            return wait > TimeSpan.Zero ? wait : TimeSpan.Zero;
        }

        return null;
    }

    private static string? Header(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(name, out var values) ? values.FirstOrDefault() : null;
}
