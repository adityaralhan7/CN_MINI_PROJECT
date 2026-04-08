param(
  [Parameter(Mandatory=$true)][string]$Username,
  [Nullable[int]]$ProxyPort = $null,
  [string]$BackendUrl = "http://localhost:5000",
  [string]$StartUrl = "http://localhost:5173"
)

$scriptPath = Join-Path $PSScriptRoot "network-agent\start-candidate-monitor.ps1"
$backendDir = Join-Path $PSScriptRoot "backend"
$frontendDir = Join-Path $PSScriptRoot "frontend"

function Test-PortListening([int]$Port) {
  $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  return $null -ne $conn
}

function Start-ServiceIfNeeded([string]$Name, [int]$Port, [string]$DirPath, [string]$Command) {
  if (Test-PortListening -Port $Port) {
    Write-Host "$Name already running on port $Port"
    return
  }

  if (-not (Test-Path $DirPath)) {
    Write-Error "$Name directory not found: $DirPath"
    exit 1
  }

  Write-Host "Starting $Name on port $Port"
  Start-Process -FilePath "powershell.exe" -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', "Set-Location '$DirPath'; $Command") -WindowStyle Hidden

  $maxChecks = 30
  for ($i = 0; $i -lt $maxChecks; $i++) {
    Start-Sleep -Seconds 1
    if (Test-PortListening -Port $Port) {
      Write-Host "$Name started on port $Port"
      return
    }
  }

  Write-Error "$Name failed to start on port $Port"
  exit 1
}

function Repair-FrontendIfMisconfigured {
  $conn = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue
  if (-not $conn) {
    return
  }

  $frontendPid = ($conn | Select-Object -First 1 -ExpandProperty OwningProcess)
  $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $frontendPid" -ErrorAction SilentlyContinue
  if (-not $proc) {
    return
  }

  $cmd = [string]$proc.CommandLine
  $isVitePositionalArgs = $cmd -match 'vite\\bin\\vite\.js"\s+(localhost|127\.0\.0\.1|0\.0\.0\.0)\s+5173'

  if ($isVitePositionalArgs) {
    Write-Host "Detected misconfigured frontend process. Restarting Vite with proper flags..."
    Stop-Process -Id $frontendPid -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
  }
}

if (-not (Test-Path $scriptPath)) {
  Write-Error "Cannot find script: $scriptPath"
  exit 1
}

Start-ServiceIfNeeded -Name "Backend" -Port 5000 -DirPath $backendDir -Command "npm run dev"
Repair-FrontendIfMisconfigured
Start-ServiceIfNeeded -Name "Frontend" -Port 5173 -DirPath $frontendDir -Command "npm run dev -- --host=localhost --port=5173"

& $scriptPath -Username $Username -ProxyPort $ProxyPort -BackendUrl $BackendUrl -StartUrl $StartUrl
