// Copyright (c) David Pine. All rights reserved.
// Licensed under the MIT License.

namespace ActionsToolkit.Scripting;

internal static class GitHubToken
{
    internal const string VariableName = "GITHUB_TOKEN";

    internal static string Get(string? requiredPermissions = null)
    {
        var token = Environment.GetEnvironmentVariable(VariableName);
        if (!string.IsNullOrWhiteSpace(token))
        {
            return token;
        }

        var permissions = requiredPermissions is null ? "" : $" The workflow job needs {requiredPermissions}.";
        throw new InvalidOperationException(
            $"{VariableName} is not set. Add 'env: {VariableName}: ${{{{ github.token }}}}' to this step, " +
            $"or pass a token explicitly.{permissions}");
    }
}
