# A Douze worker (https://github.com/sebastienros/douze#worker) that returns each file's bytes as UTF-8 text.
# Douze reads .cs files as binary, so the collect step would give them no `content`; a worker's utf8 answer is text.
$ErrorActionPreference = 'Stop'
$utf8 = [System.Text.UTF8Encoding]::new($false)
$stdin = [System.IO.StreamReader]::new([Console]::OpenStandardInput(), $utf8)
$stdout = [System.IO.StreamWriter]::new([Console]::OpenStandardOutput(), $utf8)
$stdout.NewLine = "`n"

function Send($message) {
    $stdout.WriteLine(($message | ConvertTo-Json -Compress -Depth 5))
    $stdout.Flush()
}

while ($null -ne ($line = $stdin.ReadLine())) {
    $request = $line | ConvertFrom-Json
    switch ($request.type) {
        'hello' { Send @{ type = 'ready'; protocol = 1; concurrency = 1; name = 'csharp-as-text' } }
        'file' {
            $text = if ($request.encoding -eq 'base64') { $utf8.GetString([Convert]::FromBase64String($request.content)) } else { $request.content }
            Send @{ type = 'result'; id = $request.id; files = @(@{ encoding = 'utf8'; content = $text }) }
        }
        'shutdown' { exit 0 }
    }
}
