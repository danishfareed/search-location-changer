// Runs in the page's world before any page script. Answers geolocation requests with the
// chosen location while the override is on, and hands them to the browser while it is off.
(() => {
    if (!navigator.geolocation) return;

    let override = null; // { lat, lng } while the override is on
    let markLoaded;
    const loaded = new Promise((resolve) => { markLoaded = resolve; });

    const native = {
        getCurrentPosition: Geolocation.prototype.getCurrentPosition,
        watchPosition: Geolocation.prototype.watchPosition,
        clearWatch: Geolocation.prototype.clearWatch
    };

    // Real browser types, so page code that checks `instanceof` or serialises them keeps working.
    function build(type, values) {
        const object = Object.create(type.prototype);
        for (const [key, value] of Object.entries(values)) {
            Object.defineProperty(object, key, { value, enumerable: true });
        }
        Object.defineProperty(object, 'toJSON', { value: () => ({ ...values }) });
        return object;
    }

    function overriddenPosition() {
        return build(GeolocationPosition, {
            coords: build(GeolocationCoordinates, {
                latitude: override.lat,
                longitude: override.lng,
                accuracy: 10,
                altitude: null,
                altitudeAccuracy: null,
                heading: null,
                speed: null
            }),
            timestamp: Date.now()
        });
    }

    // --- Geolocation ---
    const watches = new Map();
    let nextWatchId = 1;

    function startWatch(id) {
        const watch = watches.get(id);
        if (!watch) return;
        if (override) {
            setTimeout(() => {
                if (watches.has(id) && override) watch.success(overriddenPosition());
            });
        } else {
            watch.nativeId = native.watchPosition.call(navigator.geolocation, watch.success, watch.error, watch.options);
        }
    }

    function stopNativeWatch(watch) {
        if (watch.nativeId === undefined) return;
        native.clearWatch.call(navigator.geolocation, watch.nativeId);
        watch.nativeId = undefined;
    }

    Geolocation.prototype.getCurrentPosition = function getCurrentPosition(success, error, options) {
        // Let the browser raise its own error for a bad call.
        if (typeof success !== 'function') return native.getCurrentPosition.apply(this, arguments);
        loaded.then(() => {
            if (override) setTimeout(success, 0, overriddenPosition());
            else native.getCurrentPosition.call(this, success, error, options);
        });
    };

    Geolocation.prototype.watchPosition = function watchPosition(success, error, options) {
        if (typeof success !== 'function') return native.watchPosition.apply(this, arguments);
        const id = nextWatchId++;
        watches.set(id, { success, error, options, nativeId: undefined });
        loaded.then(() => startWatch(id));
        return id;
    };

    Geolocation.prototype.clearWatch = function clearWatch(id) {
        const watch = watches.get(id);
        if (!watch) return;
        stopNativeWatch(watch);
        watches.delete(id);
    };

    // --- Permissions: Google checks this before asking for a position ---
    if (window.Permissions) {
        const nativeQuery = Permissions.prototype.query;
        const nativeState = Object.getOwnPropertyDescriptor(PermissionStatus.prototype, 'state').get;

        Permissions.prototype.query = async function query(descriptor) {
            const status = await nativeQuery.apply(this, arguments);
            if (descriptor?.name === 'geolocation') {
                await loaded;
                Object.defineProperty(status, 'state', {
                    configurable: true,
                    get: () => (override ? 'granted' : nativeState.call(status))
                });
            }
            return status;
        };
    }

    // --- Updates from content.js ---
    window.addEventListener('message', (event) => {
        if (event.source !== window || event.data?.source !== 'search-location-changer') return;
        event.stopImmediatePropagation(); // Not meant for the page's own message handlers.

        const next = event.data.location;
        const firstUpdate = markLoaded !== null;
        override = Number.isFinite(next?.lat) && Number.isFinite(next?.lng) ? { lat: next.lat, lng: next.lng } : null;

        if (firstUpdate) {
            markLoaded();
            markLoaded = null;
            return;
        }
        for (const [id, watch] of watches) {
            stopNativeWatch(watch);
            startWatch(id);
        }
    });
})();
