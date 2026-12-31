# Meghadri Koley | Automotive Telematics Portfolio

A responsive, single-page portfolio focused on automotive telematics, embedded software, vehicle systems, and automation.

## Run locally

Open `index.html` in a modern browser to explore the static portfolio. The MQTT Lab requires an HTTP origin and the local broker/backend services described below; opening the page with `file://` leaves the Lab disconnected.

## MQTT Lab

The Lab is part of the portfolio page and initializes MQTT.js only when its section is reached or activated. It uses the existing browser registration contract:

- Publish registration to `portfolio/tcu/registration` with QoS 1.
- Subscribe to the session-specific downlink, backend heartbeat, and backend availability topics.
- Enable registration only after the MQTT subscriptions are acknowledged and the backend is actually available. If a readiness URL is configured, that endpoint must also report `{"ready": true}`.
- Treat the QoS 1 PUBACK and the correlated backend response as separate events.

### Local development

1. Start the portfolio's static server from the repository root: `python -m http.server 5500`.
2. Run the existing FastAPI backend and Mosquitto broker with its WebSocket listener on port `9001`.
3. Open `http://127.0.0.1:5500`. The Lab selects `ws://127.0.0.1:9001` only on HTTP localhost/127.0.0.1.

The optional local `readinessUrl` is empty by default. Set it in `mqtt-lab-config.js` only if the backend's `/ready` endpoint is available to the browser; a cross-origin URL requires the backend to allow the portfolio origin through CORS.

### GitHub Pages production setup

Edit the `production` entry in `mqtt-lab-config.js` before publishing:

- Set `brokerUrl` to the real public broker's `wss://` WebSocket endpoint. No production endpoint is currently configured; the Lab shows configuration required and never falls back to localhost.
- Optionally set `readinessUrl` to the real HTTPS backend readiness endpoint. When configured, the Lab makes bounded readiness checks after activation and enables registration only when it receives `{"ready": true}`. Leave it empty to disable HTTP readiness polling.

The current backend has a `/ready` endpoint but no separate wake-up API. The first configured readiness request may wake a sleeping host only if its hosting platform wakes on HTTP traffic; no wake endpoint is assumed or enabled by default.

The portfolio remains a static GitHub Pages site; the local Python HTTP server is not a production dependency. Keep credentials and secrets out of the frontend. Production requires a TLS/WSS broker, an approved client-authentication/token flow, topic ACLs limited to registration and the Lab's required subscriptions, and broker/backend rate and payload-size limits. Client credential provisioning is not implemented; do not add static secrets to this repository. UUIDs identify sessions and correlate messages; they are not authentication. The frontend does not publish to arbitrary topics or fetch Industry Intelligence feeds.

MQTT.js is loaded from its pinned CDN URL with Subresource Integrity only after Lab activation. The backend, broker, and production WSS endpoint are not deployed or configured by this site.

## Contact

- Email: meghadrikoley9@gmail.com
- LinkedIn: https://www.linkedin.com/in/meghadri-koley-165018203/
- GitHub: https://github.com/Meghadri-Koley

## Deploy with GitHub Pages

This site is static and can be hosted directly from the repository:

1. Push the site files to the `main` branch.
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/(root)`, then save.
4. Wait for the Pages deployment to finish. GitHub will show the live URL in the Pages settings.

Only publish portfolio content and project details approved for public disclosure. Keep customer, OEM, supplier, vehicle, SIM, IP, credential, and internal lab information confidential.
