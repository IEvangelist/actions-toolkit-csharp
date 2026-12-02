#!/usr/bin/env -S dotnet --
#:sdk ActionsToolkit.Sdk

using System.Security.Cryptography;
using ActionsToolkit.Attest.Models;

// Sign build provenance for a published binary.
// Needs `id-token: write`, `attestations: write`, and GITHUB_TOKEN in env.
var binary = "publish/app";
var sha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(binary)));

using var attest = Attest.CreateClient();

var attestation = await attest.AttestProvenanceAsync(new AttestProvenanceOptions
{
    SubjectName = Path.GetFileName(binary),
    SubjectDigest = new Dictionary<string, string> { ["sha256"] = sha256 },
    Token = Environment.GetEnvironmentVariable("GITHUB_TOKEN")!,
});

Core.Notice($"Attested {binary} as {attestation.AttestationId}.");
