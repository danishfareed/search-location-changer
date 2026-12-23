// Location helpers shared by the background worker and the popup.

export const DEFAULT_PLACE = {
    lat: 40.712776,
    lng: -74.005974,
    name: 'New York',
    detail: 'United States'
};

export function isValidLocation(lat, lng) {
    return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

export function wrapLongitude(lng) {
    return Math.abs(lng) <= 180 ? lng : ((lng + 180) % 360 + 360) % 360 - 180;
}

export function formatCoordinates(lat, lng) {
    return `${Number(lat.toFixed(6))}, ${Number(lng.toFixed(6))}`;
}

const COORDINATES = /^\s*([+-]?\d+(?:\.\d+)?)\s*°?\s*([NS])?\s*[,;\s]\s*([+-]?\d+(?:\.\d+)?)\s*°?\s*([EW])?\s*$/i;

// Accepts "25.0786, 55.1352", "25.0786 55.1352" and "25.0786° N, 55.1352° E".
export function parseCoordinates(text) {
    const match = COORDINATES.exec(text);
    if (!match) return null;
    const [, latText, northSouth = '', lngText, eastWest = ''] = match;
    const lat = Number(latText) * (northSouth.toUpperCase() === 'S' ? -1 : 1);
    const lng = Number(lngText) * (eastWest.toUpperCase() === 'W' ? -1 : 1);
    return isValidLocation(lat, lng) ? { lat, lng } : null;
}

// Value of the x-geo request header Google Search reads a device location from.
export function encodeXGeo(lat, lng) {
    const descriptor = [
        'role: CURRENT_LOCATION',
        'producer: DEVICE_LOCATION',
        'radius: 65000',
        'latlng <',
        `  latitude_e7: ${Math.round(lat * 1e7)}`,
        `  longitude_e7: ${Math.round(lng * 1e7)}`,
        '>'
    ].join('\n');
    return `a ${btoa(descriptor)}`;
}
