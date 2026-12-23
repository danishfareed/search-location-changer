// Place lookups through Photon (https://photon.komoot.io), a free OpenStreetMap geocoder
// that allows search-as-you-type and needs no API key.

const PHOTON_URL = 'https://photon.komoot.io';
const LANGUAGE = ['en', 'de', 'fr'].find((code) => navigator.language.startsWith(code)) ?? 'en';

async function request(path, params, signal) {
    const query = new URLSearchParams({ ...params, lang: LANGUAGE });
    const timeout = AbortSignal.timeout(8000);
    const response = await fetch(`${PHOTON_URL}${path}?${query}`, {
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout
    });
    if (!response.ok) throw new Error(`Photon responded with ${response.status}`);
    return (await response.json()).features;
}

function streetAddress({ housenumber, street }) {
    return [housenumber, street].filter(Boolean).join(' ');
}

function joinDetail(name, parts) {
    return [...new Set(parts.filter(Boolean))].filter((part) => part !== name).join(', ');
}

export async function searchPlaces(text, signal) {
    const features = await request('/api/', { q: text, limit: 6 }, signal);
    const seen = new Set();
    return features.flatMap(({ properties: p, geometry }) => {
        const name = p.name || streetAddress(p);
        const detail = joinDetail(name, [streetAddress(p), p.district, p.city, p.state, p.country]);
        const key = `${name}|${detail}`;
        if (!name || seen.has(key)) return [];
        seen.add(key);
        const [lng, lat] = geometry.coordinates;
        return [{ lat, lng, name, detail, extent: p.extent }];
    });
}

// Names the area around a point, not the nearest shop, because that is what a pin on the map means.
export async function describeLocation(lat, lng, signal) {
    const [feature] = await request('/reverse', { lat, lon: lng, radius: 10, limit: 1 }, signal);
    if (!feature) return null;
    const p = feature.properties;
    const name = p.district || p.city || p.county || p.state || p.name || p.country;
    return { name, detail: joinDetail(name, [streetAddress(p), p.city, p.state, p.country]) };
}
