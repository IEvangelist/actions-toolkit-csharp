// Copyright (c) David Pine. All rights reserved.
// Licensed under the MIT License.

using System.Net.Http.Headers;

namespace ActionsToolkit.Octokit.Http;

/// <summary>
/// Adds the headers GitHub's REST API expects: the API version and a product user agent.
/// </summary>
internal sealed class GitHubHeadersHandler : DelegatingHandler
{
    internal const string ApiVersionHeader = "X-GitHub-Api-Version";
    internal const string ApiVersion = "2022-11-28";
    internal const string ProductName = "actions-toolkit-csharp";

    private static readonly ProductInfoHeaderValue s_product = new(ProductName,
        typeof(GitHubHeadersHandler).Assembly.GetName().Version?.ToString(3));

    protected override Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request, CancellationToken cancellationToken)
    {
        if (!request.Headers.Contains(ApiVersionHeader))
        {
            request.Headers.Add(ApiVersionHeader, ApiVersion);
        }

        if (!request.Headers.UserAgent.Any(product => product.Product?.Name == ProductName))
        {
            request.Headers.UserAgent.Add(s_product);
        }

        return base.SendAsync(request, cancellationToken);
    }
}
