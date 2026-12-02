#!/usr/bin/env -S dotnet --
// Builds the GitHub Pages site into artifacts/site.
//   dotnet run --file site/build.cs                 Build once.
//   dotnet run --file site/build.cs -- --serve      Build and preview at http://localhost:5179/, rebuilding on each page load.
// Set SITE_SDK_VERSION to the published ActionsToolkit.Sdk version shown in snippets.

using System.Globalization;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;

var siteDir = Path.GetFullPath(AppContext.GetData("EntryPointFileDirectoryPath") as string ?? "site");
var repoRoot = Path.GetFullPath(Path.Combine(siteDir, ".."));
var outDir = Path.Combine(repoRoot, "artifacts", "site");
var sdkVersion = Environment.GetEnvironmentVariable("SITE_SDK_VERSION") is { Length: > 0 } v ? v : "1.0.0";

Build();

if (args.Contains("--serve"))
{
    const string prefix = "http://localhost:5179/";
    using var listener = new HttpListener();
    listener.Prefixes.Add(prefix);
    listener.Start();
    Console.WriteLine($"Previewing {prefix} (rebuilds on each page load, Ctrl+C to stop)");
    while (true)
    {
        var context = await listener.GetContextAsync();
        try
        {
            Serve(context);
        }
        catch (Exception ex) when (ex is IOException or HttpListenerException)
        {
            Console.Error.WriteLine(ex.Message);
        }
    }
}

void Build()
{
    if (Directory.Exists(outDir))
        Directory.Delete(outDir, recursive: true);
    Directory.CreateDirectory(outDir);
    CopyDirectory(Path.Combine(siteDir, "assets"), Path.Combine(outDir, "assets"));
    File.WriteAllText(Path.Combine(outDir, ".nojekyll"), "");

    var commit = Environment.GetEnvironmentVariable("GITHUB_SHA") is { Length: > 0 } sha ? sha : GitHead(repoRoot);
    var built = DateTimeOffset.UtcNow;
    foreach (var page in Directory.GetFiles(siteDir, "*.html"))
    {
        var html = Template.Render(File.ReadAllText(page), repoRoot, sdkVersion)
            .Replace("{{commit}}", commit, StringComparison.Ordinal)
            .Replace("{{commit-short}}", commit.Length >= 7 ? commit[..7] : commit, StringComparison.Ordinal)
            .Replace("{{built-iso}}", built.ToString("yyyy-MM-ddTHH:mm:ssZ", CultureInfo.InvariantCulture), StringComparison.Ordinal)
            .Replace("{{built}}", built.ToString("MMM d, yyyy", CultureInfo.InvariantCulture), StringComparison.Ordinal);
        foreach (var asset in new[] { "assets/site.css", "assets/site.js" })
        {
            var hash = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(File.ReadAllBytes(Path.Combine(siteDir, asset))))[..10].ToLowerInvariant();
            html = html.Replace($"\"{asset}\"", $"\"{asset}?v={hash}\"", StringComparison.Ordinal);
        }

        File.WriteAllText(Path.Combine(outDir, Path.GetFileName(page)), html);
    }

    Console.WriteLine($"Built {outDir} (SDK {sdkVersion})");
}

void Serve(HttpListenerContext context)
{
    var path = Uri.UnescapeDataString(context.Request.Url?.AbsolutePath ?? "/").TrimStart('/');
    if (path.Length == 0 || path.EndsWith('/'))
        path += "index.html";
    if (path.EndsWith(".html", StringComparison.Ordinal))
    {
        try
        {
            Build();
        }
        catch (Exception ex) when (ex is IOException or InvalidOperationException)
        {
            Write(context.Response, 500, "text/plain", Encoding.UTF8.GetBytes(ex.ToString()));
            return;
        }
    }

    var file = Path.GetFullPath(Path.Combine(outDir, path));
    if (!file.StartsWith(outDir, StringComparison.OrdinalIgnoreCase) || !File.Exists(file))
    {
        Write(context.Response, 404, "text/plain", "Not found"u8.ToArray());
        return;
    }

    var type = Path.GetExtension(file) switch
    {
        ".html" => "text/html; charset=utf-8",
        ".css" => "text/css; charset=utf-8",
        ".js" => "text/javascript; charset=utf-8",
        ".svg" => "image/svg+xml",
        ".png" => "image/png",
        _ => "application/octet-stream",
    };
    Write(context.Response, 200, type, File.ReadAllBytes(file));
}

