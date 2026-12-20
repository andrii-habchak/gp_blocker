import { validate } from '../lib/patterns.js';

const $ = (id) => document.getElementById(id);

function fileAccessAllowed() {
  return new Promise((resolve) => chrome.extension.isAllowedFileSchemeAccess(resolve));
}

function renderLog(log) {
  const list = $('log');
  list.replaceChildren();
  if (log.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No events yet.';
    list.append(li);
    return;
  }
  for (const entry of [...log].reverse()) {
    const li = document.createElement('li');
    const time = document.createElement('time');
    time.textContent = new Date(entry.ts).toLocaleTimeString();
    const tag = document.createElement('span');
    tag.className = `tag ${entry.action}`;
    tag.textContent = entry.action;
    const url = document.createElement('span');
    url.className = 'url';
    url.textContent = entry.url;
    url.title = entry.url;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'Copy';
    copy.addEventListener('click', () => navigator.clipboard.writeText(entry.url));
    li.append(time, tag, url, copy);
    list.append(li);
  }
}

function renderEnabled(enabled) {
  $('enabled').checked = enabled;
  $('enabledLabel').textContent = enabled ? 'On' : 'Off';
}

async function load() {
  const s = await chrome.storage.local.get({
    enabled: false,
    capture: false,
    fallbackPatterns: [],
    log: []
  });
  renderEnabled(s.enabled);
  $('capture').checked = s.capture;
  $('fallback').value = s.fallbackPatterns.join('\n');
  renderLog(s.log);
  $('fileWarning').hidden = await fileAccessAllowed();

  const commands = await chrome.commands.getAll();
  const toggle = commands.find((c) => c.name === 'toggle-enabled');
  $('shortcut').textContent = toggle && toggle.shortcut ? toggle.shortcut : 'not set';
}

$('enabled').addEventListener('change', (e) => {
  chrome.storage.local.set({ enabled: e.target.checked });
  renderEnabled(e.target.checked);
});

$('capture').addEventListener('change', (e) => {
  chrome.storage.local.set({ capture: e.target.checked });
});

$('clearLog').addEventListener('click', async () => {
  await chrome.storage.local.set({ log: [] });
  renderLog([]);
});

$('saveFallback').addEventListener('click', async () => {
  const lines = $('fallback').value.split('\n').map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    const error = validate(line);
    if (error) {
      $('fallbackStatus').textContent = `Invalid: ${line} (${error})`;
      return;
    }
  }
  await chrome.storage.local.set({ fallbackPatterns: lines });
  $('fallbackStatus').textContent = 'Saved.';
});

$('openShortcuts').addEventListener('click', () => {
  chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
});

$('openDetails').addEventListener('click', () => {
  chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.enabled) renderEnabled(changes.enabled.newValue);
  if (changes.log) renderLog(changes.log.newValue || []);
});

load();
