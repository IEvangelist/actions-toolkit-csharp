// Copyright (c) David Pine. All rights reserved.
// Licensed under the MIT License.

namespace ActionsToolkit.Octokit;

/// <summary>
/// Represents a factory for creating <see cref="GitHubClient"/> instances.
/// </summary>
public static class GitHubClientFactory
{
    /// <summary>
    /// Creates a new <see cref="GitHubClient"/> from the given <paramref name="token"/>.
    /// </summary>
    /// <param name="token">The token used to initialize the client.</param>
    /// <returns>A new <see cref="GitHubClient"/> instance.</returns>
    public static GitHubClient Create(string token) => Create(token, finalHandler: null);

    internal static GitHubClient Create(string token, HttpMessageHandler? finalHandler)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(token);

        IList<DelegatingHandler> handlers =
        [
            .. KiotaClientFactory.CreateDefaultHandlers(),
            new GitHubHeadersHandler(),
            new GitHubRateLimitHandler(),
        ];
        var httpClient = KiotaClientFactory.Create(handlers, finalHandler);
        var adapter = new HttpClientRequestAdapter(
            new BaseBearerTokenAuthenticationProvider(new StaticTokenProvider(token)),
            httpClient: httpClient);

        return new GitHubClient(adapter);
    }
}