static string GitHead(string root)
{
    try
    {
        using var git = System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo("git", ["-C", root, "rev-parse", "HEAD"])
        {
            RedirectStandardOutput = true,
            UseShellExecute = false,
            CreateNoWindow = true,
        });
        var head = git?.StandardOutput.ReadToEnd().Trim() ?? "";
        git?.WaitForExit();
        return head.Length > 0 ? head : "local";
    }
    catch (System.ComponentModel.Win32Exception)
    {
        return "local";
    }
}

static void Write(HttpListenerResponse response, int status, string type, byte[] body)
{
    response.StatusCode = status;
    response.ContentType = type;
    response.Headers["Cache-Control"] = "no-store";
    response.OutputStream.Write(body);
    response.Close();
}

static void CopyDirectory(string source, string destination)
{
    foreach (var file in Directory.GetFiles(source, "*", SearchOption.AllDirectories))
    {
        var target = Path.Combine(destination, Path.GetRelativePath(source, file));
        Directory.CreateDirectory(Path.GetDirectoryName(target)!);
        File.Copy(file, target, overwrite: true);
    }
}

/// <summary>Expands {{version}} and {{code lang path "title"}} tokens.</summary>
internal static partial class Template
{
    public static string Render(string html, string repoRoot, string version)
    {
        html = CodeToken().Replace(html, match =>
        {
            var lang = match.Groups["lang"].Value;
            var relative = match.Groups["path"].Value;
            var title = match.Groups["title"].Success ? match.Groups["title"].Value : Path.GetFileName(relative);
            var file = Path.Combine(repoRoot, relative.Replace('/', Path.DirectorySeparatorChar));
            if (!File.Exists(file))
                throw new InvalidOperationException($"Snippet not found: {relative}");
            var source = Snippet.Prepare(File.ReadAllText(file), version);
            var body = lang switch
            {
                "csharp" => Highlighter.CSharp(source),
                "yaml" => Highlighter.Yaml(source),
                _ => WebUtility.HtmlEncode(source),
            };
            var encodedTitle = WebUtility.HtmlEncode(title);
            var link = relative.StartsWith("site/", StringComparison.Ordinal)
                ? ""
                : $"""<a class="code-source" href="https://github.com/IEvangelist/actions-toolkit-csharp/blob/main/{relative}">Source{Icon(repoRoot, "link-external-16")}</a>""";
            var marks = match.Groups["marks"].Success ? match.Groups["marks"].Value.Split('|') : [];
            var lines = Lines(body, marks);
            var figureClass = marks.Length > 0 ? "code has-marks" : "code";
            return $"""<figure class="{figureClass}" data-lang="{lang}"><figcaption><span class="code-title">{encodedTitle}</span>{link}<button class="copy" type="button" aria-label="Copy {encodedTitle}">{Icon(repoRoot, "copy-16")}{Icon(repoRoot, "check-16")}<span>Copy</span></button></figcaption><pre><code>{lines}</code></pre></figure>""";
        });
        html = IconToken().Replace(html, match => Icon(repoRoot, match.Groups["name"].Value));
        return html.Replace("{{version}}", WebUtility.HtmlEncode(version), StringComparison.Ordinal);
    }

    // Wraps each highlighted line in a block span; lines containing a mark get a 1-based data-mark.
    private static string Lines(string body, string[] marks)
    {
        var remaining = marks.Select((text, index) => (Text: text, Number: index + 1)).ToList();
        var builder = new StringBuilder();
        foreach (var line in body.Split('\n'))
        {
            var text = WebUtility.HtmlDecode(Tag().Replace(line, ""));
            var mark = remaining.FirstOrDefault(m => text.Contains(m.Text, StringComparison.Ordinal));
            if (mark.Text is not null)
                remaining.Remove(mark);
            builder.Append(mark.Text is null
                ? $"""<span class="ln">{line}</span>"""
                : $"""<span class="ln" data-mark="{mark.Number}">{line}</span>""");
        }

        if (remaining.Count > 0)
            throw new InvalidOperationException($"Code mark not found: {remaining[0].Text}");
        return builder.ToString();
    }

