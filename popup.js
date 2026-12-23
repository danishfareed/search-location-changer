import { DEFAULT_PLACE, formatCoordinates, isValidLocation, parseCoordinates } from './location.js';
import { describeLocation, searchPlaces } from './places.js';

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/bright';
const MAP_TIMEOUT_MS = 12000;
const SEARCH_DELAY_MS = 300;
const MAX_RECENTS = 5;

const ui = Object.fromEntries([
    'status', 'statusText', 'overrideToggle', 'map', 'mapError', 'retryMap', 'searchInput', 'searchResults',
    'searchMessage', 'placeName', 'placeDetail', 'applyForm', 'coordinates', 'coordinatesError', 'applyButton',
    'recents', 'recentsList', 'clearRecents'
].map((id) => [id, document.getElementById(id)]));

// `active` is what Google gets. `selected` is where the pin is. They differ until the user applies.
let active = { enabled: false, ...DEFAULT_PLACE };
let selected = { ...DEFAULT_PLACE };
let recents = [];

const samePlace = (a, b) => formatCoordinates(a.lat, a.lng) === formatCoordinates(b.lat, b.lng);
const placeLabel = (place) => place.name || formatCoordinates(place.lat, place.lng);

// --- Rendering ---

function renderStatus() {
    ui.status.classList.toggle('is-on', active.enabled);
    ui.overrideToggle.checked = active.enabled;
    if (active.enabled) {
        const name = document.createElement('strong');
        name.textContent = placeLabel(active);
        ui.statusText.replaceChildren(active.name ? 'Google sees you in ' : 'Google sees you at ', name);
    } else {
        ui.statusText.textContent = 'Google sees your real location';
    }
}

function renderSelection() {
    ui.placeName.textContent = selected.name || (selected.lookingUp ? 'Finding this place…' : 'Unnamed place');
    ui.placeDetail.textContent = selected.detail || '';

    const edited = ui.coordinates.value !== formatCoordinates(selected.lat, selected.lng);
    const inUse = active.enabled && samePlace(active, selected) && !edited;
    ui.applyButton.disabled = inUse;
    ui.applyButton.textContent = inUse ? 'In use' : 'Use this location';
}

function renderRecents() {
    const others = recents.filter((place) => !(active.enabled && samePlace(place, active)));
    ui.recents.hidden = others.length === 0;
    ui.recentsList.replaceChildren(...others.map((place) => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'recent';
        button.textContent = placeLabel(place);
        button.title = place.detail || formatCoordinates(place.lat, place.lng);
        button.addEventListener('click', () => {
            select(place);
            applySelected();
        });
        item.append(button);
        return item;
    }));
}

function render() {
    renderStatus();
    renderSelection();
    renderRecents();
}

function showCoordinatesError(visible) {
    ui.coordinatesError.hidden = !visible;
    ui.coordinates.setAttribute('aria-invalid', String(visible));
}

// --- Choosing and applying a location ---

let lookup = null;

function select(place, { moveMap = true } = {}) {
    lookup?.abort();
    selected = { lat: place.lat, lng: place.lng, name: place.name || '', detail: place.detail || '' };
    ui.coordinates.value = formatCoordinates(selected.lat, selected.lng);
    showCoordinatesError(false);
    showOnMap(place, moveMap);
    if (!selected.name) nameSelected();
    renderSelection();
}

async function nameSelected() {
    const place = selected;
    const controller = lookup = new AbortController();
    place.lookingUp = true;
    let found = null;
    try {
        found = await describeLocation(place.lat, place.lng, controller.signal);
    } catch (error) {
        if (controller.signal.aborted) return;
        console.warn('Could not name this place:', error);
    }
    if (controller.signal.aborted) return;
    place.lookingUp = false;
    if (found) {
        Object.assign(place, found);
        await saveNameIfApplied(place);
    }
    render();
}

