/* =====================================================
   MK PORTFOLIO — STARTUP & INTERACTION ENGINE
   CONFIGURATION → BOOTUP → PORTFOLIO
   ===================================================== */

(() => {
  "use strict";

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  const body = document.body;

  function startFaviconAnimation() {
    const favicon = $("#site-favicon");

    if (!favicon) return;

    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;

    const context = canvas.getContext("2d");

    if (!context) return;

    let lastFrame = 0;

    function renderFavicon(timestamp) {
      if (!document.hidden && timestamp - lastFrame >= 42) {
        lastFrame = timestamp;

        const styles = window.getComputedStyle(body);
        const background =
          styles.getPropertyValue("--surface").trim() || "#121d18";
        const accent =
          styles.getPropertyValue("--accent").trim() || "#65dba9";
        const text =
          styles.getPropertyValue("--text").trim() || "#e7eee9";
        const pulse = .5 + .5 * Math.sin(timestamp * .006);

        context.clearRect(0, 0, 64, 64);
        context.beginPath();
        context.arc(32, 32, 30, 0, Math.PI * 2);
        context.fillStyle = background;
        context.fill();

        context.beginPath();
        context.arc(32, 32, 24, 0, Math.PI * 2);
        context.lineWidth = 2;
        context.strokeStyle = accent;
        context.globalAlpha = .25;
        context.stroke();

        context.beginPath();
        context.setLineDash([3, 7]);
        context.lineDashOffset = -timestamp * .025;
        context.arc(32, 32, 24, 0, Math.PI * 2);
        context.lineWidth = 2;
        context.globalAlpha = .85;
        context.stroke();
        context.setLineDash([]);
        context.globalAlpha = 1;

        const packetAngle = timestamp * .0016 - Math.PI / 2;
        context.beginPath();
        context.arc(
          32 + Math.cos(packetAngle) * 24,
          32 + Math.sin(packetAngle) * 24,
          3 + pulse,
          0,
          Math.PI * 2
        );
        context.fillStyle = accent;
        context.shadowColor = accent;
        context.shadowBlur = 5 + pulse * 3;
        context.fill();
        context.shadowBlur = 0;

        context.beginPath();
        context.moveTo(12, 39);
        context.lineTo(15, 33);
        context.quadraticCurveTo(16, 30, 20, 30);
        context.lineTo(24, 30);
        context.lineTo(29, 23);
        context.quadraticCurveTo(30, 22, 33, 22);
        context.lineTo(40, 22);
        context.quadraticCurveTo(42, 22, 44, 25);
        context.lineTo(48, 33);
        context.quadraticCurveTo(52, 34, 52, 38);
        context.lineTo(52, 42);
        context.lineTo(12, 42);
        context.closePath();
        context.fillStyle = text;
        context.fill();

        [22, 42].forEach(x => {
          context.beginPath();
          context.arc(x, 42, 4, 0, Math.PI * 2);
          context.fillStyle = background;
          context.fill();
          context.lineWidth = 2;
          context.strokeStyle = accent;
          context.stroke();
        });

        favicon.href = canvas.toDataURL("image/png");
      }

      window.requestAnimationFrame(renderFavicon);
    }

    window.requestAnimationFrame(renderFavicon);
  }

  startFaviconAnimation();

  /* =================================================
     1. ELEMENTS AND STATE
     ================================================= */

  const welcome = $("#welcome-screen");
  const boot = $("#boot-screen");
  const transition = $("#accent-transition");
  const transitionLabel = $("#transition-label");
  const fotaOffer = $("#fota-offer");
  const fotaOfferHeading = $("#fota-offer-heading");
  const fotaOfferCopy = $("#fota-offer-copy");
  const fotaOfferEyebrow = $("#fota-offer-eyebrow");
  const fotaInstallLabel = $("#fota-install-label");
  const fotaPackageId = $("#fota-package-id");
  const fotaCampaignId = $("#fota-campaign-id");
  const fotaConsole = $("#fota-console");
  const fotaConsoleTitle = $("#fota-console-title");
  const fotaVersion = $("#fota-version");

  const enterButton = $("#enter-portfolio");
  const themeButton = $("#header-theme");
  const accentButton = $("#header-accent");
  const fotaInstallButton = $("#fota-install");
  const fotaLaterButton = $("#fota-later");
  const fotaPendingButton = $("#fota-pending");
  const fotaPendingLabel = $("#fota-pending-label");
  const fotaDowngradeButton = $("#fota-downgrade");
  const fotaDowngradeStatus = $("#fota-downgrade-status");

  const bootOutput = $("#boot-output");
  const progressBar = $("#boot-progress");
  const bootPercent = $("#boot-percent");
  const bootStage = $("#boot-stage");
  const fotaPhase = $("#fota-phase");
  const fotaPercent = $("#fota-percent");
  const fotaProgress = $("#fota-progress");
  const fotaProgressFill = $("#fota-progress-fill");
  const fotaLog = $("#fota-log");
  const fotaConsoleState = $("#fota-console-state");
  const fotaSystemChecks = $("#fota-system-checks");
  const fotaRebootCurtain = $("#fota-reboot-curtain");

  const validThemes = ["dark", "light"];
  const validAccents = ["mint", "blue", "amber", "violet"];
  const validRoles = ["engineer", "recruiter", "manager", "enthusiast"];
  const validExplores = ["telematics", "networking", "automation", "experience"];

  const welcomeMessages = {
    engineer:
      "Let's explore the engineering behind connected vehicles.",

    recruiter:
      "Here's a closer look at my experience and capabilities.",

    manager:
      "Explore my engineering contributions and technical ownership.",

    enthusiast:
      "Welcome to the world of automotive systems."
  };

  const explorationTargets = {
    telematics: "#work",
    networking: "#toolkit",
    automation: "#toolkit",
    experience: "#experience"
  };

  const explorationLabels = {
    telematics: "Automotive Telematics",
    networking: "Vehicle Networking",
    automation: "Automation",
    experience: "Professional Experience"
  };

  function readPreference(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch (error) {
      return fallback;
    }
  }

  function savePreference(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      // Storage can be unavailable in restricted browsing contexts.
    }
  }

  let fotaInstalled = false;
  let fotaDeferredThisSession = false;
  let selectedTheme = readPreference("mk-theme", "dark");
  let selectedAccent = readPreference("mk-accent", "mint");
  let selectedRole = readPreference("mk-role", "engineer");
  let selectedExplore = readPreference("mk-explore", "telematics");

  fotaInstalled =
    readPreference("mk-fota-installed", "false") === "true";

  if (fotaInstalled) {
    validAccents.push("burgundy");
  }

  try {
    fotaDeferredThisSession =
      sessionStorage.getItem("mk-fota-deferred") === "true";
  } catch (error) {
    fotaDeferredThisSession = false;
  }

  let bootStarted = false;
  let bootTimers = [];
  let accentChanging = false;
  let hasChosenExplore = false;

  if (!validThemes.includes(selectedTheme)) {
    selectedTheme = "dark";
  }

  if (!validAccents.includes(selectedAccent)) {
    selectedAccent = "mint";
  }

  let fotaOriginalAccent = readPreference(
    "mk-fota-original-accent",
    selectedAccent === "burgundy" ? "mint" : selectedAccent
  );
  if (!["mint", "blue", "amber", "violet"].includes(fotaOriginalAccent)) {
    fotaOriginalAccent = "mint";
  }

  if (!validRoles.includes(selectedRole)) {
    selectedRole = "engineer";
  }

  if (!validExplores.includes(selectedExplore)) {
    selectedExplore = "telematics";
  }

  /* =================================================
     2. THEME AND ACCENT APPLICATION
     ================================================= */

  function updateThemeButtons() {
    $$("#mode-choices .choice").forEach(button => {
      const active = button.dataset.mode === selectedTheme;

      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function updateAccentButtons() {
    $$("#accent-choices .accent-choice").forEach(button => {
      const active =
        button.dataset.accent === selectedAccent;

      button.hidden =
        button.dataset.accent === "burgundy" && !fotaInstalled;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    $("#accent-choices").classList.toggle(
      "fota-unlocked",
      fotaInstalled
    );
  }

  function applyTheme(theme, save = true) {
    if (!validThemes.includes(theme)) return;

    selectedTheme = theme;

    document.documentElement.dataset.theme = theme;
    body.dataset.theme = theme;

    if (save) {
      savePreference("mk-theme", theme);
    }

    updateThemeButtons();
  }

  function applyAccent(accent, save = true) {
    if (!validAccents.includes(accent)) return;

    selectedAccent = accent;

    document.documentElement.dataset.accent = accent;
    body.dataset.accent = accent;

    if (save) {
      savePreference("mk-accent", accent);
    }

    updateAccentButtons();
  }

  // Apply stored settings before startup.
  applyTheme(selectedTheme);
  applyAccent(selectedAccent);

  /* =================================================
     3. INITIAL CONFIGURATION
     ================================================= */

  function selectSingleChoice(container, selector, property, value) {
    if (!container) return;

    $$(selector, container).forEach(button => {
      const active = button.dataset[property] === value;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  $$("#mode-choices .choice").forEach(button => {
    button.addEventListener("click", () => {
      applyTheme(button.dataset.mode);
    });
  });

  $$("#accent-choices .accent-choice").forEach(button => {
    button.addEventListener("click", () => {
      applyAccent(button.dataset.accent);
    });
  });

  $$("#role-choices .choice").forEach(button => {
    button.addEventListener("click", () => {
      selectedRole = button.dataset.role;

      selectSingleChoice(
        $("#role-choices"),
        ".choice",
        "role",
        selectedRole
      );

      updatePersonalizedMessage();
    });
  });

  $$("#explore-choices .choice").forEach(button => {
    button.addEventListener("click", () => {
      selectedExplore = button.dataset.explore;
      hasChosenExplore = true;

      selectSingleChoice(
        $("#explore-choices"),
        ".choice",
        "explore",
        selectedExplore
      );

      updateWelcomeStartSummary();
    });
  });

  function updatePersonalizedMessage() {
    const message = $("#personalized-message");

    if (message) {
      message.textContent =
        welcomeMessages[selectedRole] ||
        welcomeMessages.engineer;
    }
  }

  function updateWelcomeStartSummary() {
    const summary = $("#welcome-start-summary");

    if (!summary) return;

    summary.textContent = hasChosenExplore
      ? `Jump to ${explorationLabels[selectedExplore]}.`
      : "Hero first · see the full portfolio.";
  }

  updatePersonalizedMessage();
  updateWelcomeStartSummary();
  selectSingleChoice(
    $("#role-choices"),
    ".choice",
    "role",
    selectedRole
  );
  selectSingleChoice(
    $("#explore-choices"),
    ".choice",
    "explore",
    selectedExplore
  );

  /* =================================================
     4. BOOT SEQUENCE
     ================================================= */

  const bootMessages = [
    {
      stage: "POWER ON SELF TEST",
      message: "[  0.042] MK-CORE: Power-on sequence initiated",
      status: "OK"
    },
    {
      stage: "SOC INITIALISATION",
      message: "[  0.184] SOC: CPU / memory domains initialised",
      status: "OK"
    },
    {
      stage: "KERNEL INITIALISATION",
      message: "[  0.326] KERNEL: Embedded runtime environment loaded",
      status: "OK"
    },
    {
      stage: "DEVICE DRIVER INITIALISATION",
      message: "[  0.491] DRIVER: Platform interfaces registered",
      status: "OK"
    },
    {
      stage: "COMMUNICATION INTERFACES",
      message: "[  0.672] NET: CAN / CAN FD interfaces detected",
      status: "OK"
    },
    {
      stage: "NETWORK INITIALISATION",
      message: "[  0.843] NET: Automotive Ethernet stack ready",
      status: "OK"
    },
    {
      stage: "USB SUBSYSTEM",
      message: "[  1.014] USB: Host interface initialised",
      status: "OK"
    },
    {
      stage: "ECU DISCOVERY",
      message: "[  1.206] ECU: TCU / IVI / BCM domains registered",
      status: "OK"
    },
    {
      stage: "SECURITY SUBSYSTEM",
      message: "[  1.394] SGW: Secure access interface available",
      status: "OK"
    },
    {
      stage: "POWERTRAIN DOMAIN",
      message: "[  1.582] ECU: ICE engine controller detected",
      status: "OK"
    },
    {
      stage: "CLIMATE DOMAIN",
      message: "[  1.761] ECU: HVAC controller detected",
      status: "OK"
    },
    {
      stage: "DIAGNOSTICS",
      message: "[  1.946] DIAG: UDS / ISO-TP environment ready",
      status: "OK"
    },
    {
      stage: "APPLICATION SERVICES",
      message: "[  2.128] APP: Telematics and automation modules loaded",
      status: "OK"
    },
    {
      stage: "INTERFACE INITIALISATION",
      message: "[  2.312] UI: Portfolio interface mounted",
      status: "OK"
    },
    {
      stage: "SYSTEM READY",
      message: "[  2.500] MK-CORE: All portfolio services operational",
      status: "READY"
    }
  ];

  function clearBootTimers() {
    bootTimers.forEach(timer => clearTimeout(timer));
    bootTimers = [];
  }

  function appendBootLine(item, index) {
    const line = document.createElement("div");
    line.className = "boot-line";

    const message = document.createElement("span");
    message.textContent = item.message;

    const status = document.createElement("span");
    status.className =
      item.status === "READY" ? "info" : "ok";

    status.textContent = `  [${item.status}]`;

    line.append(message, status);
    bootOutput.appendChild(line);

    bootOutput.scrollTop = bootOutput.scrollHeight;

    const progress = Math.round(
      ((index + 1) / bootMessages.length) * 100
    );

    progressBar.style.width = `${progress}%`;

    bootPercent.textContent =
      `${String(progress).padStart(2, "0")}%`;

    bootStage.textContent = item.stage;
  }

  function finishBoot() {
    clearBootTimers();

    progressBar.style.width = "100%";
    bootPercent.textContent = "100%";
    bootStage.textContent = "SYSTEM READY";

    const timer = window.setTimeout(() => {
      boot.classList.add("complete");

      window.setTimeout(() => {
        boot.classList.remove("active");
        boot.setAttribute("aria-hidden", "true");

        // Only now is the portfolio revealed.
        body.dataset.stage = "portfolio";
        body.classList.remove("lock-scroll");

        document.documentElement.style.overflow = "";
        body.style.overflow = "";

        welcome.style.display = "none";

        // A saved selection is only a default; explicit choices jump to that section.
        const target = hasChosenExplore
          ? explorationTargets[selectedExplore]
          : "#about";

        if (target) {
          const section = $(target);

          if (section) {
            window.setTimeout(() => {
              section.scrollIntoView({
                behavior: "smooth",
                block: "start"
              });
            }, 350);
          }
        }

      }, 450);

    }, 450);

    bootTimers.push(timer);
  }

  function playInitialCarIntro() {
    if (!transition) {
      showWelcomeScreen();
      return;
    }

    setTransitionAccent(selectedAccent);
    clearTransitionTimers();
    restartVehicleAnimation();

    const timer = window.setTimeout(() => {
      transition.classList.remove("active");
      showWelcomeScreen();
    }, ACCENT_TRANSITION_DURATION);

    transitionTimers.push(timer);
  }
  function showWelcomeScreen() {
    body.dataset.stage = "configuration";

    body.classList.add("lock-scroll");

    document.documentElement.style.overflow = "hidden";
    body.style.overflow = "hidden";

    welcome.style.display = "";
    welcome.classList.remove("hidden");
    welcome.setAttribute("aria-hidden", "false");
    boot.setAttribute("aria-hidden", "true");
  }

  function startBoot() {
    if (bootStarted) return;

    bootStarted = true;

    // Set the bootup state.
    body.dataset.stage = "bootup";
    body.classList.add("lock-scroll");

    bootOutput.textContent = "";
    progressBar.style.width = "0%";
    bootPercent.textContent = "00%";
    bootStage.textContent = "POWER ON SELF TEST";

    boot.classList.remove("complete");
    boot.classList.add("active");
    boot.setAttribute("aria-hidden", "false");
    welcome.setAttribute("aria-hidden", "true");

    // Start the boot sequence.
    bootMessages.forEach((item, index) => {
      const timer = window.setTimeout(() => {
        appendBootLine(item, index);

        if (index === bootMessages.length - 1) {
          finishBoot();
        }
      }, 160 + index * 190);

      bootTimers.push(timer);
    });
  }

  /* =================================================
     5. CONFIGURATION → BOOTUP
     ================================================= */

  enterButton.addEventListener("click", () => {
    if (bootStarted) return;

    // Persist the selected experience.
    savePreference("mk-role", selectedRole);
    savePreference("mk-explore", selectedExplore);

    // Keep the configuration screen visible until
    // its exit animation has completed.
    welcome.classList.add("hidden");

    window.setTimeout(() => {
      welcome.style.display = "none";
      startBoot();
    }, 550);
  });

  /* =================================================
     6. HEADER THEME SWITCH
     ================================================= */

  themeButton.addEventListener("click", () => {
    const nextTheme =
      selectedTheme === "dark" ? "light" : "dark";

    applyTheme(nextTheme);
  });




  /* =====================================================
   7. VEHICLE TRANSITION ENGINE
   Bootup introduction + accent transitions
   ===================================================== */

  const ACCENT_TRANSITION_DURATION = 1800;
  const ACCENT_SWITCH_DELAY = 900;

  const accentHex = {
    mint: "#65dba9",
    blue: "#398fe8",
    amber: "#d99a36",
    violet: "#a58ae8",
    burgundy: "#c56b7e"
  };

  let transitionTimers = [];

  function nextAccent(current) {
    const index = validAccents.indexOf(current);

    return validAccents[
      (index + 1) % validAccents.length
    ];
  }

  function setTransitionAccent(accent) {
    if (!transition) return;

    const color = accentHex[accent] || accentHex.mint;

    transition.style.setProperty("--transition-accent", color);
  }

  function clearTransitionTimers() {
    transitionTimers.forEach(timer => clearTimeout(timer));
    transitionTimers = [];
  }

  function restartVehicleAnimation() {
    if (!transition) return;

    const car = $(".transition-car", transition);

    transition.classList.remove("active");

    if (car) {
      car.style.animation = "none";
    }

    void transition.offsetWidth;

    if (car) {
      car.style.removeProperty("animation");
    }

    transition.classList.add("active");
  }

  /* -------------------------------
     BOOTUP VEHICLE INTRODUCTION
     ------------------------------- */

  /* -------------------------------
     ACCENT CHANGE
     ------------------------------- */

  function changeAccentTo(newAccent, label) {
    if (
      accentChanging ||
      !transition ||
      !validAccents.includes(newAccent)
    ) {
      return;
    }

    const oldAccent = selectedAccent;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    accentChanging = true;
    document.documentElement.classList.add("lock-scroll");
    body.classList.add("lock-scroll");

    clearTransitionTimers();

    // Start the vehicle animation using the current palette.
    if (transitionLabel) {
      transitionLabel.textContent =
        label || "MK AUTOMOTIVE SYSTEMS · INITIALISING";
    }

    setTransitionAccent(oldAccent);
    restartVehicleAnimation();

    // Change the website palette during the animation.
    const switchTimer = window.setTimeout(() => {
      applyAccent(newAccent);
      setTransitionAccent(newAccent);
    }, ACCENT_SWITCH_DELAY);

    transitionTimers.push(switchTimer);

    // End the transition.
    const finishTimer = window.setTimeout(() => {
      transition.classList.remove("active");
      document.documentElement.classList.remove("lock-scroll");
      body.classList.remove("lock-scroll");
      if (transitionLabel) {
        transitionLabel.textContent =
          "MK AUTOMOTIVE SYSTEMS · INITIALISING";
      }

      const restoreScrollTimer = window.setTimeout(() => {
        const rootStyle = document.documentElement.style;
        const previousScrollBehavior = rootStyle.scrollBehavior;
        rootStyle.scrollBehavior = "auto";
        window.scrollTo(scrollX, scrollY);
        rootStyle.scrollBehavior = previousScrollBehavior;
        accentChanging = false;
      }, 150);
      transitionTimers.push(restoreScrollTimer);
    }, ACCENT_TRANSITION_DURATION);

    transitionTimers.push(finishTimer);
  }

  function changeAccent() {
    changeAccentTo(nextAccent(selectedAccent));
  }

  if (accentButton) {
    accentButton.addEventListener("click", changeAccent);
  }

  /* -------------------------------
     SIMULATED FOTA UPDATE
     ------------------------------- */

  let fotaRunning = false;
  let fotaLogSequence = 0;
  let fotaOperation = "update";

  function showFotaOffer(operation = "update") {
    if (
      body.dataset.stage !== "portfolio" ||
      !fotaOffer ||
      typeof fotaOffer.showModal !== "function"
    ) {
      return;
    }

    fotaOperation = operation;
    const isDowngrade = operation === "downgrade";
    fotaOfferHeading.textContent = isDowngrade
      ? "Restore the original interface."
      : "A fresh cabin interface.";
    fotaOfferCopy.textContent = isDowngrade
      ? "This simulated FOTA downgrade restores the original accent palette and removes the Burgundy / Cream interface added by the firmware update."
      : "This simulated firmware update adds a Burgundy / Cream display theme to the portfolio interface and unlocks it in the accent choices.";
    fotaOfferEyebrow.textContent = isDowngrade
      ? "FIRMWARE ROLLBACK PACKAGE"
      : "CONNECTED INTERFACE PACKAGE";
    fotaInstallLabel.textContent = isDowngrade
      ? "Run firmware downgrade"
      : "Run firmware update";
    fotaPackageId.textContent = isDowngrade
      ? "MK-HMI-BASE / DEMO"
      : "MK-HMI-04.28 / DEMO";
    fotaCampaignId.textContent = isDowngrade
      ? "ROLLBACK / BASELINE"
      : "CAMPAIGN 04.28";
    fotaConsoleTitle.textContent = isDowngrade
      ? "TCU firmware downgrade sequence"
      : "TCU firmware update sequence";
    fotaVersion.textContent = isDowngrade ? "BASE" : "04.28";
    fotaProgress.setAttribute(
      "aria-label",
      isDowngrade
        ? "Simulated firmware downgrade progress"
        : "Simulated firmware update progress"
    );
    $("#fota-offer-state").textContent = "Ready to simulate.";

    fotaOffer.showModal();
    fotaInstallButton.focus();
  }

  function updateFotaPendingButton() {
    if (!fotaPendingButton || !fotaPendingLabel) return;

    fotaPendingLabel.textContent = fotaInstalled
      ? "REPLAY FIRMWARE UPDATE ↗"
      : fotaDeferredThisSession
        ? "RESUME FIRMWARE UPDATE ↗"
        : "START FIRMWARE UPDATE ↗";
    fotaDowngradeButton.disabled = !fotaInstalled;
    fotaDowngradeStatus.textContent = fotaInstalled
      ? "DOWNGRADE RESTORES THE ORIGINAL PALETTE STORED BEFORE THE UPDATE"
      : "DOWNGRADE BECOMES AVAILABLE AFTER A FIRMWARE UPDATE";
  }

  function deferFotaOffer() {
    fotaDeferredThisSession = true;

    try {
      sessionStorage.setItem("mk-fota-deferred", "true");
    } catch (error) {
      fotaDeferredThisSession = true;
    }

    updateFotaPendingButton();
    fotaOffer.close();
  }

  function updateFotaProgress(value) {
    const progress = Math.max(0, Math.min(100, Math.round(value)));

    fotaProgress.setAttribute("aria-valuenow", String(progress));
    fotaProgressFill.style.width = `${progress}%`;
    fotaPercent.textContent =
      `${String(progress).padStart(2, "0")}%`;
  }

  function appendFotaLog(message) {
    const elapsed = fotaLogSequence * 287;
    const seconds = Math.floor(elapsed / 1000);
    const milliseconds = elapsed % 1000;
    const timestamp =
      `00:${String(seconds).padStart(2, "0")}.` +
      String(milliseconds).padStart(3, "0");

    fotaLogSequence += 1;
    fotaLog.textContent += `[${timestamp}] ${message}\n`;
    fotaLog.scrollTop = fotaLog.scrollHeight;
  }

  function setFotaCheck(name, state, label = state) {
    const check = $(`[data-check="${name}"]`, fotaSystemChecks);

    if (!check) return;

    check.dataset.state = state.toLowerCase();
    $("b", check).textContent = label;
  }

  function delayFota(milliseconds) {
    return new Promise(resolve => {
      window.setTimeout(resolve, milliseconds);
    });
  }

  async function runFotaReadiness() {
    fotaPhase.textContent = "READY / SYSTEM CHECK";
    fotaConsoleState.textContent = "PRE-FLIGHT";
    appendFotaLog("ReadinessManager::pre-flight checks started");

    for (const check of $$(".fota-check", fotaSystemChecks)) {
      check.dataset.state = "wait";
      $("b", check).textContent = "WAIT";
    }

    await delayFota(280);
    setFotaCheck("power", "OK");
    appendFotaLog("SystemCheck::supply voltage profile=PASS");
    setFotaCheck("storage", "OK");
    appendFotaLog("SystemCheck::storage headroom=PASS");
    setFotaCheck("slot", "OK");
    appendFotaLog("SystemCheck::inactive slot B available");

    setFotaCheck("update-service", "NOK");
    appendFotaLog("SystemCheck::FOTAManager service=NOK code=SIM_STALE");
    setFotaCheck("network-service", "NOK");
    appendFotaLog("SystemCheck::LinkMonitor service=NOK code=SIM_STALE");
    fotaPhase.textContent = "READY / 2 SERVICES NOK";
    fotaConsoleState.textContent = "SERVICE RESTART REQUIRED";

    await delayFota(1500);
    setFotaCheck("update-service", "RESTART");
    setFotaCheck("network-service", "RESTART");
    fotaPhase.textContent = "RESTARTING SERVICES";
    appendFotaLog("ServiceSupervisor::restart FOTAManager requested");
    appendFotaLog("ServiceSupervisor::restart LinkMonitor requested");

    await delayFota(1350);
    setFotaCheck("update-service", "OK", "OK / RESTARTED");
    setFotaCheck("network-service", "OK", "OK / RESTARTED");
    appendFotaLog("ServiceSupervisor::FOTAManager state=ACTIVE");
    appendFotaLog("ServiceSupervisor::LinkMonitor state=ACTIVE");
    appendFotaLog("ReadinessManager::all systems status=OK");
    fotaPhase.textContent = "READY / ALL SYSTEMS OK";
    fotaConsoleState.textContent = "READY";

    await delayFota(500);
  }

  function shuffledLogs(messages) {
    const shuffled = [...messages];

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] =
        [shuffled[swapIndex], shuffled[index]];
    }

    return shuffled;
  }

  function runFotaPhase(phase, start, end, duration, messages) {
    fotaPhase.textContent = phase;
    const phaseStates = {
      "PACKAGE DOWNLOAD": "DOWNLOADING",
      "PACKAGE VERIFICATION": "VERIFYING",
      "A/B SLOT INSTALLATION": "INSTALLING",
      "POST-BOOT VALIDATION": "POST-BOOT CHECK",
      "CLEANUP / COMMIT": "FINISHING / CLEANUP"
    };
    fotaConsoleState.textContent =
      phaseStates[phase] || "SIMULATED SESSION";

    const logs = shuffledLogs(messages);
    let elapsed = 0;
    let emittedLogs = 0;

    return new Promise(resolve => {
      const timer = window.setInterval(() => {
        elapsed = Math.min(elapsed + 100, duration);
        const fraction = elapsed / duration;
        const targetLogs = Math.floor(fraction * logs.length);

        while (emittedLogs < targetLogs) {
          appendFotaLog(logs[emittedLogs]);
          emittedLogs += 1;
        }

        updateFotaProgress(start + (end - start) * fraction);

        if (elapsed >= duration) {
          while (emittedLogs < logs.length) {
            appendFotaLog(logs[emittedLogs]);
            emittedLogs += 1;
          }

          window.clearInterval(timer);
          resolve();
        }
      }, 100);
    });
  }

  function persistFotaUnlock() {
    let persisted = true;

    if (!fotaInstalled && selectedAccent !== "burgundy") {
      fotaOriginalAccent = selectedAccent;
    }

    try {
      if (!localStorage.getItem("mk-fota-original-accent")) {
        localStorage.setItem(
          "mk-fota-original-accent",
          fotaOriginalAccent
        );
      }
      localStorage.setItem("mk-fota-installed", "true");
    } catch (error) {
      persisted = false;
    }

    fotaInstalled = true;

    if (!validAccents.includes("burgundy")) {
      validAccents.push("burgundy");
    }

    fotaDeferredThisSession = false;
    try {
      sessionStorage.removeItem("mk-fota-deferred");
    } catch (error) {
      fotaDeferredThisSession = false;
    }

    updateAccentButtons();
    updateFotaPendingButton();

    return persisted;
  }

  function persistFotaDowngrade() {
    const savedAccent = readPreference(
      "mk-fota-original-accent",
      fotaOriginalAccent
    );
    const accent =
      validAccents.includes(savedAccent) && savedAccent !== "burgundy"
        ? savedAccent
        : "mint";
    let persisted = true;

    try {
      localStorage.setItem("mk-fota-installed", "false");
      localStorage.setItem("mk-accent", accent);
    } catch (error) {
      persisted = false;
    }

    fotaOriginalAccent = accent;
    fotaInstalled = false;
    const burgundyIndex = validAccents.indexOf("burgundy");
    if (burgundyIndex >= 0) {
      validAccents.splice(burgundyIndex, 1);
    }

    fotaDeferredThisSession = false;
    try {
      sessionStorage.removeItem("mk-fota-deferred");
    } catch (error) {
      fotaDeferredThisSession = false;
    }

    updateAccentButtons();
    updateFotaPendingButton();

    return { persisted, accent };
  }

  async function runFotaSequence() {
    if (fotaRunning) return;

    const isDowngrade = fotaOperation === "downgrade";
    const packageId = isDowngrade
      ? "MK-HMI-BASE / DEMO"
      : "MK-HMI-04.28 / DEMO";
    const targetSlot = isDowngrade ? "A" : "B";
    fotaRunning = true;
    fotaLogSequence = 0;
    fotaLog.textContent = "";
    updateFotaProgress(0);
    fotaConsoleState.textContent = "SIMULATED SESSION";
    fotaOffer.close();
    fotaConsole.showModal();

    appendFotaLog("UART session opened / local simulation only");
    appendFotaLog(
      isDowngrade
        ? "FOTAManager::rollback campaign received id=MK-ROLLBACK-BASE"
        : "FOTAManager::campaign received id=MK-DEMO-042"
    );
    await runFotaReadiness();

    await runFotaPhase("PACKAGE DOWNLOAD", 0, 42, 2600, [
      isDowngrade
        ? "UpdateAgent::rollback profile=TCU_SIM result=PASS"
        : "UpdateAgent::compatibility profile=TCU_SIM result=PASS",
      "DownloadManager::transport=HTTPS mode=SIMULATED",
      "ManifestVerifier::signature valid algorithm=ECDSA_P256",
      "ChunkReceiver::block 0001/0016 crc=PASS",
      isDowngrade
        ? "TransferMonitor::rollback payload received bytes=2,048,000"
        : "TransferMonitor::payload received bytes=2,048,000",
      "FOTAManager::download complete status=VERIFIED"
    ]);

    await runFotaPhase("PACKAGE VERIFICATION", 42, 54, 1100, [
      "PayloadVerifier::SHA256 digest match",
      `DependencyResolver::target package ${packageId}`,
      "VersionController::compatibility check complete"
    ]);

    await runFotaPhase("A/B SLOT INSTALLATION", 54, 90, 3000, [
      isDowngrade
        ? "SlotManager::rollback target slot A selected"
        : "SlotManager::inactive partition B selected",
      isDowngrade
        ? "ImageInstaller::restore bundle=MK-HMI-BASE-DEMO"
        : "ImageInstaller::write bundle=MK-HMI-04.28-DEMO",
      isDowngrade
        ? "PaletteService::restore asset=original-accent"
        : "PaletteService::stage asset=burgundy-cream",
      "ConfigMigrator::schema compatibility=PASS",
      "FlashWriter::chunk verification crc32=PASS",
      `BootControl::pending slot set to ${targetSlot}`,
      "UpdateOrchestrator::install checkpoint=90%"
    ]);

    appendFotaLog("FOTAManager::handoff to BootControl");
    appendFotaLog(
      `BootControl::restart requested reason=${isDowngrade ? "FOTA_ROLLBACK" : "FOTA_DEMO"}`
    );
    fotaPhase.textContent = "REBOOT / BOOT HEALTH CHECK";
    fotaConsoleState.textContent = "TCU REBOOTING";
    fotaRebootCurtain.setAttribute("aria-hidden", "false");
    fotaConsole.classList.add("rebooting");

    await new Promise(resolve => window.setTimeout(resolve, 2200));

    fotaConsole.classList.remove("rebooting");
    fotaRebootCurtain.setAttribute("aria-hidden", "true");
    appendFotaLog(`BootHealthMonitor::slot ${targetSlot} startup=OK`);
    appendFotaLog("NetworkService::vehicle bus status=SIMULATED");

    await runFotaPhase("POST-BOOT VALIDATION", 90, 98, 1400, [
      "FOTAManager::post-boot validation=PASS",
      isDowngrade
        ? "InterfaceService::theme asset original-accent=READY"
        : "InterfaceService::theme asset burgundy-cream=READY",
      "HealthMonitor::critical checks=PASS"
    ]);

    await runFotaPhase("CLEANUP / COMMIT", 98, 100, 900, [
      "CleanupService::temporary package cache removed",
      "UpdateOrchestrator::campaign complete result=SUCCESS"
    ]);

    const result = isDowngrade
      ? persistFotaDowngrade()
      : { persisted: persistFotaUnlock(), accent: "burgundy" };

    appendFotaLog(
      result.persisted
        ? isDowngrade
          ? "PaletteRegistry::original accent restored; Burgundy-Cream removed"
          : "PaletteRegistry::Burgundy-Cream available after reload"
        : "Storage unavailable::palette unlock is for this session only"
    );
    fotaPhase.textContent = result.persisted
      ? isDowngrade
        ? "DOWNGRADE COMPLETE"
        : "UPDATE COMPLETE"
      : "COMPLETE / SAVE UNAVAILABLE";
    fotaConsoleState.textContent = result.persisted
      ? isDowngrade
        ? "DOWNGRADE COMPLETE"
        : "INSTALLATION COMPLETE"
      : "SESSION ONLY";

    await new Promise(resolve => window.setTimeout(resolve, 900));

    fotaConsole.close();
    fotaConsole.classList.remove("rebooting");
    fotaRunning = false;
    changeAccentTo(
      result.accent,
      isDowngrade
        ? "FOTA DOWNGRADE · ORIGINAL PALETTE RESTORED"
        : "FOTA COMPLETE · BURGUNDY / CREAM ENABLED"
    );
  }

  if (fotaInstallButton && fotaOffer && fotaConsole) {
    fotaInstallButton.addEventListener("click", runFotaSequence);
    fotaLaterButton.addEventListener("click", deferFotaOffer);

    if (fotaPendingButton) {
      fotaPendingButton.addEventListener("click", () => {
        showFotaOffer("update");
      });
    }

    if (fotaDowngradeButton) {
      fotaDowngradeButton.addEventListener("click", () => {
        showFotaOffer("downgrade");
      });
    }

    fotaOffer.addEventListener("cancel", event => {
      event.preventDefault();
      deferFotaOffer();
    });

    fotaConsole.addEventListener("cancel", event => {
      event.preventDefault();
    });

    updateFotaPendingButton();
  }


  /* =================================================
     8. MOBILE NAVIGATION
     ================================================= */

  const menuButton = $("#header-menu");
  const nav = $("#main-nav");

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");

      menuButton.setAttribute(
        "aria-expanded",
        String(isOpen)
      );
    });

    $$("#main-nav a").forEach(link => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");

        menuButton.setAttribute(
          "aria-expanded",
          "false"
        );
      });
    });

    document.addEventListener("click", event => {
      if (
        !nav.contains(event.target) &&
        !menuButton.contains(event.target)
      ) {
        nav.classList.remove("open");

        menuButton.setAttribute(
          "aria-expanded",
          "false"
        );
      }
    });
  }

  /* =================================================
     9. ACTIVE NAVIGATION STATE
     ================================================= */

  const navLinks = $$("#main-nav a");

  const sections = navLinks
    .map(link =>
      document.querySelector(
        link.getAttribute("href")
      )
    )
    .filter(Boolean);

  if ("IntersectionObserver" in window) {
    const sectionObserver =
      new IntersectionObserver(entries => {

        entries.forEach(entry => {
          if (!entry.isIntersecting) return;

          navLinks.forEach(link => {
            const active =
              link.getAttribute("href") ===
              `#${entry.target.id}`;

            link.classList.toggle("active", active);
          });
        });

      }, {
        rootMargin: "-30% 0px -60% 0px",
        threshold: 0
      });

    sections.forEach(section => {
      sectionObserver.observe(section);
    });
  }

  /* =================================================
     10. MQTT CONTACT HANDSHAKE PREVIEW
     ================================================= */

  const contactHandshake = $("#contact-handshake");
  const contactTopic = $("#contact-topic");
  const contactTopicPath = $("#contact-topic-path");
  const contactEmail = $("#contact-email");
  const contactHandshakeButton = $("#contact-handshake-start");
  const contactHandshakeStatus = $("#contact-handshake-status");
  const contactHandshakePhase = $("#handshake-phase");

  if (
    contactHandshake &&
    contactTopic &&
    contactTopicPath &&
    contactEmail &&
    contactHandshakeButton &&
    contactHandshakeStatus &&
    contactHandshakePhase
  ) {
    const contactTopics = {
      telematics: {
        label: "automotive telematics",
        topic: "automotive-telematics"
      },
      embedded: {
        label: "embedded software",
        topic: "embedded-software"
      },
      automation: {
        label: "automation and testing",
        topic: "automation-testing"
      },
      collaboration: {
        label: "another engineering idea",
        topic: "engineering-idea"
      },
      recruiting: {
        label: "recruiting and role fit",
        topic: "recruiting-role-fit"
      },
      "team-collaboration": {
        label: "engineering team collaboration",
        topic: "engineering-team-collaboration"
      }
    };
    const contactAudiences = {
      recruiter: {
        headingLead: "Recruiting for a role?",
        headingAccent: "Let's talk fit.",
        description:
          "Share the role, level and location. I can highlight relevant work across automotive telematics, embedded systems, vehicle networking and test automation.",
        flowEyebrow: "RECRUITER / ROLE DISCUSSION",
        flowLead: "Have a role in mind?",
        flowAccent: "Let's talk.",
        flowDescription:
          "Choose a topic and preview an email. Include the position, level and location so I can share the most relevant experience.",
        topic: "recruiting",
        previewLabel: "Preview role-fit handoff",
        emailLabel: "Email about a role",
        consoleComment: "/* Let's see where my experience fits your role */"
      },
      manager: {
        headingLead: "Have an engineering challenge?",
        headingAccent: "Let's explore it.",
        description:
          "Share your team's goals, system scope or validation challenge. We can discuss how connected-vehicle, diagnostics and automation experience might help.",
        flowEyebrow: "ENGINEERING / TEAM DISCUSSION",
        flowLead: "Discuss the challenge.",
        flowAccent: "Explore collaboration.",
        flowDescription:
          "Choose a topic and preview an email. Include the system scope, team goals and technical priorities to start with context.",
        topic: "team-collaboration",
        previewLabel: "Preview team handoff",
        emailLabel: "Discuss team needs",
        consoleComment: "/* Aligning automotive systems work with team goals */"
      },
      default: {
        headingLead: "Have a system in mind?",
        headingAccent: "Let's connect.",
        description:
          "Open to conversations around automotive telematics, embedded software, vehicle systems, system engineering and automation development.",
        flowEyebrow: "MQTT / CONTACT HANDOFF",
        flowLead: "Send a signal.",
        flowAccent: "Start a conversation.",
        flowDescription:
          "Choose a topic and preview a CONNECT → CONNACK → PUBLISH exchange. Nothing leaves this page unless you choose to open and send an email.",
        topic: "telematics",
        previewLabel: "Preview handshake",
        emailLabel: "Open email composer",
        consoleComment: "/* A new engineering connection starts here */"
      }
    };
    const contactHeadingLead = $("#contact-heading-lead");
    const contactHeadingAccent = $("#contact-heading-accent");
    const contactDescription = $("#contact-description");
    const contactFlowEyebrow = $("#contact-flow-eyebrow");
    const contactFlowLead = $("#contact-flow-lead");
    const contactFlowAccent = $("#contact-flow-accent");
    const contactFlowDescription = $("#contact-flow-description");
    const contactPreviewLabel = $("#contact-preview-label");
    const contactEmailLabel = $("#contact-email-label");
    const contactConsoleComment = $("#contact-console-comment");
    const contactEmailAddress =
      contactEmail.getAttribute("href").split("?")[0];
    const contactHandshakeSteps =
      $$("[data-handshake-step]", contactHandshake);
    const contactHandshakeButtonLabel =
      $("span", contactHandshakeButton);
    let contactHandshakeTimers = [];
    let contactHandshakeRunning = false;

    function selectedContactTopic() {
      return contactTopics[contactTopic.value] ||
        contactTopics.telematics;
    }

    function updateContactEmail() {
      const topic = selectedContactTopic();
      const subject =
        selectedRole === "recruiter"
          ? `Role discussion: ${topic.label}`
          : selectedRole === "manager"
            ? `Engineering collaboration: ${topic.label}`
            : `Let's connect about ${topic.label}`;
      const encodedSubject = encodeURIComponent(subject);
      const messageBody =
        selectedRole === "recruiter"
          ? `Hello Meghadri,\n\nI'd like to discuss a role opportunity related to ${topic.label} and how your automotive systems experience could align.\n\nRole title:\nLocation:\nHiring timeline:\n\n`
          : selectedRole === "manager"
            ? `Hello Meghadri,\n\nI'd like to discuss ${topic.label} and where your experience could support our team.\n\nSystem or domain:\nTeam goal:\nCurrent challenge:\n\n`
            : `Hi Meghadri,\n\nI'd like to discuss ${topic.label}.\n\n`;
      const message = encodeURIComponent(
        messageBody
      );

      contactTopicPath.textContent = `mk/contact/${topic.topic}`;
      contactEmail.href =
        `${contactEmailAddress}?subject=${encodedSubject}&body=${message}`;
    }

    function updateContactAudience() {
      const audience =
        contactAudiences[selectedRole] || contactAudiences.default;

      contactHeadingLead.textContent = audience.headingLead;
      contactHeadingAccent.textContent = audience.headingAccent;
      contactDescription.textContent = audience.description;
      contactFlowEyebrow.textContent = audience.flowEyebrow;
      contactFlowLead.textContent = audience.flowLead;
      contactFlowAccent.textContent = audience.flowAccent;
      contactFlowDescription.textContent = audience.flowDescription;
      contactPreviewLabel.textContent = audience.previewLabel;
      contactEmailLabel.textContent = audience.emailLabel;
      contactConsoleComment.textContent = audience.consoleComment;
      contactTopic.value = audience.topic;
      updateContactEmail();
    }

    function updateHandshakeSteps(activeIndex) {
      contactHandshakeSteps.forEach((step, index) => {
        step.classList.toggle("is-active", index === activeIndex);
        step.classList.toggle(
          "is-complete",
          activeIndex === contactHandshakeSteps.length ||
            index < activeIndex
        );
      });
    }

    function setHandshakePhase(step, index, phase, message) {
      contactHandshake.dataset.step = step;
      contactHandshakePhase.textContent = phase;
      contactHandshakeStatus.textContent = message;
      updateHandshakeSteps(index);
    }

    contactTopic.addEventListener("change", () => {
      updateContactEmail();

      if (contactHandshakeRunning) return;

      contactHandshake.dataset.step = "ready";
      contactHandshakePhase.textContent = "READY";
      contactHandshakeStatus.textContent =
        `Ready to preview ${selectedContactTopic().label}. Nothing has been sent.`;
      contactHandshakeButtonLabel.textContent = "Preview handshake";
      updateHandshakeSteps(-1);
    });

    $$("#role-choices .choice").forEach(button => {
      button.addEventListener("click", updateContactAudience);
    });

    contactHandshakeButton.addEventListener("click", () => {
      if (contactHandshakeRunning) return;

      contactHandshakeTimers.forEach(timer => clearTimeout(timer));
      contactHandshakeTimers = [];
      contactHandshakeRunning = true;
      contactTopic.disabled = true;
      contactHandshakeButton.disabled = true;
      contactHandshakeButtonLabel.textContent = "Handshake in progress";

      const topic = selectedContactTopic();
      const phases = [
        {
          step: "connect",
          phase: "CONNECT",
          message: `CONNECT preview started for ${topic.label}.`
        },
        {
          step: "connack",
          phase: "CONNACK",
          message: "CONNACK preview received. This exchange is local only."
        },
        {
          step: "publish",
          phase: "PUBLISH",
          message: `PUBLISH preview queued on mk/contact/${topic.topic}.`
        }
      ];

      function playPhase(index) {
        const currentPhase = phases[index];

        if (!currentPhase) {
          contactHandshake.dataset.step = "complete";
          contactHandshakePhase.textContent = "PREVIEW COMPLETE";
          contactHandshakeStatus.textContent =
            "Preview complete. No broker connection or email was made.";
          updateHandshakeSteps(contactHandshakeSteps.length);
          contactHandshakeRunning = false;
          contactTopic.disabled = false;
          contactHandshakeButton.disabled = false;
          contactHandshakeButtonLabel.textContent = "Replay handshake";
          return;
        }

        setHandshakePhase(
          currentPhase.step,
          index,
          currentPhase.phase,
          currentPhase.message
        );

        const timer = window.setTimeout(() => {
          playPhase(index + 1);
        }, 740);

        contactHandshakeTimers.push(timer);
      }

      playPhase(0);
    });

    updateContactAudience();
  }

  /* =================================================
     LIVE NETWORK CONDITIONS
     ================================================= */

  const networkLinkState = $("#network-link-state");
  const networkOnlineValue = $("#network-online-value");
  const networkType = $("#network-type");
  const networkEffectiveType = $("#network-effective-type");
  const networkEstimatedRtt = $("#network-estimated-rtt");
  const networkDownlink = $("#network-downlink");
  const networkDataSaver = $("#network-data-saver");
  const networkLatency = $("#network-latency");
  const networkCheckButton = $("#network-check-button");
  const networkCheckLabel = $("#network-check-label");
  const networkProbeStatus = $("#network-probe-status");
  const networkLastChecked = $("#network-last-checked");

  function updateNetworkReadings() {
    if (!networkLinkState || !networkOnlineValue) return;

    const online = navigator.onLine;
    const connection = navigator.connection;

    networkLinkState.dataset.state = online ? "online" : "offline";
    networkOnlineValue.textContent = online
      ? "BROWSER REPORTS ONLINE"
      : "BROWSER REPORTS OFFLINE";
    networkType.textContent =
      connection && connection.type
        ? connection.type.toUpperCase()
        : "NOT EXPOSED";
    networkEffectiveType.textContent =
      connection && connection.effectiveType
        ? connection.effectiveType.toUpperCase()
        : "NOT EXPOSED";
    networkEstimatedRtt.textContent =
      connection && Number.isFinite(connection.rtt) && connection.rtt > 0
        ? `${Math.round(connection.rtt)} ms`
        : "NOT EXPOSED";
    networkDownlink.textContent =
      connection && Number.isFinite(connection.downlink) && connection.downlink > 0
        ? `${connection.downlink.toFixed(1)} Mbps`
        : "NOT EXPOSED";
    networkDataSaver.textContent =
      connection && typeof connection.saveData === "boolean"
        ? connection.saveData
          ? "ON"
          : "OFF"
        : "NOT EXPOSED";
  }

  async function runNetworkCheck() {
    if (
      !networkCheckButton ||
      !networkCheckLabel ||
      networkCheckButton.disabled
    ) {
      return;
    }

    networkCheckButton.disabled = true;
    networkCheckButton.setAttribute("aria-busy", "true");
    networkCheckLabel.textContent = "Checking";
    networkLatency.textContent = "CHECKING...";
    networkProbeStatus.textContent = "Measuring a request to the portfolio host…";
    networkLastChecked.textContent = new Date().toLocaleTimeString();

    let timeout = 0;

    try {
      if (window.location.protocol === "file:") {
        networkLatency.textContent = "UNAVAILABLE";
        networkProbeStatus.textContent =
          "Open the hosted site over HTTP(S) to measure a live request; a file preview has no network host.";
        return;
      }

      if (typeof AbortController !== "function") {
        networkLatency.textContent = "UNAVAILABLE";
        networkProbeStatus.textContent =
          "This browser cannot run a timed request to the portfolio host.";
        return;
      }

      const controller = new AbortController();
      timeout = window.setTimeout(() => controller.abort(), 8000);
      const endpoint = new URL("favicon.svg", document.baseURI);
      endpoint.searchParams.set("network-check", String(Date.now()));
      const startedAt = performance.now();
      const response = await fetch(endpoint.href, {
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal
      });
      await response.arrayBuffer();
      const elapsed = Math.max(0, Math.round(performance.now() - startedAt));

      if (!response.ok) {
        networkLatency.textContent = `HTTP ${response.status}`;
        networkProbeStatus.textContent =
          `The portfolio host responded with HTTP ${response.status}; no latency reading was recorded.`;
        return;
      }

      networkLatency.textContent = `${elapsed} ms`;
      networkProbeStatus.textContent =
        `Portfolio host responded with HTTP ${response.status}. This includes host response time, not radio RTT.`;
    } catch (error) {
      networkLatency.textContent =
        error && error.name === "AbortError" ? "TIMEOUT" : "UNAVAILABLE";
      networkProbeStatus.textContent =
        error && error.name === "AbortError"
          ? "The portfolio host did not respond within 8 seconds."
          : "Could not reach the portfolio host. Check the connection and retry.";
    } finally {
      if (timeout) window.clearTimeout(timeout);
      networkCheckButton.disabled = false;
      networkCheckButton.removeAttribute("aria-busy");
      networkCheckLabel.textContent = "Run live check";
    }
  }

  if (networkLinkState) {
    updateNetworkReadings();
    window.addEventListener("online", updateNetworkReadings);
    window.addEventListener("offline", updateNetworkReadings);

    if (
      navigator.connection &&
      typeof navigator.connection.addEventListener === "function"
    ) {
      navigator.connection.addEventListener("change", updateNetworkReadings);
    }
  }

  if (networkCheckButton) {
    networkCheckButton.addEventListener("click", runNetworkCheck);
  }

  /* =================================================
     11. FOOTER YEAR
     ================================================= */

  const year = $("#current-year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  /* =================================================
     11. INITIAL STARTUP SEQUENCE
     CAR INTRO → CONFIGURATION → BOOTUP → PORTFOLIO
     ================================================= */

  // Lock scrolling during the initial experience.
  body.dataset.stage = "intro";

  body.classList.add("lock-scroll");

  document.documentElement.style.overflow = "hidden";
  body.style.overflow = "hidden";

  // Hide welcome and boot screens during the car intro.
  welcome.style.display = "none";

  boot.classList.remove("active");
  boot.classList.remove("complete");

  // Start the car animation after the browser renders.
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      playInitialCarIntro();
    });
  });

})();