    [GeneratedRegex("<[^>]+>")]
    private static partial Regex Tag();

    // Inlines a vendored Octicon (site/assets/icons) so the page needs no icon font or CDN.
    public static string Icon(string repoRoot, string name)
    {
        var file = Path.Combine(repoRoot, "site", "assets", "icons", $"{name}.svg");
        if (!File.Exists(file))
            throw new InvalidOperationException($"Icon not found: {name}");
        var baseName = name[..name.LastIndexOf('-')];
        return File.ReadAllText(file).Trim()
            .Replace("<svg ", $"""<svg class="icon icon-{baseName}" aria-hidden="true" focusable="false" fill="currentColor" """, StringComparison.Ordinal);
    }

    [GeneratedRegex("""\{\{\s*icon\s+(?<name>[\w-]+)\s*\}\}""")]
    private static partial Regex IconToken();

    [GeneratedRegex("""\{\{\s*code\s+(?<lang>\w+)\s+(?<path>[^\s}]+)(?:\s+"(?<title>[^"]*)")?(?:\s+marks="(?<marks>[^"]*)")?\s*\}\}""")]
    private static partial Regex CodeToken();
}

/// <summary>Turns repository samples into consumer-facing snippets.</summary>
internal static class Snippet
{
    public static string Prepare(string source, string version)
    {
        var lines = source.Replace("\r\n", "\n", StringComparison.Ordinal).TrimEnd('\n').Split('\n')
            .Where(line => !line.StartsWith("#!", StringComparison.Ordinal))
            .Select(line => line.TrimEnd() == "#:sdk ActionsToolkit.Sdk" ? $"#:sdk ActionsToolkit.Sdk@{version}" : line);
        return string.Join('\n', lines).Replace("{{version}}", version, StringComparison.Ordinal);
    }
}

/// <summary>Small build-time highlighter so the site ships no client-side highlighting code.</summary>
internal static partial class Highlighter
{
    private static readonly HashSet<string> Keywords =
    [
        "abstract", "and", "as", "async", "await", "base", "bool", "break", "case", "catch", "char", "class",
        "const", "continue", "default", "do", "double", "else", "enum", "false", "finally", "for", "foreach", "if",
        "in", "int", "interface", "internal", "is", "long", "namespace", "new", "not", "null", "or", "override",
        "partial", "private", "protected", "public", "readonly", "record", "return", "sealed", "static", "string",
        "struct", "switch", "this", "throw", "true", "try", "typeof", "using", "var", "void", "when", "while", "with",
    ];

    private static readonly HashSet<string> Modules =
        ["Core", "Exec", "IO", "Glob", "Http", "GitHubApi", "ToolCache", "Cache", "Artifact", "Attest"];

    public static string CSharp(string source)
    {
        var builder = new StringBuilder();
        var position = 0;
        foreach (Match match in CSharpToken().Matches(source))
        {
            builder.Append(WebUtility.HtmlEncode(source[position..match.Index]));
            var text = match.Value;
            var groups = match.Groups;
            var kind =
                groups["comment"].Success ? "c" :
                groups["directive"].Success ? "d" :
                groups["str"].Success ? "s" :
                groups["num"].Success ? "n" :
                Keywords.Contains(text) ? "k" :
                Modules.Contains(text) ? "m" :
                char.IsUpper(text[0]) ? "t" :
                null;
            builder.Append(kind is null
                ? WebUtility.HtmlEncode(text)
                : $"""<span class="tok-{kind}">{WebUtility.HtmlEncode(text)}</span>""");
            position = match.Index + match.Length;
        }

        builder.Append(WebUtility.HtmlEncode(source[position..]));
        return builder.ToString();
    }

