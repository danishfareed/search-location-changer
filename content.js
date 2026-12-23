// Runs in the extension's isolated world. Passes the saved location to inject.js,
// which runs in the page's world and has no access to extension storage.
async function publishLocation() {
    const { enabled, lat, lng } = await chrome.storage.local.get(['enabled', 'lat', 'lng']);
    window.postMessage({
        source: 'search-location-changer',
        location: enabled ? { lat, lng } : null
    }, '*');
}

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (changes.enabled || changes.lat || changes.lng)) publishLocation();
});

publishLocation();
