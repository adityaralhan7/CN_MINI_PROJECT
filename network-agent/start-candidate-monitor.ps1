param(
  [Parameter(Mandatory=$true)][string]$Username,
  [Nullable[int]]$ProxyPort = $null,
  [string]$BackendUrl = "http://localhost:5000",
  [string]$StartUrl = "http://localhost:5173"
)

$scriptRoot = $PSScriptRoot
$isProxyPortProvided = $null -ne $ProxyPort
$reusedExistingProxy = $false

$escapedUsername = [regex]::Escape($Username)
$existingUserProxy = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object {
    $_.Name -eq 'powershell.exe' -and
    $_.CommandLine -match "TARGET_USERNAME\s*=\s*'$escapedUsername'" -and
    $_.CommandLine -like '*proxy-monitor.js*'
  } |
  Select-Object -First 1

if ($existingUserProxy) {
  $cmd = [string]$existingUserProxy.CommandLine
  $portMatch = [regex]::Match($cmd, "PROXY_PORT\s*=\s*'(?<port>\d+)'")
  if ($portMatch.Success) {
    $runningPort = [int]$portMatch.Groups['port'].Value
    $portIsListening = Get-NetTCPConnection -LocalPort $runningPort -State Listen -ErrorAction SilentlyContinue
    if ($portIsListening) {
      $ProxyPort = $runningPort
      $isProxyPortProvided = $true
      $reusedExistingProxy = $true
      Write-Host "Reusing running proxy for user $Username on port $ProxyPort"
    }
  }
}

if (-not $ProxyPort) {
  $sum = 0
  foreach ($ch in $Username.ToCharArray()) {
    $sum += [int][char]$ch
  }
  # Deterministic per-user port in range 8900-9099.
  $ProxyPort = 8900 + ($sum % 200)
}

if ($isProxyPortProvided) {
  if (-not $reusedExistingProxy) {
    $existing = Get-NetTCPConnection -LocalPort $ProxyPort -State Listen -ErrorAction SilentlyContinue
    if ($existing) {
      Write-Error "Proxy port $ProxyPort is already in use. Choose another port with -ProxyPort."
      exit 1
    }
  }
} else {
  $attempts = 0
  while ($attempts -lt 200) {
    $existing = Get-NetTCPConnection -LocalPort $ProxyPort -State Listen -ErrorAction SilentlyContinue
    if (-not $existing) {
      break
    }
    $ProxyPort++
    if ($ProxyPort -gt 9099) {
      $ProxyPort = 8900
    }
    $attempts++
  }

  if ($attempts -ge 200) {
    Write-Error "No free proxy port found in range 8900-9099."
    exit 1
  }
}

$proxyNodeScript = Join-Path $scriptRoot "proxy-monitor.js"
$stableProxyScript = Join-Path $scriptRoot "start-proxy-stable.ps1"
$browserScript = Join-Path $scriptRoot "start-monitored-browser.ps1"

$nodePaths = @(
  "C:\Program Files\nodejs\node.exe",
  "C:\Program Files (x86)\nodejs\node.exe"
)

$nodePath = $null
foreach ($path in $nodePaths) {
  if (Test-Path $path) {
    $nodePath = $path
    break
  }
}

if (-not $nodePath) {
  Write-Error "Node.js executable not found. Install Node.js first."
  exit 1
}

if (-not (Test-Path $proxyNodeScript)) {
  Write-Error "Cannot find proxy script: $proxyNodeScript"
  exit 1
}

if (-not (Test-Path $stableProxyScript)) {
  Write-Error "Cannot find stable proxy launcher: $stableProxyScript"
  exit 1
}

function Wait-ForProxyPort {
  param(
    [Parameter(Mandatory=$true)][int]$Port,
    [int]$TimeoutSeconds = 20
  )

  $checks = [Math]::Max(1, $TimeoutSeconds * 2)
  for ($i = 0; $i -lt $checks; $i++) {
    $listening = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    if ($listening) {
      return $true
    }
    Start-Sleep -Milliseconds 500
  }

  return $false
}

if (-not $reusedExistingProxy) {
  Write-Host "Starting dedicated proxy for user: $Username on port $ProxyPort"

  # Start-Process joins arguments into a command line string; quote values that can contain spaces.
  $quotedStableProxyScript = '"' + $stableProxyScript + '"'
  $quotedUsername = '"' + $Username + '"'
  $quotedBackendUrl = '"' + $BackendUrl + '"'

  Start-Process -FilePath "powershell.exe" -ArgumentList @(
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    $quotedStableProxyScript,
    '-Username',
    $quotedUsername,
    '-ProxyPort',
    $ProxyPort,
    '-BackendUrl',
    $quotedBackendUrl
  ) -WindowStyle Hidden

  if (-not (Wait-ForProxyPort -Port $ProxyPort -TimeoutSeconds 20)) {
    Write-Error "Proxy failed to start on 127.0.0.1:$ProxyPort within timeout."
    exit 1
  }
}

Write-Host "Starting isolated browser profile for user: $Username"
& $browserScript -ProxyHost "127.0.0.1" -ProxyPort $ProxyPort -StartUrl $StartUrl -ProfileName ("exam-profile-" + $Username)

Write-Host ""
Write-Host "Monitoring started."
Write-Host "Username: $Username"
Write-Host "Proxy: 127.0.0.1:$ProxyPort"
Write-Host "App URL: $StartUrl"
Write-Host "Browser profile: exam-profile-$Username"
