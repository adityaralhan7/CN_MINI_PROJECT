const backendUrlInput = document.getElementById('backendUrl');
const sessionIdInput = document.getElementById('sessionId');
const tokenInput = document.getElementById('token');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');

async function loadConfig() {
  const data = await chrome.storage.local.get(['backendUrl', 'sessionId', 'token']);
  backendUrlInput.value = data.backendUrl || 'http://localhost:5000';
  sessionIdInput.value = data.sessionId || '';
  tokenInput.value = data.token || '';
}

startBtn.addEventListener('click', async () => {
  await chrome.storage.local.set({
    backendUrl: backendUrlInput.value.trim() || 'http://localhost:5000',
    sessionId: sessionIdInput.value.trim(),
    token: tokenInput.value.trim(),
    trackerEnabled: true,
  });
  window.close();
});

stopBtn.addEventListener('click', async () => {
  await chrome.storage.local.set({ trackerEnabled: false });
  window.close();
});

loadConfig();
