// Copyright (c) David Pine. All rights reserved.
// Licensed under the MIT License.

using System.Security.Cryptography;
using ActionsToolkit.Attest;
using ActionsToolkit.Attest.Auth;
using ActionsToolkit.Attest.Models;
using ActionsToolkit.Attest.Services;
using ActionsToolkit.Attest.Signing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Sigstore;

namespace ActionsToolkit.Scripting;

/// <summary>Creates owned attestation clients; authentication stays explicit in each operation's options.</summary>
public static class Attest
{
    /// <summary>Creates an attestation client. Actual signing requires the runner's OIDC permission and environment.</summary>
    public static AttestScriptClient CreateClient() => new();
}

/// <summary>An owned attestation service. Dispose after signing and storage operations complete.</summary>
public sealed class AttestScriptClient : IAttestService, IDisposable, IAsyncDisposable
{
    private readonly OwnedServices<IAttestService> _owner = new(Register);

    internal AttestScriptClient() { }

    /// <summary>The original attestation interface, guarded by this owner's lifetime.</summary>
    public IAttestService Service
    {
        get
        {
            _ = _owner.Service;
            return this;
        }
    }

    /// <inheritdoc />
    public ValueTask<Attestation> AttestAsync(AttestOptions options, CancellationToken cancellationToken = default) =>
        _owner.Service.AttestAsync(options, cancellationToken);

    /// <inheritdoc />
    public ValueTask<Attestation> AttestProvenanceAsync(AttestProvenanceOptions options,
        CancellationToken cancellationToken = default) =>
        _owner.Service.AttestProvenanceAsync(options, cancellationToken);

    /// <summary>
    /// Attests build provenance for files. Each file's name is its subject name, its SHA-256 digest is
    /// computed, and the token comes from the <c>GITHUB_TOKEN</c> environment variable.
    /// </summary>
    /// <param name="paths">The files to attest.</param>
    /// <exception cref="InvalidOperationException"><c>GITHUB_TOKEN</c> is missing or empty.</exception>
    public ValueTask<Attestation> AttestProvenanceAsync(params string[] paths) =>
        AttestProvenanceAsync(paths, CancellationToken.None);

    /// <inheritdoc cref="AttestProvenanceAsync(string[])" />
    /// <param name="paths">The files to attest.</param>
    /// <param name="cancellationToken">Cancels hashing and attestation.</param>
    public async ValueTask<Attestation> AttestProvenanceAsync(IEnumerable<string> paths,
        CancellationToken cancellationToken = default)
    {
        var options = await CreateProvenanceOptionsAsync(paths, cancellationToken).ConfigureAwait(false);
        return await _owner.Service.AttestProvenanceAsync(options, cancellationToken).ConfigureAwait(false);
    }

    internal static async ValueTask<AttestProvenanceOptions> CreateProvenanceOptionsAsync(IEnumerable<string> paths,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(paths);
        var files = paths.ToArray();
        if (files.Length is 0)
        {
            throw new ArgumentException("At least one file path is required.", nameof(paths));
        }

        var token = GitHubToken.Get("'id-token: write' and 'attestations: write' permissions");
        var subjects = new Subject[files.Length];
        for (var index = 0; index < files.Length; index++)
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(files[index], nameof(paths));
            await using var stream = File.OpenRead(files[index]);
            var digest = await SHA256.HashDataAsync(stream, cancellationToken).ConfigureAwait(false);
            subjects[index] = new Subject
            {
                Name = Path.GetFileName(files[index]),
                Digest = new Dictionary<string, string> { ["sha256"] = Convert.ToHexStringLower(digest) },
            };
        }

        return new AttestProvenanceOptions { Token = token, Subjects = subjects };
    }

    /// <summary>Disposes this module's service provider.</summary>
    public void Dispose() => _owner.Dispose();

    /// <summary>Asynchronously disposes this module's service provider.</summary>
    public ValueTask DisposeAsync() => _owner.DisposeAsync();

    private static void Register(IServiceCollection services)
    {
        services.AddAttestServices();
        services.Replace(ServiceDescriptor.Singleton<IOidcTokenProvider>(provider =>
            new GitHubActionsOidcTokenProvider(provider.GetRequiredService<IHttpClientFactory>().CreateClient("Scripting.Oidc"))));
        services.Replace(ServiceDescriptor.Singleton<SigstoreSignerFactory>(provider =>
            new SigstoreSignerFactory(provider.GetRequiredService<IOidcTokenProvider>(),
                () => provider.GetRequiredService<IHttpClientFactory>().CreateClient("Scripting.Sigstore"))));
    }
}