// The user can apply a pin before its name arrives, so fill the name in afterwards.
async function saveNameIfApplied(place) {
    if (!samePlace(active, place)) return;
    const { lat, lng, name, detail } = place;
    active = { ...active, name, detail };
    recents = recents.map((recent) => (samePlace(recent, place) ? { lat, lng, name, detail } : recent));
    await chrome.storage.local.set({ place: { name, detail }, recents });
}

// Reads the coordinates field if it was edited. Returns false if the text is not a location.
function commitCoordinates() {
    const text = ui.coordinates.value;
    if (text === formatCoordinates(selected.lat, selected.lng)) {
        showCoordinatesError(false);
        return true;
    }
    const point = parseCoordinates(text);
    if (point) select(point);
    else showCoordinatesError(true);
    return Boolean(point);
}

async function applySelected() {
    const { lat, lng, name, detail } = selected;
    const place = { lat, lng, name, detail };
    active = { enabled: true, ...place };
    recents = [place, ...recents.filter((recent) => !samePlace(recent, place))].slice(0, MAX_RECENTS);
    render();
    // The background worker reacts to this change.
    await chrome.storage.local.set({ enabled: true, lat, lng, place: { name, detail }, recents });
}

async function turnOff() {
    active = { ...active, enabled: false };
    render();
    await chrome.storage.local.set({ enabled: false });
}

ui.applyForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (commitCoordinates()) applySelected();
    else ui.coordinates.focus();
});

ui.coordinates.addEventListener('input', renderSelection);
ui.coordinates.addEventListener('change', commitCoordinates);

ui.overrideToggle.addEventListener('change', () => {
    if (!ui.overrideToggle.checked) {
        turnOff();
    } else if (commitCoordinates()) {
        applySelected();
    } else {
        ui.overrideToggle.checked = false;
        ui.coordinates.focus();
    }
});

ui.clearRecents.addEventListener('click', async () => {
    recents = [];
    renderRecents();
    ui.searchInput.focus();
    await chrome.storage.local.set({ recents });
});

// --- Map ---

let map = null;
let marker = null;

function showOnMap(place, moveMap) {
    if (!map) return;
    marker.setLngLat([place.lng, place.lat]);
    if (!moveMap) return;
    if (place.extent) {
        const [west, north, east, south] = place.extent;
        map.fitBounds([[west, south], [east, north]], { duration: 0, maxZoom: 15, padding: 24 });
    } else {
        map.jumpTo({ center: [place.lng, place.lat], zoom: Math.max(map.getZoom(), 11) });
    }
}

async function loadMap() {
    ui.mapError.hidden = true;
    map?.remove();
    map = marker = null;

    const fail = (error) => {
        console.warn('Map failed to load:', error);
        ui.mapError.hidden = false;
    };

    try {
        const maplibre = await import('./lib/maplibre-gl.mjs');
        maplibre.setWorkerUrl(chrome.runtime.getURL('lib/maplibre-gl-worker.mjs'));

        map = new maplibre.Map({
            container: ui.map,
            style: MAP_STYLE,
            center: [selected.lng, selected.lat],
            zoom: 11,
            attributionControl: false,
            dragRotate: false,
            pitchWithRotate: false,
            touchPitch: false
        });
        map.touchZoomRotate.disableRotation();
        map.keyboard.disableRotation();
        map.addControl(new maplibre.AttributionControl({ compact: false }));
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'bottom-right');

        marker = new maplibre.Marker({ color: '#1668c7', draggable: true })
            .setLngLat([selected.lng, selected.lat])
            .addTo(map);

        const selectPoint = (lngLat) => {
            const { lat, lng } = lngLat.wrap();
            select({ lat, lng }, { moveMap: false });
        };
        marker.on('dragend', () => selectPoint(marker.getLngLat()));
        map.on('click', (event) => selectPoint(event.lngLat));

        // Single tiles can fail without harm. Only report a map that never appears.
        let styleReady = false;
        const timeout = setTimeout(() => fail('timed out'), MAP_TIMEOUT_MS);
        map.on('style.load', () => { styleReady = true; });
        map.on('load', () => {
            clearTimeout(timeout);
            ui.mapError.hidden = true;
        });
        map.on('error', ({ error }) => {
            if (styleReady) return;
            clearTimeout(timeout);
            fail(error);
        });
    } catch (error) {
        map = marker = null;
        ui.map.replaceChildren();
        fail(error);
    }
}

