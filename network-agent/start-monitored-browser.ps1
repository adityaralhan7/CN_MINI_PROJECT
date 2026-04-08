param(
  [string]$ProxyHost = "127.0.0.1",
  [int]$ProxyPort = 8899,
  [string]$StartUrl = "http://localhost:5173",
  [string]$ProfileName = "exam-proxy-profile",
  [switch]$BypassLocalhost = $true
)

$chromePaths = @(
  "C:\Program Files\Google\Chrome\Application\chrome.exe",
  "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
)

$edgePaths = @(
  "C:\Program Files\Microsoft\Edge\Application\msedge.exe",
  "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
)

$browserPath = $null
foreach ($path in $chromePaths + $edgePaths) {
  if (Test-Path $path) {
    $browserPath = $path
    break
  }
}

if (-not $browserPath) {
  Write-Error "No Chrome/Edge executable found. Install Chrome or Edge first."
  exit 1
}

$safeProfileName = ($ProfileName -replace '[^a-zA-Z0-9_-]', '-')
$profileDir = Join-Path $env:TEMP $safeProfileName
if (-not (Test-Path $profileDir)) {
  New-Item -ItemType Directory -Path $profileDir | Out-Null
}

# Ensure old monitored browser processes using the same profile are closed,
# otherwise Chrome can keep stale proxy flags from a previous launch.
$escapedProfileDir = [regex]::Escape($profileDir)
$staleBrowserProcs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object {
    ($_.Name -eq 'chrome.exe' -or $_.Name -eq 'msedge.exe') -and
    $_.CommandLine -match $escapedProfileDir
  }

foreach ($proc in $staleBrowserProcs) {
  Stop-Process -Id $proc.ProcessId -Force -ErrorAction SilentlyContinue
}

if ($staleBrowserProcs) {
  Start-Sleep -Milliseconds 500
}

$proxyValue = "http://$ProxyHost`:$ProxyPort"

Write-Host "Launching monitored browser: $browserPath"
Write-Host "Proxy forced to: $proxyValue"
Write-Host "Profile dir: $profileDir"

$browserArgs = @(
  "--user-data-dir=$profileDir",
  "--proxy-server=$proxyValue",
  "--disable-quic",
  "--new-window"
)

if ($BypassLocalhost) {
  # Keep local app/backend reachable without DNS/proxy failures.
  $browserArgs += "--proxy-bypass-list=localhost;127.0.0.1;::1"
}

$browserArgs += $StartUrl

Start-Process -FilePath $browserPath -ArgumentList $browserArgs
