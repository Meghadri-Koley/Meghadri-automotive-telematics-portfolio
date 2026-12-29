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

  const enterButton = $("#enter-portfolio");
  const themeButton = $("#header-theme");
  const accentButton = $("#header-accent");

  const bootOutput = $("#boot-output");
  const progressBar = $("#boot-progress");
  const bootPercent = $("#boot-percent");
  const bootStage = $("#boot-stage");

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

  let selectedTheme = readPreference("mk-theme", "dark");
  let selectedAccent = readPreference("mk-accent", "mint");
  let selectedRole = readPreference("mk-role", "engineer");
  let selectedExplore = readPreference("mk-explore", "telematics");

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

      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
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
    violet: "#a58ae8"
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

  function changeAccent() {
    if (accentChanging || !transition) return;

    const oldAccent = selectedAccent;
    const newAccent = nextAccent(oldAccent);

    accentChanging = true;
    document.documentElement.classList.add("lock-scroll");
    body.classList.add("lock-scroll");

    clearTransitionTimers();

    // Start the vehicle animation using the current palette.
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
      accentChanging = false;
    }, ACCENT_TRANSITION_DURATION);

    transitionTimers.push(finishTimer);
  }

  if (accentButton) {
    accentButton.addEventListener("click", changeAccent);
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
      }
    };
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
      const subject = encodeURIComponent(
        `Let's connect about ${topic.label}`
      );
      const message = encodeURIComponent(
        `Hi Meghadri,\n\nI'd like to discuss ${topic.label}.\n\n`
      );

      contactTopicPath.textContent = `mk/contact/${topic.topic}`;
      contactEmail.href =
        `${contactEmailAddress}?subject=${subject}&body=${message}`;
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

    updateContactEmail();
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