ui.retryMap.addEventListener('click', loadMap);

// --- Search ---

let searchTimer = null;
let searchRequest = null;
let results = [];
let highlighted = -1;

function closeSearch() {
    clearTimeout(searchTimer);
    searchRequest?.abort();
    results = [];
    highlighted = -1;
    ui.searchResults.hidden = true;
    ui.searchMessage.hidden = true;
    ui.searchInput.setAttribute('aria-expanded', 'false');
    ui.searchInput.removeAttribute('aria-activedescendant');
}

function showSearchMessage(text) {
    closeSearch();
    ui.searchMessage.textContent = text;
    ui.searchMessage.hidden = false;
}

function highlight(index) {
    highlighted = index;
    [...ui.searchResults.children].forEach((option, i) => {
        option.setAttribute('aria-selected', String(i === index));
        if (i === index) option.scrollIntoView({ block: 'nearest' });
    });
    ui.searchInput.setAttribute('aria-activedescendant', `result-${index}`);
}

function chooseResult(place) {
    closeSearch();
    ui.searchInput.value = '';
    select(place);
    ui.applyButton.focus();
}

function showResults(places) {
    closeSearch();
    results = places;
    ui.searchResults.replaceChildren(...places.map((place, index) => {
        const option = document.createElement('li');
        option.id = `result-${index}`;
        option.setAttribute('role', 'option');
        const name = document.createElement('span');
        name.className = 'result-name';
        name.textContent = place.label ?? place.name;
        const detail = document.createElement('span');
        detail.className = 'result-detail';
        detail.textContent = place.detail ?? '';
        option.append(name, detail);
        option.addEventListener('mousemove', () => highlighted !== index && highlight(index));
        option.addEventListener('click', () => chooseResult(place));
        return option;
    }));
    ui.searchResults.hidden = false;
    ui.searchInput.setAttribute('aria-expanded', 'true');
    highlight(0);
}

async function runSearch(text) {
    const controller = searchRequest = new AbortController();
    try {
        const places = await searchPlaces(text, controller.signal);
        if (controller.signal.aborted) return;
        if (places.length) showResults(places);
        else showSearchMessage(`No places match “${text}”`);
    } catch (error) {
        if (controller.signal.aborted) return;
        console.warn('Search failed:', error);
        showSearchMessage("Search isn't responding. Click the map or type coordinates instead.");
    }
}

ui.searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchRequest?.abort();
    const text = ui.searchInput.value.trim();
    const point = parseCoordinates(text);
    if (point) showResults([{ ...point, label: `Go to ${formatCoordinates(point.lat, point.lng)}` }]);
    else if (text.length < 2) closeSearch();
    else searchTimer = setTimeout(runSearch, SEARCH_DELAY_MS, text);
});

ui.searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && (results.length || !ui.searchMessage.hidden)) {
        event.preventDefault(); // Close the list, not the whole popup.
        closeSearch();
    } else if (results.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        highlight((highlighted + step + results.length) % results.length);
    } else if (results.length && event.key === 'Enter') {
        event.preventDefault();
        chooseResult(results[highlighted]);
    }
});

document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('.search')) closeSearch();
});

// --- Start ---

async function start() {
    const saved = await chrome.storage.local.get(['enabled', 'lat', 'lng', 'place', 'recents']);
    if (isValidLocation(saved.lat, saved.lng)) {
        const { lat, lng, place } = saved;
        const isDefault = samePlace({ lat, lng }, DEFAULT_PLACE);
        active = { enabled: Boolean(saved.enabled), lat, lng, name: '', detail: '', ...(isDefault && DEFAULT_PLACE), ...place };
    }
    recents = saved.recents ?? [];

    select(active);
    render();
    loadMap();
    ui.searchInput.focus();
}

start();
