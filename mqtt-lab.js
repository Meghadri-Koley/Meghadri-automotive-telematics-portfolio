(() => {
  "use strict";

  const root = document.getElementById("mqtt-lab");
  if (!root) return;

  const $ = id => root.querySelector(`#${id}`);
  const elements = {
    activate: $("mqtt-lab-activate"),
    connectionDot: $("mqtt-lab-connection-dot"),
    connectionText: $("mqtt-lab-connection-text"),
    environment: $("mqtt-lab-environment"),
    broker: $("mqtt-lab-broker"),
    clientState: $("mqtt-lab-client-state"),
    backendAvailability: $("mqtt-lab-backend-availability"),
    readiness: $("mqtt-lab-readiness"),
    heartbeatAge: $("mqtt-lab-heartbeat-age"),
    sessionId: $("mqtt-lab-session-id"),
    requestId: $("mqtt-lab-request-id"),
    backendState: $("mqtt-lab-backend-state"),
    log: $("mqtt-lab-event-log"),
    logCount: $("mqtt-lab-log-count"),
    form: $("mqtt-lab-registration-form"),
    sendButton: $("mqtt-lab-send-button"),
    sendHint: $("mqtt-lab-send-hint"),
    name: $("mqtt-lab-visitor-name"),
    visitorType: $("mqtt-lab-visitor-type"),
    interest: $("mqtt-lab-primary-interest"),
    message: $("mqtt-lab-visitor-message"),
    messageCounter: $("mqtt-lab-message-counter"),
    responseBox: $("mqtt-lab-response"),
    responseTitle: $("mqtt-lab-response-title"),
    responseMessage: $("mqtt-lab-response-message"),
    configuration: $("mqtt-lab-configuration"),
    serverNote: $("mqtt-lab-server-note"),
    intelligence: $("mqtt-lab-intelligence"),
    intelHeadline: $("mqtt-lab-intel-headline"),
    intelSummary: $("mqtt-lab-intel-summary"),
    intelMeta: $("mqtt-lab-intel-meta"),
    intelLink: $("mqtt-lab-intel-link")
  };

  const config = window.MK_MQTT_LAB_CONFIG || {};
  const environment = window.MK_MQTT_LAB_ENVIRONMENT === "local"
    ? "local"
    : "production";
  const settings = config[environment] || {};
  const brokerUrl = typeof settings.brokerUrl === "string"
    ? settings.brokerUrl.trim()
    : "";
  const readinessUrl = typeof settings.readinessUrl === "string"
    ? settings.readinessUrl.trim()
    : "";

  const REGISTRATION_TOPIC = "portfolio/tcu/registration";
  const DOWNLINK_PREFIX = "portfolio/server/downlink/";
  const HEARTBEAT_TOPIC = "portfolio/server/status/heartbeat";
  const AVAILABILITY_TOPIC = "portfolio/server/status/availability";
  const MQTT_JS_URL = "https://unpkg.com/mqtt@5.18.1/dist/mqtt.min.js";
  const MQTT_JS_INTEGRITY =
    "sha384-gf4djWDygxMaQPbjYqXMQ5debULwSwvKASjpxbwePfeJXOWp/h4naSWT4LEX5FwM";
  const RESPONSE_TIMEOUT_MS = 15000;
  const HEARTBEAT_STALE_MS = 30000;
  const HEARTBEAT_DISPLAY_INTERVAL_MS = 5000;
  const READINESS_POLL_INTERVAL_MS = 5000;
  const READINESS_REQUEST_TIMEOUT_MS = 8000;
  const READINESS_MAX_ATTEMPTS = 24;
  const MAX_INBOUND_PAYLOAD_BYTES = 65536;
  const MAX_EVENT_DETAIL_LENGTH = 1200;
  const MAX_LOG_EVENTS = 150;

  const sessionId = createUuid();
  const responseTopic = DOWNLINK_PREFIX + sessionId;
  const readinessConfigurationValid =
    !readinessUrl || isValidReadinessUrl(readinessUrl);

  let client = null;
  let mqttReady = false;
  let backendOnline = false;
  let backendReady = readinessConfigurationValid && !readinessUrl;
  let connectionGeneration = 0;
  let lastHeartbeatAt = null;
  let pendingRequest = null;
  let responseTimeout = null;
  let heartbeatTimer = null;
  let readinessTimer = null;
  let readinessAbortController = null;
  let readinessGeneration = 0;
  let readinessAttempts = 0;
  let readinessActive = false;
  let logCount = 0;
  let mqttLibraryPromise = null;
  let activationPromise = null;
  let disposed = false;

  function createUuid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }

    if (!window.crypto || typeof window.crypto.getRandomValues !== "function") {
      throw new Error("This browser does not provide a secure UUID generator.");
    }

    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0"));
    return [
      hex.slice(0, 4).join(""),
      hex.slice(4, 6).join(""),
      hex.slice(6, 8).join(""),
      hex.slice(8, 10).join(""),
      hex.slice(10, 16).join("")
    ].join("-");
  }

  function isoNow() {
    return new Date().toISOString();
  }

  function isLoopbackHostname(hostname) {
    return hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]";
  }

  function isValidBrokerUrl(value) {
    if (!value) return false;

    let parsed;
    try {
      parsed = new URL(value);
    } catch {
      return false;
    }

    if (parsed.username || parsed.password || parsed.hash) return false;

    if (environment === "local") {
      return parsed.protocol === "ws:" &&
        isLoopbackHostname(parsed.hostname) &&
        parsed.port === "9001";
    }

    return parsed.protocol === "wss:" &&
      !isLoopbackHostname(parsed.hostname);
  }

  function isValidReadinessUrl(value) {
    let parsed;
    try {
      parsed = new URL(value);
    } catch {
      return false;
    }

    if (parsed.username || parsed.password || parsed.hash) return false;

    if (environment === "local") {
      return parsed.protocol === "http:" &&
        isLoopbackHostname(parsed.hostname);
    }

    return parsed.protocol === "https:";
  }

  function brokerConfigurationError() {
    if (!brokerUrl) {
      return environment === "production"
        ? "A public MQTT broker WSS endpoint has not been configured."
        : "The local MQTT broker URL is not configured.";
    }

    if (!isValidBrokerUrl(brokerUrl)) {
      return environment === "production"
        ? "Production MQTT configuration must use a public WSS endpoint without embedded credentials."
        : "Local MQTT configuration must use ws://localhost-or-127.0.0.1:9001 without credentials.";
    }

    return "";
  }

  function log(message, severity = "INFO", data = null) {
    const normalized = String(severity).toUpperCase();
    const supportedLevels = ["OK", "NOK", "ERROR", "WARN", "INFO"];
    const level = supportedLevels.includes(normalized) ? normalized : "INFO";
    const line = document.createElement("div");
    line.className = "mqtt-lab-log-line";

    const time = document.createElement("span");
    time.className = "mqtt-lab-log-time";
    time.textContent = `[${new Date().toLocaleTimeString()}] `;

    const label = document.createElement("span");
    label.className = `mqtt-lab-log-level-${level.toLowerCase()}`;
    label.textContent = `[${level}] `;

    const content = document.createElement("span");
    content.textContent = String(message).slice(0, 1000);
    line.append(time, label, content);

    if (data !== null) {
      const detail = document.createElement("div");
      detail.className = "mqtt-lab-log-detail";
      let serialized;
      try {
        serialized = JSON.stringify(data);
      } catch {
        serialized = "[Event detail could not be serialized]";
      }
      detail.textContent = (serialized || "").slice(0, MAX_EVENT_DETAIL_LENGTH);
      line.appendChild(detail);
    }

    elements.log.appendChild(line);
    logCount += 1;
    elements.logCount.textContent = `${logCount} EVENTS`;
    elements.log.scrollTop = elements.log.scrollHeight;

    while (elements.log.children.length > MAX_LOG_EVENTS) {
      elements.log.removeChild(elements.log.firstElementChild);
    }
  }

  function setMetric(element, value, state = "") {
    element.textContent = value;
    element.classList.remove("good", "bad", "warn");
    if (state) element.classList.add(state);
  }

  function setBackendState(value, state = "") {
    setMetric(elements.backendState, value, state);
  }

  function readinessDescription() {
    if (!readinessUrl) return "MQTT SIGNALS ONLY";
    if (!readinessConfigurationValid) return "INVALID ENDPOINT";
    if (backendReady) return "API READY";
    if (readinessActive) return `WAKING · CHECK ${readinessAttempts}/${READINESS_MAX_ATTEMPTS}`;
    return "API NOT READY";
  }

  function updateFormAvailability() {
    const canSubmit =
      mqttReady &&
      backendOnline &&
      backendReady &&
      client !== null &&
      client.connected &&
      pendingRequest === null;
    elements.sendButton.disabled = !canSubmit;
    setMetric(
      elements.readiness,
      readinessDescription(),
      backendReady ? "good" : readinessUrl ? "warn" : ""
    );

    if (pendingRequest) {
      elements.sendHint.textContent = "Waiting for correlated backend response...";
    } else if (brokerConfigurationError()) {
      elements.sendHint.textContent = brokerConfigurationError();
    } else if (!client) {
      elements.sendHint.textContent = "Activate the lab to establish an MQTT connection.";
    } else if (!mqttReady) {
      elements.sendHint.textContent = "Waiting for MQTT connection and subscription acknowledgements...";
    } else if (!backendOnline) {
      elements.sendHint.textContent = "Waiting for backend availability / heartbeat...";
    } else if (!backendReady) {
      elements.sendHint.textContent = readinessUrl
        ? "Waiting for configured backend readiness..."
        : "Waiting for the backend readiness endpoint configuration.";
    } else {
      elements.sendHint.textContent = "MQTT and backend ready for registration.";
    }
  }

  function updateConnectionDisplay() {
    const connected = mqttReady && backendOnline && backendReady;
    const partiallyConnected = mqttReady && (!backendOnline || !backendReady);
    elements.connectionDot.classList.toggle("online", connected);
    elements.connectionDot.classList.toggle("warning", partiallyConnected);

    if (connected) {
      elements.connectionText.textContent = "SYSTEM ONLINE";
    } else if (mqttReady && !backendOnline) {
      elements.connectionText.textContent = "BROKER CONNECTED / BACKEND WAITING";
    } else if (mqttReady && !backendReady) {
      elements.connectionText.textContent = "BROKER CONNECTED / API WAITING";
    } else if (client) {
      elements.connectionText.textContent = "CONNECTING / RECONNECTING";
    } else {
      elements.connectionText.textContent = "STANDBY / NOT CONNECTED";
    }

    updateFormAvailability();
  }

  function clearPendingRequest() {
    if (responseTimeout !== null) {
      window.clearTimeout(responseTimeout);
      responseTimeout = null;
    }
    pendingRequest = null;
    updateFormAvailability();
  }

  function showResponse(type, title, message, serverNote = "") {
    elements.responseBox.classList.remove("success", "failure");
    elements.responseBox.classList.add("visible", type);
    elements.responseTitle.textContent = title;
    elements.responseMessage.textContent = message;
    elements.configuration.replaceChildren();
    elements.serverNote.textContent = serverNote;
    elements.intelligence.classList.remove("visible");
  }

  function addConfigurationItem(container, label, value) {
    const item = document.createElement("div");
    item.className = "mqtt-lab-config-item";

    const heading = document.createElement("div");
    heading.className = "mqtt-lab-config-label";
    heading.textContent = label;

    const content = document.createElement("div");
    content.className = "mqtt-lab-config-value";
    content.textContent = value == null || value === ""
      ? "NOT PROVIDED"
      : String(value).slice(0, 500);

    item.append(heading, content);
    container.appendChild(item);
  }

  function renderIndustryIntelligence(intel) {
    if (!intel || typeof intel !== "object" || Array.isArray(intel)) return;

    if (intel.status && intel.status !== "available") {
      log("Industry Intelligence was unavailable for this response.", "WARN");
      return;
    }

    if (typeof intel.headline !== "string" || !intel.headline ||
        typeof intel.url !== "string" || !intel.url) return;

    let parsed;
    try {
      parsed = new URL(intel.url);
    } catch {
      log("Industry Intelligence article URL was invalid.", "WARN");
      return;
    }

    if (!["http:", "https:"].includes(parsed.protocol) ||
        parsed.username || parsed.password) {
      log("Industry Intelligence article URL was rejected.", "WARN");
      return;
    }

    elements.intelHeadline.textContent = intel.headline.slice(0, 500);
    elements.intelSummary.textContent =
      typeof intel.summary === "string" && intel.summary
        ? intel.summary.slice(0, 1500)
        : "Open the original article for details.";

    const date = intel.published_at
      ? new Date(intel.published_at)
      : null;
    const dateText = date && !Number.isNaN(date.getTime())
      ? date.toLocaleString()
      : "Publication date unavailable";
    const source = typeof intel.source === "string" && intel.source
      ? intel.source.slice(0, 100)
      : "NEWS SOURCE";
    elements.intelMeta.textContent = `${source} · ${dateText}`;
    elements.intelLink.href = parsed.href;
    elements.intelligence.classList.add("visible");

    log("Industry Intelligence article received.", "OK", {
      source,
      domain: parsed.hostname
    });
  }

  function renderAcceptedResponse(response) {
    const configuration = response.configuration &&
      typeof response.configuration === "object" &&
      !Array.isArray(response.configuration)
      ? response.configuration
      : {};

    showResponse(
      "success",
      "SESSION CONFIGURATION RECEIVED",
      typeof configuration.welcome_message === "string" &&
        configuration.welcome_message
        ? configuration.welcome_message
        : "Your session has been initialized.",
      typeof response.server_message === "string" ? response.server_message : ""
    );

    addConfigurationItem(elements.configuration, "INTERFACE MODE", configuration.interface_mode);
    addConfigurationItem(elements.configuration, "RECOMMENDED SECTION", configuration.recommended_section);
    addConfigurationItem(elements.configuration, "NEXT ACTION", configuration.next_action);
    addConfigurationItem(elements.configuration, "INTEREST RECEIVED", configuration.interest_received);
    elements.configuration.className = "mqtt-lab-configuration";

    renderIndustryIntelligence(response.industry_intelligence);
    log("Registration accepted by backend.", "OK");
    log("Personalized session configuration received.", "OK");
  }

  function renderRejectedResponse(response) {
    const error = response.error && typeof response.error === "object"
      ? response.error
      : {};
    const code = typeof error.code === "string"
      ? error.code.slice(0, 100)
      : "REQUEST_REJECTED";
    const message = typeof error.message === "string"
      ? error.message
      : "The backend rejected this registration.";

    showResponse(
      "failure",
      `REGISTRATION REJECTED / ${code}`,
      message,
      typeof response.server_message === "string" ? response.server_message : ""
    );

    const fields = Array.isArray(error.fields) ? error.fields.slice(0, 30) : [];
    if (fields.length) {
      const list = document.createElement("ul");
      list.className = "mqtt-lab-error-list";

      fields.forEach(field => {
        if (!field || typeof field !== "object") return;
        const item = document.createElement("li");
        const fieldName = typeof field.field === "string" ? field.field : "field";
        const fieldMessage = typeof field.message === "string"
          ? field.message
          : "Invalid value";
        item.textContent = `${fieldName}: ${fieldMessage}`;
        list.appendChild(item);
      });

      elements.configuration.appendChild(list);
    }

    log(`Backend rejected registration: ${code}`, "ERROR");
    if (code === "DUPLICATE_REQUEST") {
      log("Backend reports that this request ID was already processed.", "WARN");
    }
  }

  function parseMessage(payload, label) {
    try {
      const byteLength = payload && (
        Number.isFinite(payload.byteLength) ? payload.byteLength : payload.length
      );
      if (Number.isFinite(byteLength) && byteLength > MAX_INBOUND_PAYLOAD_BYTES) {
        log(`${label}: payload exceeded the 64 KiB browser processing limit.`, "ERROR");
        return null;
      }

      const decoded = typeof payload === "string"
        ? payload
        : new TextDecoder("utf-8", { fatal: true }).decode(payload);
      const message = JSON.parse(decoded);
      if (!message || typeof message !== "object" || Array.isArray(message)) {
        log(`${label}: expected a JSON object.`, "ERROR");
        return null;
      }
      return message;
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Invalid payload";
      log(`${label}: invalid JSON or UTF-8 (${detail})`, "ERROR");
      return null;
    }
  }

  function handleRegistrationResponse(response) {
    if (!pendingRequest) {
      log("Unsolicited or late registration response ignored.", "WARN");
      return;
    }

    if (
      response.session_id !== sessionId ||
      response.request_id !== pendingRequest.requestId
    ) {
      log("Registration response correlation failed. Message ignored.", "ERROR", {
        expected_session_id: sessionId,
        received_session_id: response.session_id || null,
        expected_request_id: pendingRequest.requestId,
        received_request_id: response.request_id || null
      });
      return;
    }

    clearPendingRequest();
    if (response.status === "accepted") {
      setBackendState("REGISTRATION ACCEPTED", "good");
      renderAcceptedResponse(response);
    } else if (response.status === "rejected") {
      setBackendState("REGISTRATION REJECTED", "bad");
      renderRejectedResponse(response);
    } else {
      setBackendState("UNKNOWN RESPONSE", "bad");
      showResponse(
        "failure",
        "UNRECOGNIZED BACKEND RESPONSE",
        "The backend returned an unsupported response status."
      );
      log("Unknown registration response status.", "ERROR");
    }
  }

  function markBackendOnline(reason) {
    backendOnline = true;
    setMetric(elements.backendAvailability, "ONLINE", "good");
    updateConnectionDisplay();
    log(`Backend availability confirmed: ${reason}`, "OK");
  }

  function markBackendOffline(reason) {
    backendOnline = false;
    setMetric(elements.backendAvailability, "OFFLINE", "bad");
    updateConnectionDisplay();
    log(`Backend unavailable: ${reason}`, "WARN");
  }

  function handleAvailability(payload) {
    const message = parseMessage(payload, "Availability message");
    if (!message) return;

    const rawStatus = String(
      message.status || message.availability || message.state || ""
    ).toUpperCase();

    if (["ONLINE", "UP", "AVAILABLE"].includes(rawStatus)) {
      markBackendOnline("availability topic");
    } else if (["OFFLINE", "DOWN", "UNAVAILABLE"].includes(rawStatus)) {
      markBackendOffline(`availability topic reports ${rawStatus}`);
    } else {
      log("Availability message received with unrecognized status.", "WARN", message);
    }
  }

  function handleHeartbeat(payload) {
    const heartbeat = parseMessage(payload, "Heartbeat message");
    if (!heartbeat) return;

    lastHeartbeatAt = Date.now();
    setMetric(elements.heartbeatAge, "JUST RECEIVED", "good");
    markBackendOnline("heartbeat received");
    log("Backend heartbeat received.", "INFO", {
      instance_id: heartbeat.instance_id || null,
      uptime_seconds: heartbeat.uptime_seconds == null
        ? null
        : heartbeat.uptime_seconds
    });
  }

  function handleMessage(topic, payload) {
    if (topic === responseTopic) {
      const response = parseMessage(payload, "Registration downlink");
      if (response) handleRegistrationResponse(response);
      return;
    }

    if (topic === HEARTBEAT_TOPIC) {
      handleHeartbeat(payload);
      return;
    }

    if (topic === AVAILABILITY_TOPIC) {
      handleAvailability(payload);
      return;
    }

    log(`Message received on an unrecognized topic: ${String(topic).slice(0, 200)}`, "WARN");
  }

  function handleMqttConnect() {
    const generation = ++connectionGeneration;
    mqttReady = false;
    backendOnline = false;
    lastHeartbeatAt = null;
    setMetric(elements.heartbeatAge, "WAITING");
    setMetric(elements.backendAvailability, "CHECKING", "warn");
    setMetric(elements.clientState, "SUBSCRIBING");
    updateConnectionDisplay();
    log("MQTT broker connection established.", "OK");

    const subscriptions = [
      { topic: responseTopic, qos: 1, label: "Session response" },
      { topic: HEARTBEAT_TOPIC, qos: 0, label: "Backend heartbeat" },
      { topic: AVAILABILITY_TOPIC, qos: 1, label: "Backend availability" }
    ];
    let completed = 0;
    let failed = false;

    subscriptions.forEach(({ topic, qos, label }) => {
      client.subscribe(topic, { qos }, (error, granted) => {
        if (generation !== connectionGeneration) return;

        if (error) {
          failed = true;
          log(`${label} subscription failed: ${error.message}`, "ERROR", { topic });
          setMetric(elements.clientState, "SUBSCRIPTION FAILED", "bad");
          updateConnectionDisplay();
          return;
        }

        const result = Array.isArray(granted)
          ? granted.find(item => item.topic === topic)
          : null;
        if (!result || result.qos === 128) {
          failed = true;
          log(`${label} subscription denied.`, "ERROR", { topic, granted });
          setMetric(elements.clientState, "SUBSCRIPTION DENIED", "bad");
          updateConnectionDisplay();
          return;
        }

        completed += 1;
        log(`${label} topic subscribed.`, "OK", {
          topic,
          requested_qos: qos,
          granted_qos: result.qos
        });

        if (completed === subscriptions.length && !failed) {
          mqttReady = true;
          setMetric(elements.clientState, "MQTT SESSION ACTIVE", "good");
          updateConnectionDisplay();
          log("All browser MQTT subscriptions acknowledged.", "OK");
        }
      });
    });
  }

  function loadMqttJs() {
    if (window.mqtt) return Promise.resolve(window.mqtt);
    if (mqttLibraryPromise) return mqttLibraryPromise;

    mqttLibraryPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = MQTT_JS_URL;
      script.integrity = MQTT_JS_INTEGRITY;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.dataset.mqttLabLibrary = "true";
      script.onload = () => {
        if (window.mqtt && typeof window.mqtt.connect === "function") {
          resolve(window.mqtt);
        } else {
          reject(new Error("MQTT.js loaded without its browser client API."));
        }
      };
      script.onerror = () => reject(new Error("MQTT.js could not be loaded from its pinned CDN URL."));
      document.head.appendChild(script);
    }).catch(error => {
      mqttLibraryPromise = null;
      throw error;
    });

    return mqttLibraryPromise;
  }

  const sharedMqttApi = window.MK_MQTT_LAB && typeof window.MK_MQTT_LAB === "object"
    ? window.MK_MQTT_LAB
    : {};
  sharedMqttApi.loadClientLibrary = loadMqttJs;
  sharedMqttApi.createSessionId = createUuid;
  window.MK_MQTT_LAB = sharedMqttApi;

  function connectMqtt(mqtt) {
    log("Initializing browser MQTT client...", "INFO");
    log("Connecting to the configured broker over WebSockets...", "INFO");
    setMetric(elements.clientState, "CONNECTING", "warn");

    client = mqtt.connect(brokerUrl, {
      clientId: `mk_portfolio_${sessionId.replace(/-/g, "").slice(0, 20)}`,
      clean: true,
      connectTimeout: 10000,
      reconnectPeriod: 3000,
      keepalive: 30,
      resubscribe: false
    });

    client.on("connect", handleMqttConnect);
    client.on("message", handleMessage);
    client.on("reconnect", () => {
      connectionGeneration += 1;
      mqttReady = false;
      backendOnline = false;
      updateConnectionDisplay();
      setMetric(elements.clientState, "RECONNECTING", "warn");
      log("Connection interrupted. Attempting broker reconnection...", "WARN");
    });
    client.on("offline", () => {
      connectionGeneration += 1;
      mqttReady = false;
      backendOnline = false;
      updateConnectionDisplay();
      setMetric(elements.clientState, "OFFLINE", "bad");
      log("MQTT client is offline.", "ERROR");
    });
    client.on("error", error => {
      log(`MQTT error: ${error.message || "Unknown client error"}`, "ERROR");
    });
    client.on("close", () => {
      connectionGeneration += 1;
      mqttReady = false;
      backendOnline = false;
      updateConnectionDisplay();
      setMetric(elements.clientState, "CONNECTION CLOSED", "warn");
      log("MQTT connection closed.", "WARN");
    });
    updateConnectionDisplay();
  }

  function stopReadinessPolling() {
    if (readinessTimer !== null) {
      window.clearTimeout(readinessTimer);
      readinessTimer = null;
    }
    if (readinessAbortController) {
      readinessAbortController.abort();
      readinessAbortController = null;
    }
    readinessActive = false;
    readinessGeneration += 1;
  }

  async function checkReadiness(generation) {
    if (disposed || generation !== readinessGeneration || !readinessActive) return;
    readinessAttempts += 1;
    setMetric(elements.readiness, readinessDescription(), "warn");
    updateFormAvailability();

    const controller = new AbortController();
    readinessAbortController = controller;
    const timeout = window.setTimeout(
      () => controller.abort(),
      READINESS_REQUEST_TIMEOUT_MS
    );

    try {
      const response = await fetch(readinessUrl, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal
      });

      if (disposed || generation !== readinessGeneration) return;
      if (response.ok) {
        const result = await response.json();
        if (result && result.ready === true) {
          backendReady = true;
          readinessActive = false;
          readinessAbortController = null;
          setMetric(elements.readiness, "API READY", "good");
          updateConnectionDisplay();
          log("Configured backend readiness endpoint reports ready.", "OK", {
            attempts: readinessAttempts
          });
          return;
        }
      }
    } catch (error) {
      if (disposed || generation !== readinessGeneration) return;
      if (error && error.name !== "AbortError") {
        log(`Backend readiness check failed: ${error.message || "Network or CORS error"}`, "WARN");
      }
    } finally {
      window.clearTimeout(timeout);
      if (readinessAbortController === controller) {
        readinessAbortController = null;
      }
    }

    if (disposed || generation !== readinessGeneration || !readinessActive) return;
    if (readinessAttempts >= READINESS_MAX_ATTEMPTS) {
      readinessActive = false;
      setMetric(elements.readiness, "READINESS TIMEOUT", "bad");
      updateConnectionDisplay();
      log("Backend did not become ready within the bounded polling window.", "ERROR");
      return;
    }

    readinessTimer = window.setTimeout(
      () => checkReadiness(generation),
      READINESS_POLL_INTERVAL_MS
    );
  }

  function startReadinessPolling() {
    if (!readinessUrl) {
      backendReady = true;
      setMetric(elements.readiness, "MQTT SIGNALS ONLY");
      log("No backend wake/readiness URL is configured; MQTT availability and heartbeat remain authoritative.", "INFO");
      updateConnectionDisplay();
      return;
    }

    if (!readinessConfigurationValid) {
      backendReady = false;
      setMetric(elements.readiness, "INVALID ENDPOINT", "bad");
      log("Configured backend readiness URL must use same-environment HTTP(S) without embedded credentials.", "ERROR");
      updateConnectionDisplay();
      return;
    }

    stopReadinessPolling();
    backendReady = false;
    readinessAttempts = 0;
    readinessActive = true;
    const generation = readinessGeneration;
    setMetric(elements.readiness, "WAKING / INITIALIZING", "warn");
    log("Checking configured backend readiness before enabling registration.", "INFO");
    updateConnectionDisplay();
    checkReadiness(generation);
  }

  function validateForm() {
    const visitorType = elements.visitorType.value;
    const interest = elements.interest.value;
    const name = elements.name.value.trim();
    const message = elements.message.value.trim();

    if (!visitorType) {
      log("Please select your visitor type.", "ERROR");
      elements.visitorType.focus();
      return null;
    }
    if (!interest) {
      log("Please select your primary interest.", "ERROR");
      elements.interest.focus();
      return null;
    }
    if (name.length > 60 || message.length > 500) {
      log("One or more fields exceed the allowed length.", "ERROR");
      return null;
    }

    return {
      name: name || null,
      visitor_type: visitorType,
      primary_interest: interest,
      message: message || null
    };
  }

  function transmit(event) {
    event.preventDefault();

    if (!mqttReady || !backendOnline || !backendReady ||
        !client || !client.connected) {
      log("MQTT, backend availability or configured backend readiness is not ready.", "ERROR");
      updateFormAvailability();
      return;
    }

    if (pendingRequest) {
      log("A registration request is already pending.", "WARN");
      return;
    }

    const visitor = validateForm();
    if (!visitor) return;

    const requestId = createUuid();
    const eventId = createUuid();
    const payload = {
      session_id: sessionId,
      request_id: requestId,
      ...visitor,
      event_id: eventId,
      timestamp: isoNow(),
      source: "BROWSER_CLIENT",
      event: "REGISTRATION_REQUEST",
      severity: "INFO"
    };

    pendingRequest = { requestId, eventId };
    elements.requestId.textContent = requestId;
    setBackendState("PROCESSING REGISTRATION", "warn");
    elements.responseBox.classList.remove("visible");
    elements.configuration.replaceChildren();
    elements.serverNote.textContent = "";
    elements.intelligence.classList.remove("visible");
    updateFormAvailability();

    log("Registration request created.", "INFO", {
      event_id: eventId,
      request_id: requestId,
      session_id: sessionId
    });
    log(`Publishing registration to ${REGISTRATION_TOPIC}`, "INFO");

    responseTimeout = window.setTimeout(() => {
      if (pendingRequest && pendingRequest.requestId === requestId) {
        clearPendingRequest();
        setBackendState("RESPONSE TIMEOUT", "bad");
        showResponse(
          "failure",
          "BACKEND RESPONSE TIMEOUT",
          "No matching response was received. Check the broker, backend logs and registration processing before retrying."
        );
        log("No correlated backend response before timeout.", "ERROR", {
          request_id: requestId
        });
      }
    }, RESPONSE_TIMEOUT_MS);

    try {
      client.publish(
        REGISTRATION_TOPIC,
        JSON.stringify(payload),
        { qos: 1, retain: false },
        error => {
          if (error) {
            if (pendingRequest && pendingRequest.requestId === requestId) {
              clearPendingRequest();
              setBackendState("PUBLISH FAILED", "bad");
              showResponse(
                "failure",
                "MQTT PUBLISH FAILED",
                error.message || "The registration could not be published."
              );
            }
            log(`MQTT publish failed: ${error.message || "Unknown publish error"}`, "ERROR");
            return;
          }

          log("MQTT QoS 1 PUBACK received for registration publication.", "OK", {
            request_id: requestId
          });
          if (pendingRequest && pendingRequest.requestId === requestId) {
            log("Waiting for correlated application-level backend response.", "INFO");
          }
        }
      );
    } catch (error) {
      if (pendingRequest && pendingRequest.requestId === requestId) {
        clearPendingRequest();
        setBackendState("PUBLISH FAILED", "bad");
        showResponse(
          "failure",
          "MQTT PUBLISH FAILED",
          error instanceof Error ? error.message : "The registration could not be published."
        );
      }
      log(`MQTT publish failed: ${error.message || "Unknown publish error"}`, "ERROR");
    }
  }

  function monitorHeartbeat() {
    if (!lastHeartbeatAt) return;

    const ageMs = Date.now() - lastHeartbeatAt;
    const ageSeconds = Math.floor(ageMs / 1000);
    if (ageMs > HEARTBEAT_STALE_MS) {
      setMetric(elements.heartbeatAge, `STALE · ${ageSeconds}s`, "bad");
      if (backendOnline) markBackendOffline("heartbeat became stale");
    } else {
      setMetric(elements.heartbeatAge, `${ageSeconds}s AGO`, "good");
    }
  }

  function activateLab() {
    if (disposed || activationPromise) return activationPromise;
    if (client) {
      if (readinessUrl && !backendReady && !readinessActive) {
        startReadinessPolling();
      }
      return Promise.resolve();
    }

    const configError = brokerConfigurationError();
    if (configError) {
      setMetric(elements.clientState, "CONFIGURATION REQUIRED", "warn");
      elements.connectionText.textContent = "BROKER CONFIGURATION REQUIRED";
      elements.connectionDot.classList.remove("online");
      elements.connectionDot.classList.add("warning");
      updateFormAvailability();
      log(configError, "ERROR");
      return Promise.resolve();
    }

    elements.activate.disabled = true;
    elements.activate.textContent = "INITIALIZING MQTT CLIENT…";
    setMetric(elements.clientState, "LOADING MQTT.JS", "warn");
    elements.connectionText.textContent = "INITIALIZING / LOADING CLIENT";
    elements.connectionDot.classList.add("warning");
    updateFormAvailability();

    if (heartbeatTimer === null) {
      heartbeatTimer = window.setInterval(
        monitorHeartbeat,
        HEARTBEAT_DISPLAY_INTERVAL_MS
      );
    }
    startReadinessPolling();

    activationPromise = loadMqttJs()
      .then(connectMqtt)
      .catch(error => {
        setMetric(elements.clientState, "MQTT LIBRARY ERROR", "bad");
        elements.connectionText.textContent = "MQTT CLIENT UNAVAILABLE";
        elements.connectionDot.classList.remove("online");
        elements.connectionDot.classList.add("warning");
        log(error instanceof Error ? error.message : "MQTT.js could not be initialized.", "ERROR");
        updateFormAvailability();
      })
      .finally(() => {
        activationPromise = null;
        elements.activate.disabled = false;
        elements.activate.textContent = "MQTT LAB ACTIVE ↗";
        if (client) {
          log("MQTT client is active; the connection is retained while navigating within the portfolio.", "INFO");
        } else {
          elements.activate.textContent = "RETRY MQTT INITIALIZATION ↗";
        }
      });

    return activationPromise;
  }

  function cleanup() {
    disposed = true;
    stopReadinessPolling();
    if (heartbeatTimer !== null) {
      window.clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (responseTimeout !== null) {
      window.clearTimeout(responseTimeout);
      responseTimeout = null;
    }
    pendingRequest = null;
    if (client) {
      client.end(true);
      client = null;
    }
  }

  elements.environment.textContent =
    environment === "local" ? "LOCAL DEVELOPMENT" : "PRODUCTION";
  elements.broker.textContent = brokerUrl
    ? (isValidBrokerUrl(brokerUrl) ? brokerUrl : "CONFIGURATION INVALID")
    : "WSS ENDPOINT REQUIRED";
  elements.sessionId.textContent = sessionId;
  setMetric(elements.clientState, "STANDBY");
  setMetric(elements.backendAvailability, "UNKNOWN");
  setMetric(elements.readiness, readinessDescription());
  setMetric(elements.heartbeatAge, "WAITING");
  setBackendState("WAITING");
  updateFormAvailability();
  log("Communication subsystem initialized; MQTT connection is deferred until activation.", "INFO", {
    session_id: sessionId,
    timestamp: isoNow()
  });

  elements.activate.addEventListener("click", activateLab);
  elements.form.addEventListener("submit", transmit);
  elements.message.addEventListener("input", () => {
    elements.messageCounter.textContent = `${elements.message.value.length} / 500`;
  });
  window.addEventListener("beforeunload", cleanup, { once: true });

  const liveWorkbench = root.querySelector(".mqtt-lab-workbench");
  if ("IntersectionObserver" in window && liveWorkbench) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        activateLab();
      }
    }, { rootMargin: "120px 0px" });
    observer.observe(liveWorkbench);
  }
})();
