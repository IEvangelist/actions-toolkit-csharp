// Copyright (c) David Pine. All rights reserved.
// Licensed under the MIT License.

using System.Net;
using RichardSzalay.MockHttp;
using Sigstore;

namespace ActionsToolkit.Attest.Tests;

public class TimestampAuthorityTests
{
    [Fact(DisplayName = "public-good signing uses Rekor as its sole witness and never calls a TSA")]
    public async Task PublicGoodRequestsNoTimestamp()
    {
        using var handler = new MockHttpMessageHandler();
        var tsa = SigstoreSignerFactory.CreateTimestampAuthority(
            EndpointsResolver.Resolve(SigstoreInstance.PublicGood), () => new HttpClient(handler));

        var response = await tsa.GetTimestampAsync(new byte[] { 1, 2, 3 });

        Assert.True(response.RawBytes.IsEmpty);
        handler.VerifyNoOutstandingRequest();
    }

    [Fact(DisplayName = "GitHub-hosted signing posts to the TSA's /api/v1/timestamp endpoint")]
    public async Task GitHubInstancePostsToTimestampEndpoint()
    {
        using var handler = new MockHttpMessageHandler();
        var request = handler.Expect(HttpMethod.Post, "https://timestamp.githubapp.com/api/v1/timestamp")
            .Respond(HttpStatusCode.OK, "application/timestamp-reply", new MemoryStream([0x30, 0x00]));
        var endpoints = new SigstoreEndpoints
        {
            FulcioUrl = new Uri("https://fulcio.githubapp.com"),
            TsaServerUrl = new Uri("https://timestamp.githubapp.com"),
        };
        var tsa = SigstoreSignerFactory.CreateTimestampAuthority(endpoints, () => new HttpClient(handler));

        try
        {
            await tsa.GetTimestampAsync(new byte[] { 1, 2, 3 });
        }
        catch (Exception exception) when (exception is not HttpRequestException)
        {
            // The canned reply is not a parseable RFC 3161 token; only the request target matters here.
        }

        Assert.Equal(1, handler.GetMatchCount(request));
    }
}
