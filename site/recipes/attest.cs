#!/usr/bin/env -S dotnet --
#:sdk ActionsToolkit.Sdk

// Sign build provenance for a published binary.
// Needs `id-token: write`, `attestations: write`, and GITHUB_TOKEN: ${{ github.token }} in env.
using var attest = Attest.CreateClient();

var attestation = await attest.AttestProvenanceAsync("publish/app");

Core.Notice($"Attested publish/app as {attestation.AttestationId}.");
