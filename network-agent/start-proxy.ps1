param(
  [string]$SessionId,
  [string]$Token,
  [string]$TargetUsername,
  [string]$BackendUrl = "http://localhost:5000",
  [int]$ProxyPort = 8899
)

if ($SessionId -and $Token) {
  $env:SESSION_ID = $SessionId
  $env:TOKEN = $Token
  Remove-Item Env:TARGET_USERNAME -ErrorAction SilentlyContinue
  Write-Host "Starting proxy in manual session mode"
} else {
  Remove-Item Env:SESSION_ID -ErrorAction SilentlyContinue
  Remove-Item Env:TOKEN -ErrorAction SilentlyContinue
  if ($TargetUsername) {
    $env:TARGET_USERNAME = $TargetUsername
    Write-Host "Starting proxy in auto mode for username: $TargetUsername"
  } else {
    Remove-Item Env:TARGET_USERNAME -ErrorAction SilentlyContinue
    Write-Host "Starting proxy in auto mode for latest active student session"
  }
}

$env:BACKEND_URL = $BackendUrl
$env:PROXY_PORT = "$ProxyPort"

node "$PSScriptRoot\proxy-monitor.js"
