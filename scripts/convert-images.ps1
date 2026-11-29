$ErrorActionPreference = 'Stop'

$maxWidth = 1200
$quality = 80

$root = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root 'public\assets'
$backup = Join-Path (Split-Path -Parent $root) 'assalafi-gadgets-image-backup'
$mapFile = Join-Path $backup 'image-map.csv'

if (-not (Test-Path $backup)) {
    Copy-Item -Path $assets -Destination $backup -Recurse
    Write-Host "Originals backed up to $backup"
} else {
    Write-Host "Backup folder already exists, leaving it untouched"
}

$files = Get-ChildItem -Path $assets -Recurse -File -Include *.png,*.jpg,*.jpeg
$rows = @()
$beforeBytes = 0
$afterBytes = 0
$failed = @()

foreach ($file in $files) {
    $slug = ($file.BaseName.ToLower() -replace '[^a-z0-9]+', '-').Trim('-')
    $target = Join-Path $file.DirectoryName ($slug + '.webp')

    & ffmpeg -hide_banner -loglevel error -y -i $file.FullName -vf "scale='min($maxWidth,iw)':-2" -c:v libwebp -quality $quality -compression_level 6 $target

    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $target)) {
        $failed += $file.FullName
        continue
    }

    $beforeBytes += $file.Length
    $afterBytes += (Get-Item $target).Length

    $oldWeb = $file.FullName.Substring($assets.Length).Replace('\', '/')
    $newWeb = $target.Substring($assets.Length).Replace('\', '/')
    $rows += [pscustomobject]@{ Old = "/assets$oldWeb"; New = "/assets$newWeb" }
}

$rows | Export-Csv -Path $mapFile -NoTypeInformation

Write-Host ""
Write-Host ("Converted: {0} files" -f $rows.Count)
Write-Host ("Before:    {0} MB" -f [math]::Round($beforeBytes / 1MB, 1))
Write-Host ("After:     {0} MB" -f [math]::Round($afterBytes / 1MB, 1))
if ($failed.Count -gt 0) {
    Write-Host "FAILED:"
    $failed | ForEach-Object { Write-Host $_ }
}