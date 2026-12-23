# Chrome Location Changer Extension
![Version](https://img.shields.io/badge/version-1.1.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

A premium, open-source Google Chrome extension that lets you choose the location Google Search and Google Maps see. Works entirely out of the box with zero configuration required.

## Features
- 🌍 **Search anywhere:** Find any city, street or place as you type, or paste coordinates such as `25.0786, 55.1352`.
- 📍 **Interactive map:** Click the map or drag the pin to fine-tune the spot.
- 🔁 **Recent locations:** Switch back to a place you used before with one click.
- 👀 **Clear status:** The popup always says which location Google sees.
- 🔓 **No API keys:** The map and search use free OpenStreetMap services.
- 🔒 **Minimal permissions:** Runs on `google.com` only.

## Installation
1. Clone or download this repository.
2. Open Google Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** using the toggle switch in the top right corner.
4. Click the **Load unpacked** button.
5. Select the directory containing this extension (`search-location-changer`).

## Usage
1. Click the extension icon in your browser toolbar.
2. Search for a place, click the map, or type coordinates.
3. Click **Use this location**. Open Google Search tabs reload with the new location.
4. Use the switch at the top to go back to your real location at any time.

Your IP address does not change, so Google may still use it as a hint in some results.

## How it works
The extension uses Manifest V3 and runs on `google.com` pages only. While the override is on:

- `service-worker.js` adds an `x-geo` header with your chosen coordinates to requests to Google.
- `inject.js` runs in the page before Google's own scripts and answers `navigator.geolocation` requests with the same coordinates. `content.js` passes it the location from `chrome.storage.local`.

## Map and search services
- **Map:** [OpenFreeMap](https://openfreemap.org) tiles drawn with [MapLibre GL JS](https://maplibre.org) (bundled in `lib/`, version 6.23.1, BSD-3-Clause).
- **Search:** [Photon](https://photon.komoot.io) by komoot. It is free under fair use, so please don't use it for bulk lookups.
- **Data:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.

## Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

## License
This project is open-source and available under the [MIT License](LICENSE).
