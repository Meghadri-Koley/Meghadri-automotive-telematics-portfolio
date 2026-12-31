(() => {
  "use strict";

  const hostname = window.location.hostname.toLowerCase();
  const isLocalDevelopment =
    window.location.protocol === "http:" &&
    (hostname === "127.0.0.1" || hostname === "localhost");

  window.MK_MQTT_LAB_ENVIRONMENT =
    isLocalDevelopment ? "local" : "production";

  window.MK_MQTT_LAB_CONFIG = {
    local: {
      brokerUrl: "ws://127.0.0.1:9001",
      readinessUrl: "",
      playgroundBrokerUrl: "ws://127.0.0.1:9001"
    },
    production: {
      brokerUrl: "",
      readinessUrl: "",
      playgroundBrokerUrl: ""
    }
  };
})();
