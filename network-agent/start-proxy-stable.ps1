param(
  [Parameter(Mandatory=$true)][string]$Username,
  [int]$ProxyPort = 8900,
  [string]$BackendUrl = "http://localhost:5000"
)

$ErrorActionPreference = 'Continue'

while ($true) {
  try {
    $conn = Get-NetTCPConnection -LocalPort $ProxyPort -State Listen -ErrorAction SilentlyContinue
    if ($conn) {
      $pids = $conn | Select-Object -ExpandProperty OwningProcess -Unique
      foreach ($pidVal in $pids) {
        Stop-Process -Id $pidVal -Force -ErrorAction SilentlyContinue
      }
    }

    Remove-Item Env:SESSION_ID -ErrorAction SilentlyContinue
    Remove-Item Env:TOKEN -ErrorAction SilentlyContinue
    $env:TARGET_USERNAME = $Username
    $env:BACKEND_URL = $BackendUrl
    $env:PROXY_PORT = "$ProxyPort"

    Write-Host "[stable-proxy] starting for $Username on 127.0.0.1:$ProxyPort"
    node "$PSScriptRoot\proxy-monitor.js"
  } catch {
    Write-Host "[stable-proxy] crash: $($_.Exception.Message)"
  }

  Write-Host "[stable-proxy] restarting in 2s..."
  Start-Sleep -Seconds 2
}
