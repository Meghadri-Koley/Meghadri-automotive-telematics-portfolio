(() => {
  "use strict";

  const root = document.getElementById("mqtt-edu-workspace");
  if (!root) return;

  const $ = id => root.querySelector(`#${id}`);
  const elements = {
    mode: $("mqtt-edu-mode"),
    state: $("mqtt-edu-state"),
    publishClient: $("mqtt-edu-publisher-client"),
    publishTopic: $("mqtt-edu-publish-topic"),
    publishQos: $("mqtt-edu-publish-qos"),
    retain: $("mqtt-edu-retain"),
    payload: $("mqtt-edu-payload"),
    payloadCount: $("mqtt-edu-payload-count"),
    publishButton: $("mqtt-edu-publish"),
    publishHint: $("mqtt-edu-publish-hint"),
    subscriberClient: $("mqtt-edu-subscriber-client"),
    subscribeFilter: $("mqtt-edu-subscribe-filter"),
    subscribeQos: $("mqtt-edu-subscribe-qos"),
    subscribeButton: $("mqtt-edu-subscribe"),
    subscriptions: $("mqtt-edu-subscriptions"),
    deliveries: $("mqtt-edu-deliveries"),
    topicSample: $("mqtt-edu-topic-sample"),
    applyTopic: $("mqtt-edu-apply-topic"),
    topicTrail: $("mqtt-edu-topic-trail"),
    topicNote: $("mqtt-edu-topic-note"),
    packetSelect: $("mqtt-edu-packet-select"),
    packets: $("mqtt-edu-packets"),
    console: $("mqtt-edu-console"),
    consoleCount: $("mqtt-edu-console-count"),
    clearConsole: $("mqtt-edu-clear"),
    nodeInfoTitle: $("mqtt-edu-node-info-title"),
    nodeInfoCopy: $("mqtt-edu-node-info-copy"),
    packetDot: $("mqtt-edu-packet")
  };

  const settings = (window.MK_MQTT_LAB_CONFIG || {})[
    window.MK_MQTT_LAB_ENVIRONMENT === "local" ? "local" : "production"
  ] || {};
  const environment = window.MK_MQTT_LAB_ENVIRONMENT === "local" ? "local" : "production";
  const brokerUrl = typeof settings.playgroundBrokerUrl === "string"
    ? settings.playgroundBrokerUrl.trim()
    : "";
  const encoder = new TextEncoder();
  const MAX_EVENTS = 120;
  const MAX_DELIVERIES = 20;
  const MAX_RETAINED_MESSAGES = 100;
  const MAX_SUBSCRIPTIONS = 20;
  const MAX_INBOUND_PAYLOAD_BYTES = 8192;
  const MAX_INBOUND_TOPIC_BYTES = 1024;
  const MAX_EVENT_MESSAGE_LENGTH = 1000;
  const nodeDescriptions = {
    sensors: ["SENSORS / ECU", "Vehicle sensors and electronic control units produce signals. ECUs exchange in-vehicle data, commonly over networks such as CAN; this is not MQTT traffic."],
    can: ["CAN BUS", "The TCU can receive selected vehicle data from an in-vehicle network. Signal decoding, filtering and access control happen before application data is sent externally."],
    tcu: ["TCU / NAD", "The telematics control unit or network access device acts as a gateway. It can transform approved vehicle signals into application-level messages and use the vehicle's cellular connection."],
    client: ["MQTT CLIENT", "An MQTT client connects to a broker, publishes to topic names and subscribes to topic filters. In live mode this browser uses a separate educational client, not the registration workflow."],
    cellular: ["CELLULAR NETWORK", "A modem provides IP connectivity over a mobile network. Signal strength and modem metrics such as RSRP are not exposed by this webpage."],
    broker: ["MQTT BROKER", "The broker manages client sessions, subscriptions and message delivery. It routes messages by topic and granted QoS; it does not perform vehicle business logic."],
    router: ["TOPIC ROUTER", "A broker matches published topic names against subscriptions. The + wildcard matches one level; a final # matches zero or more remaining levels."],
    backend: ["TELEMATICS BACKEND", "Backend services validate messages and perform application work. Transport acknowledgements such as PUBACK do not confirm that application work completed."],
    dashboard: ["WEB DASHBOARD", "A dashboard can subscribe to authorized telemetry topics and render received messages. Production access should be protected with broker authentication and topic ACLs."]
  };
  const packetDescriptions = {
    CONNECT: ["Client opens an MQTT session with the broker.", "Contains protocol version, client identifier, clean-session settings, keep-alive and optional authentication fields."],
    CONNACK: ["Broker accepts or rejects the connection.", "Carries the connection return code and session-present flag; this is a broker response."],
    SUBSCRIBE: ["Client asks for delivery on one or more topic filters.", "Includes each filter and maximum requested QoS. Wildcards are allowed in filters."],
    SUBACK: ["Broker acknowledges a subscription request.", "Reports the granted QoS for each filter or indicates that a filter was rejected."],
    PUBLISH: ["Client sends an application message to a topic name.", "Includes topic, QoS and retain flags; QoS 1 and 2 messages also carry a packet identifier."],
    PUBACK: ["Receiver acknowledges a QoS 1 PUBLISH.", "Confirms MQTT protocol receipt, not backend processing or business success."],
    PUBREC: ["Receiver records a QoS 2 PUBLISH.", "First acknowledgement in the QoS 2 four-step delivery exchange."],
    PUBREL: ["Sender releases a QoS 2 message after PUBREC.", "Second phase of the QoS 2 exchange; a retransmission uses the DUP flag."],
    PUBCOMP: ["Receiver completes a QoS 2 exchange.", "Final protocol acknowledgement. Exactly-once applies to this MQTT delivery exchange."],
    PINGREQ: ["Client checks an otherwise idle connection.", "Sent as required by the negotiated keep-alive interval."],
    PINGRESP: ["Broker responds to a PINGREQ.", "A missing response can cause the client to treat the connection as lost."],
    DISCONNECT: ["Client ends its MQTT session gracefully.", "A network failure instead may close the transport without this control packet."]
  };
  const scenarios = {
    telemetry: {
      publisher: "tcu-publisher",
      topic: "vehicle/TCU001/telemetry/speed",
      qos: "1",
      filter: "vehicle/+/telemetry/#",
      subscriber: "fleet-dashboard",
      payload: {
        vehicle_id: "TCU001",
        speed_kph: 62,
        ignition: "ON",
        source: "SIMULATION"
      }
    },
    "remote-command": {
      publisher: "telematics-backend",
      topic: "vehicle/TCU001/command/lock",
      qos: "1",
      filter: "vehicle/TCU001/command/#",
      subscriber: "tcu-TCU001",
      payload: {
        command: "LOCK",
        vehicle_id: "TCU001",
        source: "SIMULATION",
        illustrative_only: true
      }
    },
    health: {
      publisher: "tcu-publisher",
      topic: "vehicle/TCU001/diagnostics/dtc",
      qos: "1",
      filter: "vehicle/+/diagnostics/#",
      subscriber: "service-backend",
      payload: {
        vehicle_id: "TCU001",
        dtc: "P0420",
        status: "STORED",
        source: "SIMULATION"
      }
    },
    fleet: {
      publisher: "tcu-publisher",
      topic: "vehicle/TCU001/status/health",
      qos: "0",
      filter: "vehicle/+/status/#",
      subscriber: "fleet-dashboard",
      payload: {
        vehicle_id: "TCU001",
        battery_voltage: 12.6,
        state: "HEALTHY",
        source: "SIMULATION"
      }
    }
  };

  const liveOption = elements.mode.querySelector('option[value="live"]');
  const liveConfigurationValid = isValidBrokerUrl(brokerUrl);
  let currentMode = "simulation";
  let liveClient = null;
  let liveConnected = false;
  let liveConnectPromise = null;
  let disconnectingLiveClient = false;
  let liveClientId = "";
  let eventCount = 0;
  let subscriptionSequence = 0;
  let deliverySequence = 0;
  let flowQueue = Promise.resolve();
  const subscriptions = [];
  const retainedMessages = new Map();

  function isValidBrokerUrl(value) {
    if (!value) return false;

    let parsed;
    try {
      parsed = new URL(value);
    } catch {
      return false;
    }

    if (parsed.username || parsed.password || parsed.search || parsed.hash) return false;
    const hostname = parsed.hostname.toLowerCase();
    const isLoopback = hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]";

    if (environment === "local") {
      return parsed.protocol === "ws:" && isLoopback;
    }

    return parsed.protocol === "wss:" && !isLoopback;
  }

  function utf8Length(value) {
    return encoder.encode(value).byteLength;
  }

  function validClientId(value) {
    return /^[A-Za-z0-9._-]{1,48}$/.test(value);
  }

  function validPublishTopic(topic) {
    return topic.length > 0 &&
      !topic.includes("\u0000") &&
      !topic.includes("+") &&
      !topic.includes("#") &&
      utf8Length(topic) <= 65535;
  }

  function validTopicFilter(filter) {
    if (!filter || filter.includes("\u0000") || utf8Length(filter) > 65535) return false;

    const levels = filter.split("/");
    for (let index = 0; index < levels.length; index += 1) {
      const level = levels[index];
      if (level.includes("#") && (level !== "#" || index !== levels.length - 1)) return false;
      if (level.includes("+") && level !== "+") return false;
    }
    return true;
  }

  function matchesTopicFilter(filter, topic) {
    if (!validTopicFilter(filter) || !validPublishTopic(topic)) return false;
    const filterLevels = filter.split("/");
    const topicLevels = topic.split("/");

    if (topic.startsWith("$") && (filterLevels[0] === "+" || filterLevels[0] === "#")) {
      return false;
    }

    for (let index = 0; index < filterLevels.length; index += 1) {
      const filterLevel = filterLevels[index];
      if (filterLevel === "#") return true;
      if (index >= topicLevels.length) return false;
      if (filterLevel !== "+" && filterLevel !== topicLevels[index]) return false;
    }

    return filterLevels.length === topicLevels.length;
  }

  function vehicleNamespace(value) {
    return value.startsWith("vehicle/");
  }

  function setState(state, message) {
    elements.state.dataset.state = state;
    elements.state.textContent = message;
  }

  function updateActionHints() {
    const live = currentMode === "live";
    elements.publishHint.textContent = live
      ? (liveConnected ? `LIVE / BROWSER CLIENT ${liveClientId}` : "LIVE / WAITING FOR BROKER")
      : "SIMULATED / NO BROKER TRAFFIC";
    elements.publishButton.textContent = live ? "PUBLISH TO BROKER" : "PUBLISH MESSAGE";
    const arrow = document.createElement("b");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    elements.publishButton.appendChild(arrow);
    elements.subscribeButton.textContent = live ? "SUBSCRIBE ON BROKER" : "ADD SUBSCRIPTION";
  }

  function log(level, source, message) {
    const item = document.createElement("div");
    const time = document.createElement("time");
    const levelLabel = document.createElement("span");
    const sourceLabel = document.createElement("span");
    const messageLabel = document.createElement("span");
    const now = new Date();
    const eventType = level === "TX" || level === "RX" ? ` ${level}` : "";
    const severity = eventType ? "INFO" : level;

    item.className = "mqtt-edu-event";
    item.dataset.level = severity;
    time.className = "mqtt-edu-event-time";
    time.dateTime = now.toISOString();
    time.textContent = now.toLocaleTimeString();
    levelLabel.className = "mqtt-edu-event-level";
    levelLabel.textContent = severity;
    sourceLabel.className = "mqtt-edu-event-source";
    sourceLabel.textContent = `${source}${eventType}`;
    messageLabel.className = "mqtt-edu-event-message";
    const messageText = String(message);
    messageLabel.textContent = messageText.length > MAX_EVENT_MESSAGE_LENGTH
      ? `${messageText.slice(0, MAX_EVENT_MESSAGE_LENGTH)}…`
      : messageText;

    item.append(time, levelLabel, sourceLabel, messageLabel);
    elements.console.appendChild(item);
    eventCount += 1;
    while (elements.console.children.length > MAX_EVENTS) {
      elements.console.firstElementChild.remove();
      eventCount -= 1;
    }
    elements.consoleCount.textContent = `${eventCount} EVENT${eventCount === 1 ? "" : "S"}`;
    elements.console.scrollTop = elements.console.scrollHeight;
  }

  function clearEvents() {
    elements.console.replaceChildren();
    eventCount = 0;
    elements.consoleCount.textContent = "0 EVENTS";
  }

  function updatePayloadCount() {
    const length = utf8Length(elements.payload.value);
    elements.payloadCount.textContent = `${length} / 8192 BYTES`;
    elements.payloadCount.dataset.invalid = length > 8192 ? "true" : "false";
  }

  function packetSequence(qos) {
    if (qos === 2) return ["PUBLISH", "PUBREC", "PUBREL", "PUBCOMP"];
    if (qos === 1) return ["PUBLISH", "PUBACK"];
    return ["PUBLISH"];
  }

  function renderPackets(sequence, context) {
    elements.packets.replaceChildren();
    const contextTopic = context && context.topic ? context.topic : "(topic name)";
    const qos = context && Number.isInteger(context.qos) ? context.qos : 1;
    const retain = context && context.retain ? "RETAIN=1" : "RETAIN=0";

    sequence.forEach((name, index) => {
      const item = document.createElement("article");
      const heading = document.createElement("div");
      const title = document.createElement("b");
      const step = document.createElement("span");
      const description = document.createElement("p");
      const detail = document.createElement("small");
      const packet = packetDescriptions[name];

      item.className = "mqtt-edu-packet-item";
      title.textContent = name;
      step.textContent = sequence.length > 1 ? `${index + 1} / ${sequence.length}` : "INSPECT";
      heading.append(title, step);
      description.textContent = packet ? packet[0] : "MQTT control packet.";
      detail.textContent = packet
        ? `${packet[1]}${name === "PUBLISH" ? ` Current context: ${contextTopic}, QoS ${qos}, ${retain}.` : ""}`
        : "";
      item.append(heading, description, detail);
      elements.packets.appendChild(item);
    });
  }

  function setPacketOperation(name) {
    elements.packetSelect.value = name;
    renderPackets([name], {
      topic: elements.publishTopic.value,
      qos: Number(elements.publishQos.value),
      retain: elements.retain.checked
    });
  }

  function showPacketExchange(sequence, selected, context) {
    elements.packetSelect.value = selected;
    renderPackets(sequence, context);
  }

  function renderSubscriptions() {
    elements.subscriptions.replaceChildren();
    if (subscriptions.length === 0) {
      const empty = document.createElement("div");
      empty.className = "mqtt-edu-empty";
      empty.textContent = "No active subscription filters.";
      elements.subscriptions.appendChild(empty);
      return;
    }

    subscriptions.forEach(subscription => {
      const row = document.createElement("div");
      const copy = document.createElement("div");
      const filter = document.createElement("code");
      const info = document.createElement("small");
      const remove = document.createElement("button");
      row.className = "mqtt-edu-subscription";
      copy.className = "mqtt-edu-subscription-copy";
      filter.textContent = subscription.filter;
      info.textContent = `${subscription.clientId} / QoS ${subscription.qos} / ${subscription.status}`;
      remove.className = "mqtt-edu-remove-subscription";
      remove.type = "button";
      remove.dataset.removeSubscription = String(subscription.id);
      remove.setAttribute("aria-label", `Remove subscription ${subscription.filter}`);
      remove.textContent = "REMOVE";
      copy.append(filter, info);
      row.append(copy, remove);
      elements.subscriptions.appendChild(row);
    });
  }

  function addDelivery(topic, payload, qos, retained, destination, source) {
    const row = document.createElement("article");
    const topicLabel = document.createElement("code");
    const message = document.createElement("p");
    const info = document.createElement("small");
    row.className = "mqtt-edu-delivery";
    topicLabel.textContent = topic;
    message.textContent = payload;
    info.textContent = `${source} → ${destination} / QoS ${qos} / ${retained ? "RETAINED" : "NOT RETAINED"}`;
    row.append(topicLabel, message, info);
    elements.deliveries.prepend(row);
    while (elements.deliveries.children.length > MAX_DELIVERIES) {
      elements.deliveries.lastElementChild.remove();
    }
  }

  function updateTopicExplorer(topic) {
    elements.topicTrail.replaceChildren();
    const labels = ["NAMESPACE", "VEHICLE ID", "MESSAGE FAMILY", "SIGNAL / COMMAND"];
    const levels = topic.split("/");
    levels.forEach((level, index) => {
      const segment = document.createElement("div");
      const value = document.createElement("code");
      const label = document.createElement("span");
      segment.className = "mqtt-edu-topic-segment";
      value.textContent = level || "(empty level)";
      label.textContent = labels[index] || `LEVEL ${index + 1}`;
      segment.append(value, label);
      elements.topicTrail.appendChild(segment);
    });

    if (topic.startsWith("vehicle/")) {
      elements.topicNote.textContent =
        "This topic uses a vehicle namespace followed by a vehicle identifier and application message family. Topic levels are separated by /.";
    } else if (!topic) {
      elements.topicNote.textContent = "Select or enter an MQTT topic name to inspect its levels.";
    } else {
      elements.topicNote.textContent = "Topic names are case-sensitive and split into levels by /. Wildcards belong in subscription filters, not published topic names.";
    }
  }

  function markQos(qos) {
    root.querySelectorAll("[data-mqtt-qos]").forEach(card => {
      card.classList.toggle("active", Number(card.dataset.mqttQos) === qos);
    });
  }

  function setNodeInfo(key) {
    const info = nodeDescriptions[key];
    if (!info) return;
    elements.nodeInfoTitle.textContent = info[0];
    elements.nodeInfoCopy.textContent = info[1];
    root.querySelectorAll(".mqtt-edu-node").forEach(node => {
      node.classList.toggle("is-active", node.dataset.mqttNode === key);
    });
  }

  function setActiveNode(key) {
    root.querySelectorAll(".mqtt-edu-node").forEach(node => {
      node.classList.toggle("is-active", node.dataset.mqttNode === key);
    });
  }

  function wait(milliseconds) {
    return new Promise(resolve => window.setTimeout(resolve, milliseconds));
  }

  function animateRoutes(steps) {
    flowQueue = flowQueue.then(async () => {
      for (const step of steps) {
        const path = root.querySelector(`#mqtt-edu-route-${step.id}`);
        if (!path) continue;
        await animateRoute(path, step.reverse === true);
      }
    }).catch(error => {
      log("ERROR", "ANIMATION", `Diagram animation failed: ${error.message}`);
    });
    return flowQueue;
  }

  function animateRoute(path, reverse) {
    return new Promise(resolve => {
      const length = path.getTotalLength();
      const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 40 : 250;
      let startedAt = null;
      const packet = elements.packetDot;
      path.classList.add("is-active");
      packet.style.display = "block";

      function frame(timestamp) {
        if (startedAt === null) startedAt = timestamp;
        const progress = Math.min((timestamp - startedAt) / duration, 1);
        const distance = (reverse ? 1 - progress : progress) * length;
        const point = path.getPointAtLength(distance);
        packet.setAttribute("cx", String(point.x));
        packet.setAttribute("cy", String(point.y));
        if (progress < 1) {
          window.requestAnimationFrame(frame);
          return;
        }
        path.classList.remove("is-active");
        packet.style.display = "none";
        resolve();
      }

      window.requestAnimationFrame(frame);
    });
  }

  function routeToSubscribers(subscriber, downlink) {
    const clientTarget = /tcu|vehicle|ecu/i.test(subscriber.clientId);
    if (downlink || clientTarget) {
      return [
        { id: "cellular-broker", reverse: true },
        { id: "client-cellular", reverse: true },
        { id: "tcu-client", reverse: true }
      ];
    }

    const destination = /backend|service|cloud/i.test(subscriber.clientId)
      ? "router-backend"
      : "router-dashboard";
    return [{ id: "broker-router" }, { id: destination }];
  }

  function uplinkRoute() {
    return [
      { id: "sensors-can" },
      { id: "can-tcu" },
      { id: "tcu-client" },
      { id: "client-cellular" },
      { id: "cellular-broker" }
    ];
  }

  function downlinkToBrokerRoute() {
    return [
      { id: "router-backend", reverse: true },
      { id: "broker-router", reverse: true }
    ];
  }

  function setModeHints() {
    updateActionHints();
    elements.subscribeButton.disabled = currentMode === "live" && !liveConfigurationValid;
  }

  function refreshLiveStatuses() {
    subscriptions.forEach(subscription => {
      if (liveConnected && subscription.status === "WAITING FOR BROKER") {
        subscribeLive(subscription);
      }
    });
  }

  function connectLiveClient() {
    if (liveConnected && liveClient) return Promise.resolve(liveClient);
    if (liveConnectPromise) return liveConnectPromise;
    if (!liveConfigurationValid) {
      return Promise.reject(new Error("A valid dedicated playground WSS broker must be configured before live mode can connect."));
    }

    const sharedApi = window.MK_MQTT_LAB;
    if (!sharedApi || typeof sharedApi.loadClientLibrary !== "function") {
      return Promise.reject(new Error("The shared MQTT.js loader is unavailable."));
    }

    setState("connecting", "LIVE / LOADING MQTT CLIENT");
    log("INFO", "LIVE", "Loading the shared MQTT.js browser client for the dedicated playground broker.");

    liveConnectPromise = sharedApi.loadClientLibrary().then(mqtt => new Promise((resolve, reject) => {
      if (currentMode !== "live") {
        reject(new Error("Live mode was cancelled before the broker connection started."));
        return;
      }

      liveClientId = `mk_edu_${sharedApi.createSessionId().replace(/-/g, "").slice(0, 24)}`;
      let settled = false;
      const timeout = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        liveConnectPromise = null;
        reject(new Error("Timed out waiting for the MQTT broker CONNACK."));
      }, 12000);

      try {
        liveClient = mqtt.connect(brokerUrl, {
          clientId: liveClientId,
          clean: true,
          connectTimeout: 10000,
          reconnectPeriod: 3000,
          keepalive: 30,
          resubscribe: false
        });
      } catch (error) {
        window.clearTimeout(timeout);
        liveConnectPromise = null;
        reject(error);
        return;
      }

      liveClient.on("connect", () => {
        liveConnected = true;
        setState("connected", `LIVE / BROKER CONNECTED / ${liveClientId}`);
        showPacketExchange(["CONNECT", "CONNACK"], "CONNACK", {
          topic: elements.publishTopic.value,
          qos: Number(elements.publishQos.value),
          retain: elements.retain.checked
        });
        log("OK", "LIVE", `Broker CONNACK received for browser client ${liveClientId}.`);
        updateActionHints();
        refreshLiveStatuses();
        if (!settled) {
          settled = true;
          window.clearTimeout(timeout);
          liveConnectPromise = null;
          resolve(liveClient);
        }
      });
      liveClient.on("reconnect", () => {
        liveConnected = false;
        setState("connecting", "LIVE / RECONNECTING");
        subscriptions.forEach(subscription => {
          if (subscription.status === "ACTIVE / LIVE") subscription.status = "WAITING FOR BROKER";
        });
        renderSubscriptions();
        updateActionHints();
        log("WARN", "LIVE", "Broker connection lost; MQTT.js is attempting reconnection.");
      });
      liveClient.on("offline", () => {
        if (disconnectingLiveClient) return;
        liveConnected = false;
        setState("error", "LIVE / BROKER OFFLINE");
        updateActionHints();
        log("ERROR", "LIVE", "MQTT.js reports that the playground broker is offline.");
      });
      liveClient.on("close", () => {
        liveConnected = false;
        updateActionHints();
        if (disconnectingLiveClient) {
          disconnectingLiveClient = false;
          return;
        }
        setState("error", "LIVE / CONNECTION CLOSED");
        log("WARN", "LIVE", "The playground broker connection closed.");
      });
      liveClient.on("error", error => {
        const message = error && error.message ? error.message : "Unknown MQTT.js error.";
        log("ERROR", "LIVE", `Broker client error: ${message}`);
        if (!liveConnected) setState("error", "LIVE / CONNECTION ERROR");
        if (!settled) {
          settled = true;
          window.clearTimeout(timeout);
          liveConnectPromise = null;
          reject(new Error(message));
        }
      });
      liveClient.on("message", handleLiveMessage);
    })).catch(error => {
      liveConnectPromise = null;
      if (currentMode === "live") setState("error", "LIVE / CONFIGURATION OR CONNECTION ERROR");
      throw error;
    });

    return liveConnectPromise;
  }

  function subscribeLive(subscription) {
    if (!liveClient || !liveConnected || subscription.pending) return;
    subscription.pending = true;
    subscription.status = "SUBSCRIBING / LIVE";
    renderSubscriptions();
    setState("subscribing", "LIVE / REQUESTING SUBSCRIPTION");
    setPacketOperation("SUBSCRIBE");

    liveClient.subscribe(subscription.filter, { qos: subscription.qos }, (error, granted) => {
      subscription.pending = false;
      const grant = Array.isArray(granted) ? granted[0] : null;
      if (error || !grant || grant.qos === 128) {
        subscription.status = "SUBSCRIPTION REJECTED";
        renderSubscriptions();
        setState("error", "LIVE / SUBSCRIPTION REJECTED");
        log("NOK", "LIVE", `Broker rejected subscription ${subscription.filter}${error ? `: ${error.message}` : "."}`);
        return;
      }

      subscription.status = `ACTIVE / LIVE / QOS ${grant.qos}`;
      renderSubscriptions();
      showPacketExchange(["SUBSCRIBE", "SUBACK"], "SUBACK", {
        topic: subscription.filter,
        qos: grant.qos,
        retain: false
      });
      setState("connected", "LIVE / SUBSCRIPTION ACKNOWLEDGED");
      log("OK", "LIVE", `SUBACK granted QoS ${grant.qos} for ${subscription.filter}.`);
    });
  }

  function handleLiveMessage(topic, payloadBytes, packet) {
    if (!payloadBytes || typeof payloadBytes.byteLength !== "number" ||
      payloadBytes.byteLength > MAX_INBOUND_PAYLOAD_BYTES) {
      log("ERROR", "LIVE", `Dropped broker message because its payload exceeds ${MAX_INBOUND_PAYLOAD_BYTES} bytes.`);
      return;
    }
    if (typeof topic !== "string" || !validPublishTopic(topic) ||
      utf8Length(topic) > MAX_INBOUND_TOPIC_BYTES) {
      log("ERROR", "LIVE", "Dropped broker message because its topic name is invalid or exceeds 1024 bytes.");
      return;
    }

    const payload = new TextDecoder().decode(payloadBytes);
    const qos = packet && Number.isInteger(packet.qos) ? packet.qos : 0;
    const retained = Boolean(packet && packet.retain);
    const matched = subscriptions.filter(subscription =>
      subscription.status.startsWith("ACTIVE / LIVE") &&
      matchesTopicFilter(subscription.filter, topic)
    );
    const browserClient = liveClientId || "browser educational client";

    log("RX", "LIVE", `Broker message on ${topic} / QoS ${qos}${retained ? " / retained" : ""}.`);
    if (currentMode === "live") setState("receiving", "LIVE / BROKER MESSAGE RECEIVED");
    if (matched.length === 0) {
      log("WARN", "LIVE", `The broker delivered ${topic}, but no configured filter matched it locally.`);
    } else {
      matched.forEach(subscription => {
        subscription.delivered += 1;
      });
      addDelivery(topic, payload, qos, retained, `BROWSER CLIENT / ${browserClient}`, "LIVE RX");
      log("INFO", "LIVE", `Message matched ${matched.length} configured filter${matched.length === 1 ? "" : "s"} and was delivered to this browser client.`);
    }
    renderSubscriptions();
    if (liveConnected && currentMode === "live") {
      setState("connected", "LIVE / BROKER CONNECTED");
    }
  }

  async function setMode(nextMode) {
    if (nextMode === "simulation") {
      currentMode = "simulation";
      disconnectLiveClient();
      subscriptions.forEach(subscription => {
        subscription.status = "ACTIVE / SIMULATION";
        subscription.pending = false;
      });
      renderSubscriptions();
      setState("simulation", "SIMULATION / NO BROKER TRAFFIC");
      log("INFO", "MODE", "Simulation mode active. All generated messages remain in this page.");
      setModeHints();
      return;
    }

    if (!liveConfigurationValid) {
      elements.mode.value = "simulation";
      setState("error", "LIVE MQTT / CONFIGURATION REQUIRED");
      log("WARN", "CONFIG", brokerUrl
        ? "The dedicated playground broker URL is invalid for this environment; configure WSS for production or loopback WS for local development."
        : "Live MQTT is unavailable because no dedicated playground broker endpoint is configured.");
      return;
    }

    currentMode = "live";
    subscriptions.forEach(subscription => {
      if (subscription.status === "ACTIVE / SIMULATION") {
        subscription.status = "WAITING FOR BROKER";
      }
    });
    renderSubscriptions();
    setModeHints();
    try {
      await connectLiveClient();
    } catch (error) {
      if (currentMode !== "live") return;
      setState("error", "LIVE / CONNECTION FAILED");
      log("ERROR", "LIVE", error.message);
    }
  }

  function disconnectLiveClient() {
    if (liveClient) {
      disconnectingLiveClient = true;
      liveClient.end(true);
      liveClient = null;
    }
    liveConnected = false;
    liveConnectPromise = null;
    liveClientId = "";
    subscriptions.forEach(subscription => {
      if (subscription.status.includes("LIVE") || subscription.status === "WAITING FOR BROKER") {
        subscription.status = "ACTIVE / SIMULATION";
        subscription.pending = false;
      }
    });
    renderSubscriptions();
  }

  function validatePublishForm() {
    const topic = elements.publishTopic.value;
    const clientId = elements.publishClient.value;
    const payload = elements.payload.value;
    let parsedPayload;

    if (!validClientId(clientId)) {
      throw new Error("Publisher client ID must be 1–48 letters, digits, dots, underscores or hyphens.");
    }
    if (!validPublishTopic(topic)) {
      throw new Error("Publish topic must be non-empty, contain no wildcards or NUL, and fit MQTT's topic limit.");
    }
    if (currentMode === "live" && !vehicleNamespace(topic)) {
      throw new Error("Live educational publishing is restricted to the vehicle/ topic namespace.");
    }
    if (utf8Length(payload) > 8192) {
      throw new Error("Payload exceeds the 8192-byte playground limit.");
    }
    try {
      parsedPayload = JSON.parse(payload);
    } catch {
      throw new Error("Payload must be valid JSON.");
    }
    if (!parsedPayload || typeof parsedPayload !== "object" || Array.isArray(parsedPayload)) {
      throw new Error("Payload must be a JSON object.");
    }

    return {
      clientId,
      topic,
      payload,
      qos: Number(elements.publishQos.value),
      retain: elements.retain.checked
    };
  }

  async function publishMessage() {
    try {
      const message = validatePublishForm();
      if (currentMode === "simulation") {
        publishSimulation(message);
      } else {
        await publishLive(message);
      }
    } catch (error) {
      log("NOK", currentMode === "live" ? "LIVE" : "SIM", error.message);
      setState("error", "PUBLISH REJECTED / CHECK INPUT");
      elements.publishTopic.focus();
    }
  }

  function publishSimulation(message) {
    const downlink = /\/command(?:\/|$)/.test(message.topic) ||
      /backend|service|cloud/i.test(message.clientId);
    const matched = subscriptions.filter(subscription =>
      subscription.status === "ACTIVE / SIMULATION" &&
      matchesTopicFilter(subscription.filter, message.topic)
    );

    log("TX", "SIM", `PUBLISH ${message.topic} / QoS ${message.qos}${message.retain ? " / RETAIN=1" : ""}.`);
    showPacketExchange(packetSequence(message.qos), "PUBLISH", message);
    if (message.retain) {
      if (message.payload === "") {
        retainedMessages.delete(message.topic);
      } else {
        retainedMessages.set(message.topic, {
          payload: message.payload,
          qos: message.qos,
          topic: message.topic
        });
        while (retainedMessages.size > MAX_RETAINED_MESSAGES) {
          retainedMessages.delete(retainedMessages.keys().next().value);
        }
      }
    }

    const outbound = downlink ? downlinkToBrokerRoute() : uplinkRoute();
    setState("routing", `SIMULATION / ROUTING ${downlink ? "DOWNLINK" : "UPLINK"}`);
    setActiveNode(downlink ? "backend" : "tcu");

    animateRoutes(outbound).then(async () => {
      if (matched.length === 0) {
        log("WARN", "SIM", `No active filter matched ${message.topic}; broker delivery is not simulated.`);
        setState("simulation", "SIMULATION / NO MATCHING SUBSCRIBER");
        setActiveNode("broker");
        return;
      }

      log("OK", "SIM", `Broker topic matching found ${matched.length} subscriber${matched.length === 1 ? "" : "s"}.`);
      for (const subscription of matched) {
        const deliveryRoute = routeToSubscribers(subscription, downlink);
        setState("routing", `SIMULATION / DELIVERING TO ${subscription.clientId}`);
        setActiveNode("router");
        await animateRoutes(deliveryRoute);
        subscription.delivered += 1;
        const deliveredQos = Math.min(message.qos, subscription.qos);
        addDelivery(message.topic, message.payload, deliveredQos, false, subscription.clientId, "SIM RX");
        log("RX", "SIM", `${message.topic} delivered to ${subscription.clientId} / QoS ${deliveredQos}.`);
      }

      setState("simulation", "SIMULATION / FLOW COMPLETE");
      setActiveNode("broker");
      renderSubscriptions();
    });
  }

  async function publishLive(message) {
    if (!liveConnected || !liveClient) {
      await connectLiveClient();
    }
    if (!liveConnected || !liveClient || currentMode !== "live") {
      throw new Error("The dedicated educational broker is not connected; no message was published.");
    }

    const clientAtPublish = liveClient;
    setState("publishing", "LIVE / PUBLISH REQUEST SENT");
    setPacketOperation("PUBLISH");
    renderPackets(packetSequence(message.qos), message);
    log("TX", "LIVE", `Browser client ${liveClientId} is sending PUBLISH ${message.topic} as logical source ${message.clientId} / QoS ${message.qos}${message.retain ? " / RETAIN=1" : ""}.`);

    await new Promise((resolve, reject) => {
      try {
        clientAtPublish.publish(message.topic, message.payload, {
          qos: message.qos,
          retain: message.retain
        }, error => {
          if (error) {
            reject(new Error(`MQTT.js publish callback reported an error: ${error.message}`));
            return;
          }
          resolve();
        });
      } catch (error) {
        reject(error);
      }
    });

    if (message.qos === 1) {
      showPacketExchange(packetSequence(1), "PUBACK", message);
      log("OK", "LIVE", "MQTT.js publish callback completed after the QoS 1 PUBACK exchange.");
    } else if (message.qos === 2) {
      showPacketExchange(packetSequence(2), "PUBCOMP", message);
      log("OK", "LIVE", "MQTT.js publish callback completed after the QoS 2 protocol exchange.");
    } else {
      showPacketExchange(packetSequence(0), "PUBLISH", message);
      log("INFO", "LIVE", "QoS 0 send callback completed; MQTT defines no PUBACK for this delivery level.");
    }

    if (liveConnected && currentMode === "live") {
      setState("connected", "LIVE / PUBLISH CALLBACK COMPLETE");
    }
  }

  async function addSubscription() {
    const filter = elements.subscribeFilter.value;
    const clientId = elements.subscriberClient.value;
    const qos = Number(elements.subscribeQos.value);
    if (!validClientId(clientId)) {
      log("NOK", "INPUT", "Subscriber client ID must be 1–48 letters, digits, dots, underscores or hyphens.");
      setState("error", "SUBSCRIPTION REJECTED / CHECK CLIENT ID");
      return;
    }
    if (!validTopicFilter(filter)) {
      log("NOK", "INPUT", "Topic filter is invalid. + must occupy one level; # must occupy the final level.");
      setState("error", "SUBSCRIPTION REJECTED / INVALID FILTER");
      return;
    }
    if (currentMode === "live" && !vehicleNamespace(filter)) {
      log("NOK", "INPUT", "Live educational subscriptions are restricted to the vehicle/ topic namespace.");
      setState("error", "SUBSCRIPTION REJECTED / NAMESPACE RESTRICTED");
      return;
    }
    if (subscriptions.some(subscription =>
      subscription.filter === filter && subscription.clientId === clientId
    )) {
      log("WARN", "INPUT", `Subscription ${filter} already exists for ${clientId}.`);
      return;
    }
    if (subscriptions.length >= MAX_SUBSCRIPTIONS) {
      log("NOK", "INPUT", `Subscription limit reached (${MAX_SUBSCRIPTIONS}). Remove a filter before adding another.`);
      setState("error", "SUBSCRIPTION REJECTED / LOCAL LIMIT");
      return;
    }

    const subscription = {
      id: ++subscriptionSequence,
      filter,
      clientId,
      qos,
      delivered: 0,
      pending: false,
      status: currentMode === "live" ? "WAITING FOR BROKER" : "SUBSCRIBING / SIMULATION"
    };
    subscriptions.push(subscription);
    renderSubscriptions();
    setPacketOperation("SUBSCRIBE");

    if (currentMode === "live") {
      log("TX", "LIVE", `SUBSCRIBE request queued for ${filter} / requested QoS ${qos}.`);
      try {
        await connectLiveClient();
        if (liveConnected) subscribeLive(subscription);
      } catch (error) {
        subscription.status = "WAITING FOR BROKER";
        renderSubscriptions();
        log("ERROR", "LIVE", `Subscription was not sent: ${error.message}`);
        setState("error", "LIVE / BROKER UNAVAILABLE");
      }
      return;
    }

    log("TX", "SIM", `SUBSCRIBE ${filter} / requested QoS ${qos}.`);
    setState("subscribing", "SIMULATION / CREATING SUBSCRIPTION");
    await wait(180);
    subscription.status = "ACTIVE / SIMULATION";
    renderSubscriptions();
    showPacketExchange(["SUBSCRIBE", "SUBACK"], "SUBACK", {
      topic: filter,
      qos,
      retain: false
    });
    setState("simulation", "SIMULATION / SUBACK COMPLETE");
    log("OK", "SIM", `Simulated SUBACK granted QoS ${qos} for ${filter}.`);

    retainedMessages.forEach(retained => {
      if (!matchesTopicFilter(filter, retained.topic)) return;
      subscription.delivered += 1;
      const deliveredQos = Math.min(retained.qos, qos);
      addDelivery(retained.topic, retained.payload, deliveredQos, true, clientId, "SIM RETAINED");
      log("RX", "SIM", `Retained ${retained.topic} replayed to ${clientId} / QoS ${deliveredQos}.`);
    });
  }

  function removeSubscription(id) {
    const index = subscriptions.findIndex(subscription => subscription.id === id);
    if (index < 0) return;
    const [subscription] = subscriptions.splice(index, 1);
    const sameFilterRemains = subscriptions.some(item => item.filter === subscription.filter);

    if (currentMode === "live" && liveConnected && !sameFilterRemains) {
      liveClient.unsubscribe(subscription.filter, error => {
        if (error) {
          log("ERROR", "LIVE", `UNSUBSCRIBE failed for ${subscription.filter}: ${error.message}`);
          return;
        }
        log("OK", "LIVE", `Unsubscribed from ${subscription.filter}.`);
      });
    }

    renderSubscriptions();
    log("INFO", currentMode === "live" ? "LIVE" : "SIM", `Removed filter ${subscription.filter} for ${subscription.clientId}.`);
  }

  function loadScenario(name) {
    const scenario = scenarios[name];
    if (!scenario) return;
    elements.publishClient.value = scenario.publisher;
    elements.publishTopic.value = scenario.topic;
    elements.publishQos.value = scenario.qos;
    elements.subscriberClient.value = scenario.subscriber;
    elements.subscribeFilter.value = scenario.filter;
    elements.subscribeQos.value = scenario.qos;
    elements.retain.checked = false;
    elements.payload.value = JSON.stringify(scenario.payload, null, 2);
    root.querySelectorAll("[data-mqtt-scenario]").forEach(button => {
      button.classList.toggle("is-selected", button.dataset.mqttScenario === name);
    });
    markQos(Number(scenario.qos));
    updatePayloadCount();
    updateTopicExplorer(scenario.topic);
    log("INFO", "SCENARIO", `${name.replace("-", " ").toUpperCase()} loaded. Add the shown subscription, then publish to run the ${currentMode === "simulation" ? "local simulation" : "live broker"} flow.`);
    if (currentMode === "simulation") {
      setState("simulation", "SIMULATION / SCENARIO READY");
    } else if (liveConnected) {
      setState("connected", "LIVE / BROKER CONNECTED");
    }
  }

  function updateTopicSample() {
    updateTopicExplorer(elements.topicSample.value);
  }

  function cleanup() {
    if (liveClient) {
      disconnectingLiveClient = true;
      liveClient.end(true);
      liveClient = null;
    }
    liveConnected = false;
  }

  liveOption.disabled = !liveConfigurationValid;
  liveOption.textContent = liveConfigurationValid
    ? `LIVE MQTT / ${environment === "local" ? "LOCAL BROKER CONFIGURED" : "DEDICATED WSS CONFIGURED"}`
    : "LIVE MQTT / NOT CONFIGURED";

  elements.payload.value = JSON.stringify({
    vehicle_id: "TCU001",
    speed_kph: 62,
    ignition: "ON",
    source: "SIMULATION"
  }, null, 2);
  updatePayloadCount();
  updateTopicExplorer(elements.publishTopic.value);
  renderSubscriptions();
  showPacketExchange(["CONNECT", "CONNACK"], "CONNACK", {
    topic: elements.publishTopic.value,
    qos: Number(elements.publishQos.value),
    retain: false
  });
  setNodeInfo("tcu");
  setModeHints();
  setState("simulation", "SIMULATION / NO BROKER TRAFFIC");
  log("INFO", "SIM", "Educational simulator ready. No MQTT broker connection or vehicle traffic is created in simulation mode.");
  log("INFO", "CONFIG", liveConfigurationValid
    ? "A dedicated educational broker is configured. Live mode remains opt-in and isolated from registration traffic."
    : "Live MQTT is unavailable until a dedicated playground broker endpoint is configured.");

  elements.mode.addEventListener("change", () => setMode(elements.mode.value));
  elements.publishButton.addEventListener("click", publishMessage);
  elements.subscribeButton.addEventListener("click", addSubscription);
  elements.clearConsole.addEventListener("click", clearEvents);
  elements.publishTopic.addEventListener("input", () => {
    updateTopicExplorer(elements.publishTopic.value);
    setPacketOperation(elements.packetSelect.value);
  });
  elements.payload.addEventListener("input", updatePayloadCount);
  elements.publishQos.addEventListener("change", () => {
    markQos(Number(elements.publishQos.value));
    setPacketOperation("PUBLISH");
  });
  elements.retain.addEventListener("change", () => setPacketOperation("PUBLISH"));
  elements.subscribeQos.addEventListener("change", () => {
    root.querySelectorAll("[data-mqtt-qos]").forEach(card => {
      card.classList.toggle("active", card.dataset.mqttQos === elements.subscribeQos.value);
    });
  });
  elements.packetSelect.addEventListener("change", () => {
    renderPackets([elements.packetSelect.value], {
      topic: elements.publishTopic.value,
      qos: Number(elements.publishQos.value),
      retain: elements.retain.checked
    });
  });
  elements.topicSample.addEventListener("change", updateTopicSample);
  elements.applyTopic.addEventListener("click", () => {
    elements.publishTopic.value = elements.topicSample.value;
    updateTopicExplorer(elements.topicSample.value);
  });

  root.querySelectorAll("[data-mqtt-qos]").forEach(card => {
    card.addEventListener("click", () => {
      const qos = Number(card.dataset.mqttQos);
      elements.publishQos.value = String(qos);
      elements.subscribeQos.value = String(qos);
      markQos(qos);
      setPacketOperation("PUBLISH");
    });
  });
  root.querySelectorAll("[data-mqtt-scenario]").forEach(button => {
    button.addEventListener("click", () => loadScenario(button.dataset.mqttScenario));
  });
  root.querySelectorAll("[data-mqtt-node]").forEach(node => {
    const activate = () => setNodeInfo(node.dataset.mqttNode);
    node.addEventListener("click", activate);
    node.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });
  });
  elements.subscriptions.addEventListener("click", event => {
    const button = event.target.closest("[data-remove-subscription]");
    if (!button) return;
    removeSubscription(Number(button.dataset.removeSubscription));
  });
  window.addEventListener("pagehide", cleanup, { once: true });
})();
