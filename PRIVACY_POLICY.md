# Privacy Policy for Search Location Changer

**Last Updated: December 22, 2026**
**Extension Version: 1.1.0**

---

## 1. Introduction

This Privacy Policy describes how the **Search Location Changer** Chrome extension ("the Extension", "we", "our", or "us") handles user data. We are committed to protecting your privacy and being fully transparent about our data practices.

Search Location Changer is a browser extension that allows users to override their HTML5 Geolocation and Google Search location by specifying custom latitude and longitude coordinates. This policy covers all data handling, storage, permissions, and third-party interactions associated with the Extension.

---

## 2. Developer Information

- **Developer:** Danish Mohammed
- **Contact:** For any privacy-related questions or concerns, please open an issue on our [GitHub repository](https://github.com/danishfareed/search-location-changer)
- **Source Code:** The complete source code is publicly available at [https://github.com/danishfareed/search-location-changer](https://github.com/danishfareed/search-location-changer)

---

## 3. Data Collection and Usage

### 3.1 What Data We Store

The Extension stores the following data **locally on your device only**, using Chrome's built-in `chrome.storage.local` API:

| Data Item | Type | Purpose | Default Value |
|---|---|---|---|
| **Enabled/Disabled State** | Boolean (`true`/`false`) | Remembers whether the location override is currently active | `false` |
| **Latitude** | Number (float) | The latitude coordinate you have chosen | `40.712776` (New York City) |
| **Longitude** | Number (float) | The longitude coordinate you have chosen | `-74.005974` (New York City) |
| **Place name** | Text | The name shown for your chosen coordinates | New York |
| **Recent locations** | List of up to 5 places | Lets you switch back to a place you used before | Empty |

### 3.2 What Data We Do NOT Collect

We want to be absolutely clear about what we **do not** do:

- ❌ We do **not** collect any personally identifiable information (PII)
- ❌ We do **not** collect your real/actual geolocation
- ❌ We do **not** collect your browsing history or browsing activity
- ❌ We do **not** collect your IP address
- ❌ We do **not** collect any usage analytics or telemetry
- ❌ We do **not** use cookies or tracking technologies
- ❌ We do **not** collect your search queries
- ❌ We do **not** track which websites you visit
- ❌ We do **not** store any data on external servers
- ❌ We do **not** collect any data for advertising purposes
- ❌ We do **not** collect or process authentication credentials or financial information

### 3.3 Data Storage Location

All data is stored **exclusively on your local device** within Chrome's extension storage. No data is ever transmitted to, stored on, or processed by any server owned or operated by us.

### 3.4 Data Retention

Your settings and recent locations persist in Chrome's local storage until:

- You uninstall the Extension (all data is automatically removed by Chrome)
- You manually clear your browser's extension data
- You choose a different location, or press **Clear** next to your recent locations, in the Extension's popup

---

## 4. Permissions Explained

The Extension requires the following Chrome permissions to function. Below is a detailed explanation of why each permission is necessary:

### 4.1 `storage`
- **What it does:** Allows the Extension to save and retrieve data using Chrome's `chrome.storage.local` API.
- **Why it's needed:** To keep your chosen location, your recent locations and the on/off state across browser sessions. Without this permission, you would need to re-enter your coordinates every time you open the browser.
- **Data stored:** Only the items listed in Section 3.1.

### 4.2 `declarativeNetRequestWithHostAccess`
- **What it does:** Allows the Extension to modify HTTP request headers using declarative rules, without intercepting or reading the actual content of your network traffic. It only works on sites covered by the host permission below.
- **Why it's needed:** To add a custom `x-geo` header to requests sent to `google.com`. This header contains an encoded representation of your chosen coordinates, which tells Google Search to return results as if you were searching from that location. The header is only added while the override is on.
- **Scope:** This rule applies **only** to requests to `google.com` domains. No other websites' requests are modified.
- **What it does NOT do:** The Extension does **not** read, log, or store any of your network traffic, request bodies, response bodies, or any other HTTP data.

### 4.3 `*://*.google.com/*` (Host Permission)
- **What it does:** Lets the Extension run on `google.com` pages, such as Google Search and Google Maps. It does not run on any other website.
- **Why it's needed:** To answer location requests from Google pages with your chosen coordinates, to add the header described above, and to reload open Google Search tabs when you change your location so the results update.
- **What it does NOT do:** The Extension does **not** read, modify, or collect any page content, form data, passwords, or other information from the pages you visit. The injected script **solely** handles the browser's geolocation functions (`getCurrentPosition()`, `watchPosition()` and `clearWatch()`) and `navigator.permissions.query()`. While the override is off, those calls go to the browser unchanged and your saved location is not shared with the page.

---

## 5. Third-Party Services

### 5.1 Photon (place search)

The Extension uses **Photon** (`photon.komoot.io`), a free geocoding service run by komoot and based on OpenStreetMap data, in two scenarios:

1. **Place search:** As you type in the search bar in the Extension's popup, the text is sent to Photon to find matching places.
2. **Place names:** When you choose a point on the map or type coordinates, those coordinates are sent to Photon to find the name of the area.

**Data sent to Photon:**
- The text you typed in the Extension's search bar
- The latitude and longitude you selected
- The language for results (English, German or French)
- Standard HTTP request information, including your IP address, as with any web request

The Extension adds no account details, identifiers or browsing history to these requests. komoot's privacy policy is available at [https://www.komoot.com/privacy](https://www.komoot.com/privacy).

### 5.2 OpenFreeMap (map)

The Extension loads the map shown in the popup from **OpenFreeMap** (`tiles.openfreemap.org`), a free service based on OpenStreetMap data. OpenFreeMap receives which map areas are requested, plus standard HTTP request information, including your IP address. Its privacy policy is available at [https://openfreemap.org/privacy/](https://openfreemap.org/privacy/).

### 5.3 MapLibre GL JS

The Extension uses **MapLibre GL JS**, an open-source mapping library, to draw the map in the popup. It is bundled with the Extension, runs entirely within your browser, and does not transmit any data on its own.

### 5.4 No Other Third-Party Services

The Extension does **not** use:
- ❌ Any analytics services (Google Analytics, Mixpanel, etc.)
- ❌ Any advertising networks or ad SDKs
- ❌ Any crash reporting services
- ❌ Any A/B testing or experimentation platforms
- ❌ Any social media SDKs or integrations
- ❌ Any user tracking or fingerprinting tools
- ❌ Any cloud storage or database services

---

## 6. Data Sharing and Transfer

- We do **not** sell your data to any third party.
- We do **not** share your data with any third party for any purpose.
- We do **not** transfer your data to any external server or service (except the requests to Photon and OpenFreeMap described above in Section 5).
- We do **not** use your data for purposes unrelated to the Extension's core functionality.

---

## 7. User Rights and Data Control

You have full control over all data stored by the Extension:

- **View your data:** Your saved location and recent locations are visible in the Extension's popup.
- **Modify your data:** You can change your coordinates at any time by entering new values, searching for a location, or clicking/dragging on the map.
- **Delete your data:** Uninstalling the Extension from Chrome will automatically delete all stored data. You can also clear extension data through Chrome's settings at `chrome://settings/content/all` or by navigating to **Settings → Privacy and Security → Site Settings → View permissions and data stored across sites**.
- **Disable the Extension:** You can disable the Extension at any time using the toggle switch, which stops all location changes and header modification without deleting your saved location.

---

## 8. Security

- All data is stored locally using Chrome's secure `chrome.storage.local` API, which is sandboxed and accessible only to this Extension.
- The Extension does not establish any persistent connections to external servers.
- The Extension runs with the minimum permissions necessary for its functionality.
- All source code is open-source and publicly available for review on [GitHub](https://github.com/danishfareed/search-location-changer).

---

## 9. Children's Privacy

The Extension does not knowingly collect any personal information from children under the age of 13 (or the applicable age in your jurisdiction). Since the Extension does not collect any personal information from any user, there is no risk of collecting information from children.

---

## 10. Changes to This Privacy Policy

We may update this Privacy Policy from time to time. Any changes will be reflected in this document with an updated "Last Updated" date at the top. We encourage you to review this Privacy Policy periodically.

If material changes are made, we will update the version notes in the Chrome Web Store listing to inform users.

---

## 11. Compliance

This Extension is designed to comply with:
- **Chrome Web Store Developer Program Policies**
- **General Data Protection Regulation (GDPR)** — No personal data is collected or processed
- **California Consumer Privacy Act (CCPA)** — No personal information is sold or shared

---

## 12. Contact Us

If you have any questions, concerns, or requests regarding this Privacy Policy or the Extension's data practices, please:

- **Open an issue** on our GitHub repository: [https://github.com/danishfareed/search-location-changer/issues](https://github.com/danishfareed/search-location-changer/issues)

---

*This privacy policy is effective as of December 22, 2026.*