    // A `run: |` block is highlighted as C# when its step sets `shell: dotnet run --file {0}`.
    public static string Yaml(string source)
    {
        var lines = source.Split('\n');
        var builder = new StringBuilder();
        for (var i = 0; i < lines.Length; i++)
        {
            builder.Append("<span class=\"yl\">").Append(YamlLine(lines[i])).Append("</span>").Append('\n');
            var run = RunBlock().Match(lines[i]);
            if (!run.Success || !StepUsesDotnetShell(lines, i, run.Groups["indent"].Length))
                continue;

            var embedded = new List<string>();
            while (i + 1 < lines.Length && (lines[i + 1].Trim().Length == 0 || Indent(lines[i + 1]) > run.Groups["indent"].Length))
                embedded.Add(lines[++i]);
            builder.Append(CSharp(string.Join('\n', embedded))).Append('\n');
        }

        return builder.ToString().TrimEnd('\n');
    }

    private static int Indent(string line) => line.Length - line.TrimStart().Length;

    // Scans the sibling keys of the step that owns the `run:` key at the given indent.
    private static bool StepUsesDotnetShell(string[] lines, int runLine, int keyIndent)
    {
        bool IsShell(string line) => line.TrimStart().TrimStart('-').TrimStart().StartsWith("shell: dotnet run", StringComparison.Ordinal);
        for (var j = runLine - 1; j >= 0 && Indent(lines[j]) >= keyIndent - 2; j--)
        {
            if (Indent(lines[j]) <= keyIndent && IsShell(lines[j]))
                return true;
            if (lines[j].TrimStart().StartsWith('-') && Indent(lines[j]) < keyIndent)
                break;
        }

        for (var j = runLine + 1; j < lines.Length && (lines[j].Trim().Length == 0 || Indent(lines[j]) >= keyIndent); j++)
        {
            if (Indent(lines[j]) == keyIndent && IsShell(lines[j]))
                return true;
        }

        return false;
    }

    private static string YamlLine(string line)
    {
        var comment = YamlComment().Match(line);
        var code = comment.Success ? line[..comment.Index] : line;
        var builder = new StringBuilder();
        var key = YamlKey().Match(code);
        var rest = code;
        if (key.Success)
        {
            builder.Append(WebUtility.HtmlEncode(key.Groups["lead"].Value))
                .Append(CultureInfo.InvariantCulture, $"""<span class="tok-k">{WebUtility.HtmlEncode(key.Groups["key"].Value)}</span>:""");
            rest = code[key.Length..];
        }

        var position = 0;
        foreach (Match match in YamlValue().Matches(rest))
        {
            builder.Append(WebUtility.HtmlEncode(rest[position..match.Index]));
            var kind = match.Groups["expr"].Success ? "m" : "s";
            builder.Append(CultureInfo.InvariantCulture, $"""<span class="tok-{kind}">{WebUtility.HtmlEncode(match.Value)}</span>""");
            position = match.Index + match.Length;
        }

        builder.Append(WebUtility.HtmlEncode(rest[position..]));
        if (comment.Success)
            builder.Append(CultureInfo.InvariantCulture, $"""<span class="tok-c">{WebUtility.HtmlEncode(line[comment.Index..])}</span>""");
        return builder.ToString();
    }

    [GeneratedRegex("""(?<comment>//[^\n]*)|(?<directive>^[ \t]*#:[^\n]*)|(?<str>\$?@?"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)')|(?<num>\b\d[\d_.]*\b)|(?<word>\b[A-Za-z_]\w*\b)""", RegexOptions.Multiline)]
    private static partial Regex CSharpToken();

    [GeneratedRegex("""^(?<indent>\s*(?:-\s+)?)run:\s*\|\s*$""")]
    private static partial Regex RunBlock();

    [GeneratedRegex("""(?<=^|\s)#(?!:).*$""")]
    private static partial Regex YamlComment();

    [GeneratedRegex("""^(?<lead>\s*(?:-\s+)?)(?<key>[\w.-]+):(?=\s|$)""")]
    private static partial Regex YamlKey();

    [GeneratedRegex(@"(?<expr>\$\{\{.*?\}\})|'[^']*'|""[^""]*""")]
    private static partial Regex YamlValue();
}
