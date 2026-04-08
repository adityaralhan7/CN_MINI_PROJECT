# Network Proxy Monitor (No Extension)

This monitor captures active destination hosts through a local HTTP/HTTPS proxy and sends logs to backend `/activity`.

## Why this mode

A normal web app cannot read other browser tabs directly. Proxy mode is networking-based and can capture visited hosts without browser extension.

## Run

```powershell
cd network-agent
$env:BACKEND_URL="http://localhost:5000"
$env:SESSION_ID="<student_session_id>"
$env:TOKEN="<student_jwt_token>"
$env:PROXY_PORT="8888"
node proxy-monitor.js
```

## Browser proxy setup

Set browser/system proxy to:

- Host: `127.0.0.1`
- Port: `8888`

Now external destinations (including chat.openai.com, gemini.google.com) will be logged and visible in admin dashboard session summary and timeline.
