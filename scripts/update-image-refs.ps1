$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$utf8 = New-Object System.Text.UTF8Encoding($false)

function ConvertTo-Slug([string]$base) {
    return ($base.ToLower() -replace '[^a-z0-9]+', '-').Trim('-')
}

$pathRule = [regex]'(/assets/(?:products/)?)([^''"`\r\n]+?)\.(?:png|jpe?g)\b'
$bareRule = [regex]'([''"])([A-Za-z0-9][A-Za-z0-9 _.-]*?)\.(?:png|jpe?g)\1'

$pathEvaluator = [System.Text.RegularExpressions.MatchEvaluator]{
    param($m)
    return $m.Groups[1].Value + (ConvertTo-Slug $m.Groups[2].Value) + '.webp'
}
$bareEvaluator = [System.Text.RegularExpressions.MatchEvaluator]{
    param($m)
    return $m.Groups[1].Value + (ConvertTo-Slug $m.Groups[2].Value) + '.webp' + $m.Groups[1].Value
}

$existing = @{}
Get-ChildItem -Path (Join-Path $root 'public\assets') -Recurse -File -Filter *.webp |
    ForEach-Object { $existing[$_.Name] = $true }

$srcFiles = Get-ChildItem -Path (Join-Path $root 'src') -Recurse -File -Include *.ts,*.tsx
$catalogRoot = Join-Path $root 'src\data\catalog'
$changedFiles = 0
$changedRefs = 0
$missing = @()

foreach ($file in $srcFiles) {
    $original = [System.IO.File]::ReadAllText($file.FullName)
    $text = $original

    $changedRefs += $pathRule.Matches($text).Count
    $text = $pathRule.Replace($text, $pathEvaluator)

    if ($file.FullName.StartsWith($catalogRoot)) {
        $changedRefs += $bareRule.Matches($text).Count
        $text = $bareRule.Replace($text, $bareEvaluator)
    }

    if ($text -ne $original) {
        [System.IO.File]::WriteAllText($file.FullName, $text, $utf8)
        $changedFiles += 1

        foreach ($m in [regex]::Matches($text, '([a-z0-9-]+\.webp)')) {
            if (-not $existing.ContainsKey($m.Groups[1].Value)) { $missing += $m.Groups[1].Value }
        }
    }
}

Write-Host ("Files changed:      {0}" -f $changedFiles)
Write-Host ("References updated: {0}" -f $changedRefs)
if ($missing.Count -gt 0) {
    Write-Host 'WebP files referenced but not found:'
    $missing | Sort-Object -Unique | ForEach-Object { Write-Host $_ }
} else {
    Write-Host 'Every referenced WebP file exists.'
}