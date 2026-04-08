let currentTabId = null;
let currentTabUrl = '';
let currentStart = Date.now();

async function getConfig() {
  const data = await chrome.storage.local.get(['trackerEnabled', 'backendUrl', 'token', 'sessionId']);
  return {
    trackerEnabled: Boolean(data.trackerEnabled),
    backendUrl: data.backendUrl || 'http://localhost:5000',
    token: data.token || '',
    sessionId: data.sessionId || '',
  };
}

async function sendActivity(websiteUrl, startMs, endMs, eventType) {
  const config = await getConfig();
  if (!config.trackerEnabled || !config.token || !config.sessionId || !websiteUrl) return;

  await fetch(`${config.backendUrl}/activity`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.token}`,
    },
    body: JSON.stringify({
      sessionId: config.sessionId,
      websiteUrl,
      startTime: new Date(startMs).toISOString(),
      endTime: new Date(endMs).toISOString(),
      timestamp: new Date().toISOString(),
      referrer: '',
      eventType,
    }),
  }).catch(() => {});
}

async function handleSwitch(nextTabId, nextUrl) {
  const now = Date.now();
  if (currentTabId !== null && currentTabUrl) {
    await sendActivity(currentTabUrl, currentStart, now, 'TAB_SWITCH');
  }

  currentTabId = nextTabId;
  currentTabUrl = nextUrl || '';
  currentStart = now;
}

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  const nextUrl = tab?.url || '';
  await handleSwitch(tabId, nextUrl);
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active && tab.url) {
    if (currentTabId === null) {
      currentTabId = tabId;
      currentTabUrl = tab.url;
      currentStart = Date.now();
      return;
    }

    if (currentTabId === tabId) {
      currentTabUrl = tab.url;
      return;
    }

    await handleSwitch(tabId, tab.url);
  }
});

chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    const now = Date.now();
    if (currentTabId !== null && currentTabUrl) {
      await sendActivity(currentTabUrl, currentStart, now, 'WINDOW_BLUR');
      currentStart = now;
    }
  }
});
