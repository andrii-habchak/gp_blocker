import { DEFAULT_PATTERN, matches, redact } from './lib/patterns.js';

const DEFAULTS = {
  enabled: false,
  capture: false,
  patterns: [DEFAULT_PATTERN],
  fallbackPatterns: [],
  log: []
};
const LOG_CAP = 100;
const CAPTURE_WINDOW_MS = 30000;
const DEDUPE_MS = 2000;

const recentlyClosed = new Map();
const lastCaptured = new Map();

async function getSettings() {
  return { ...DEFAULTS, ...(await chrome.storage.local.get(Object.keys(DEFAULTS))) };
}

let logQueue = Promise.resolve();
function appendLog(entry) {
  logQueue = logQueue
    .then(async () => {
      const { log } = await chrome.storage.local.get({ log: [] });
      log.push(entry);
      await chrome.storage.local.set({ log: log.slice(-LOG_CAP) });
    })
    .catch(() => {});
  return logQueue;
}

async function trackNewTab(tab) {
  if (tab.openerTabId !== undefined) return;
  const { captureTabs = {} } = await chrome.storage.session.get('captureTabs');
  captureTabs[tab.id] = Date.now();
  await chrome.storage.session.set({ captureTabs });
}

async function capture(tabId, url, source) {
  const { captureTabs = {} } = await chrome.storage.session.get('captureTabs');
  const startedAt = captureTabs[tabId];
  if (!startedAt || Date.now() - startedAt > CAPTURE_WINDOW_MS) return;
  const clean = redact(url);
  if (lastCaptured.get(tabId) === clean) return;
  lastCaptured.set(tabId, clean);
  await appendLog({ ts: Date.now(), tabId, url: clean, action: 'captured', source });
}

async function handle(tabId, url, source) {
  if (!url || tabId < 0) return;
  const s = await getSettings();
  if (s.enabled && matches(url, [...s.patterns, ...s.fallbackPatterns])) {
    const now = Date.now();
    if (now - (recentlyClosed.get(tabId) ?? 0) < DEDUPE_MS) return;
    recentlyClosed.set(tabId, now);
    chrome.tabs.remove(tabId).catch(() => {});
    await appendLog({ ts: now, tabId, url: redact(url), action: 'blocked', source });
    return;
  }
  if (s.capture) await capture(tabId, url, source);
}

async function updateBadge() {
  const { enabled, capture: capturing } = await getSettings();
  const text = enabled ? 'ON' : capturing ? 'CAP' : 'OFF';
  const color = enabled ? '#2e7d32' : capturing ? '#ef6c00' : '#757575';
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color });
}

async function toggleEnabled() {
  const { enabled } = await getSettings();
  await chrome.storage.local.set({ enabled: !enabled });
}

chrome.tabs.onCreated.addListener(async (tab) => {
  const s = await getSettings();
  if (s.capture) await trackNewTab(tab);
  await handle(tab.id, tab.pendingUrl || tab.url, 'tabs.onCreated');
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url) handle(tabId, changeInfo.url, 'tabs.onUpdated');
});

chrome.webNavigation.onBeforeNavigate.addListener((d) => {
  if (d.frameId === 0) handle(d.tabId, d.url, 'webNavigation.onBeforeNavigate');
});

chrome.webNavigation.onCommitted.addListener((d) => {
  if (d.frameId === 0) handle(d.tabId, d.url, 'webNavigation.onCommitted');
});

chrome.tabs.onRemoved.addListener((tabId) => {
  recentlyClosed.delete(tabId);
  lastCaptured.delete(tabId);
});

chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-enabled') toggleEnabled();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.enabled || changes.capture)) updateBadge();
});

chrome.runtime.onInstalled.addListener(updateBadge);
chrome.runtime.onStartup.addListener(updateBadge);
updateBadge();
