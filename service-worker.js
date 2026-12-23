import { DEFAULT_PLACE, encodeXGeo, isValidLocation, wrapLongitude } from './location.js';

const RULE_ID = 1;

function xGeoRule(lat, lng) {
    return {
        id: RULE_ID,
        priority: 1,
        action: {
            type: 'modifyHeaders',
            requestHeaders: [{ header: 'x-geo', operation: 'set', value: encodeXGeo(lat, lng) }]
        },
        condition: {
            requestDomains: ['google.com'],
            resourceTypes: ['main_frame', 'sub_frame', 'xmlhttprequest', 'ping']
        }
    };
}

// Make the header rule and the badge match what is saved.
async function applySavedState() {
    const { enabled, lat, lng } = await chrome.storage.local.get(['enabled', 'lat', 'lng']);
    const active = Boolean(enabled) && isValidLocation(lat, lng);

    // Dynamic rules survive a browser restart. Session rules do not.
    await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [RULE_ID],
        addRules: active ? [xGeoRule(lat, lng)] : []
    });
    await chrome.action.setBadgeBackgroundColor({ color: '#0f766e' });
    await chrome.action.setBadgeText({ text: active ? 'ON' : '' });
    return active;
}

async function reloadSearchTabs() {
    const tabs = await chrome.tabs.query({ url: '*://*.google.com/search*' });
    await Promise.allSettled(tabs.map((tab) => chrome.tabs.reload(tab.id)));
}

// Version 1.0 could save coordinates outside the valid range (the map let you scroll past ±180°).
async function repairSavedLocation() {
    const { lat, lng } = await chrome.storage.local.get(['lat', 'lng']);
    if (lat === undefined || isValidLocation(lat, lng)) return;

    const wrapped = wrapLongitude(lng);
    await chrome.storage.local.set(isValidLocation(lat, wrapped)
        ? { lng: wrapped }
        : { enabled: false, lat: DEFAULT_PLACE.lat, lng: DEFAULT_PLACE.lng });
}

// One change at a time, so quick on/off clicks cannot finish out of order.
let queue = Promise.resolve();
function enqueue(task) {
    queue = queue.then(task).catch((error) => console.error('Could not apply location:', error));
}

chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    const toggled = Boolean(changes.enabled?.oldValue) !== Boolean(changes.enabled?.newValue);
    const moved = Boolean(changes.lat || changes.lng);
    if (!toggled && !moved) return;

    enqueue(async () => {
        // The rule has to be in place before the reload, or the page loads with the old location.
        const active = await applySavedState();
        if (toggled || active) await reloadSearchTabs();
    });
});

chrome.runtime.onInstalled.addListener(() => enqueue(repairSavedLocation));

// Having this listener is what makes Chrome start the worker at launch, which restores the badge.
chrome.runtime.onStartup.addListener(() => {});

enqueue(applySavedState);
