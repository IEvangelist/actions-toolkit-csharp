# Copyright (c) David Pine. All rights reserved.
# Licensed under the MIT License.

<#
.SYNOPSIS
Regenerates the GitHub REST API client in src/ActionsToolkit.Octokit/Generated with Kiota.

.DESCRIPTION
Downloads GitHub's official OpenAPI description (github/rest-api-description) at an exact commit and
generates the `GitHub.GitHubClient` request builders and `GitHub.Models` types with the Kiota version
pinned in dotnet-tools.json. Kiota records the description URL (including the commit) and its own
version in Generated/kiota-lock.json.

.PARAMETER Commit
The github/rest-api-description commit to generate from. Defaults to the head of its main branch.

.EXAMPLE
./eng/Update-GitHubClient.ps1
./eng/Update-GitHubClient.ps1 -Commit 6d14f829a5e25c8b6952129874d5eb990de5563f
#>
[CmdletBinding()]
param(
    [ValidatePattern('^[0-9a-f]{40}$')]
    [string]$Commit
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$output = Join-Path $root 'src/ActionsToolkit.Octokit/Generated'

if (-not $Commit) {
    $headers = @{ Accept = 'application/vnd.github+json' }
    if ($env:GITHUB_TOKEN) { $headers.Authorization = "Bearer $env:GITHUB_TOKEN" }
    $Commit = (Invoke-RestMethod -Headers $headers `
        -Uri 'https://api.github.com/repos/github/rest-api-description/commits/main').sha
}

$description = "https://raw.githubusercontent.com/github/rest-api-description/$Commit/descriptions/api.github.com/api.github.com.json"
Write-Host "Generating from $description"

Push-Location $root
try {
    dotnet tool restore | Out-Null
    if ($LASTEXITCODE) { throw 'dotnet tool restore failed.' }

    dotnet kiota generate --language CSharp --class-name GitHubClient --namespace-name GitHub `
        --openapi $description --output $output --exclude-backward-compatible --clean-output `
        --log-level Error
    if ($LASTEXITCODE) { throw "Kiota generation failed with exit code $LASTEXITCODE." }
}
finally {
    Pop-Location
}

$count = (Get-ChildItem $output -Recurse -File -Filter *.cs).Count
Write-Host "Generated $count files from github/rest-api-description@$Commit."
