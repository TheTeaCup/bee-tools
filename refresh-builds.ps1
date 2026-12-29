$ErrorActionPreference = 'Stop'
$builds = @()
$marker = ''
do {
  [xml]$page = (Invoke-WebRequest -Uri ("https://dashcam-firmware.s3.amazonaws.com/?prefix=bee%2F20&marker=" + [uri]::EscapeDataString($marker))).Content
  $items = @($page.ListBucketResult.Contents)
  foreach ($item in $items) {
    if ($item.Key -cmatch '^bee/(20\d\d-\d\d-\d\d)_(\d+-\d+-\d+)\.raucb$') {
      $builds += ,@($Matches[1],$Matches[2].Replace('-','.'),[long]$item.Size)
    }
  }
  if (!$items[-1].Key -or $marker -eq $items[-1].Key) { throw 'Incomplete catalog' }
  $marker = $items[-1].Key
} while ($page.ListBucketResult.IsTruncated -eq 'true')
if (!$builds.Count) { throw 'Empty catalog' }
$json = ConvertTo-Json -InputObject $builds -Compress
Set-Content -LiteralPath "$PSScriptRoot/web/builds.js" -Value "const beeBuilds = $json" -Encoding utf8
$builds.Count
