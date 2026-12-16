(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const STORAGE_KEY = "crimson-os-state-v1";
  const LEGACY_STORAGE_KEY = "crimson09";
  const MAX_HISTORY = 100;
  const MAX_OUTPUT_LINES = 220;
  const SECRET_COMMANDS = [
    ["omega help", "Display the classified command directory"],
    ["omega status", "Run subsystem diagnostics"],
    ["omega network", "Open the fictional network visualisation"],
    ["omega files", "List virtual classified files"],
    ["omega logs", "Read fictional system logs"],
    ["omega core", "Open the animated system core"],
    ["omega matrix", "Run enhanced digital rain"],
    ["omega theme", "Toggle the Omega interface theme"],
    ["omega arcade", "Open the Omega Arcade"],
    ["omega snake", "Launch Snake"],
    ["omega pong", "Launch Pong"],
    ["omega 2048", "Launch 2048"],
    ["omega exit", "Return to the normal terminal"],
    ["lock omega", "Reset fictional Omega access"]
  ];
  const BASE_FILES = {
    "/": { type: "dir" },
    "/home": { type: "dir" },
    "/home/operator": { type: "dir" },
    "/home/operator/projects": { type: "dir" },
    "/home/operator/readme.txt": {
      type: "file",
      content: "Welcome to CRIMSON OS. Type help to view the standard command directory."
    },
    "/home/operator/mission.log": {
      type: "file",
      content: "Mission: observe, learn, test and improve. All signals are simulated."
    },
    "/home/operator/system.cfg": {
      type: "file",
      content: "theme=crimson\nmode=simulation\nnetwork=disabled"
    },
    "/home/operator/projects/fragment.txt": {
      type: "file",
      content: "A quiet signal repeats: Ω-777."
    },
    "/system": { type: "dir" },
    "/system/phantom.log": {
      type: "file",
      content: "SIMULATION LOG: phantom process returned no external data."
    },
    "/system/omega.log": {
      type: "file",
      content: "OMEGA-777 // LOCAL DEMONSTRATION AUTHORIZATION."
    }
  };
  const NORMAL_COMMANDS = [
    "help", "status", "scan", "files", "ls", "cat", "matrix", "binary",
    "password", "whoami", "date", "echo", "clear", "reboot", "history",
    "pwd", "cd", "mkdir", "touch", "write", "rm", "tree", "find",
    "ping", "trace", "diagnostics", "monitor", "processes", "uptime",
    "logs", "banner", "hex", "unhex", "base64", "unbase64", "unlock",
    "lock", "omega", "logout"
  ];
  const NETWORK_NODE_DETAILS = {
    one: {
      name: "NODE 01",
      description: "Primary telemetry relay / fictional local route.",
      latency: "12ms / SIM",
      route: "192.0.2.10"
    },
    two: {
      name: "NODE 02",
      description: "Archive relay / fictional local cache.",
      latency: "18ms / SIM",
      route: "192.0.2.20"
    },
    three: {
      name: "NODE 03",
      description: "Signal relay / fictional diagnostic route.",
      latency: "09ms / SIM",
      route: "192.0.2.30"
    },
    four: {
      name: "NODE 04",
      description: "Fallback relay / fictional reserve route.",
      latency: "24ms / SIM",
      route: "192.0.2.40"
    }
  };
  const VIRTUAL_LOGS = [
    "[BOOT] Crimson core simulation online.",
    "[VFS] Virtual filesystem mounted.",
    "[NET] External routes disabled.",
    "[SYS] All telemetry marked SIM."
  ];

  function readSavedState() {
    try {
      const current = localStorage.getItem(STORAGE_KEY);
      const previous = current === null ? localStorage.getItem(LEGACY_STORAGE_KEY) : current;
      if (!previous) return {};
      const parsed = JSON.parse(previous);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        console.error("Saved CRIMSON OS data has an invalid format.");
        return {};
      }
      return parsed;
    } catch (error) {
      console.error("Unable to restore CRIMSON OS data from local storage.", error);
      return {};
    }
  }

  const saved = readSavedState();
  const files = { ...BASE_FILES, ...(saved.files && typeof saved.files === "object" ? saved.files : {}) };
  const scores = {
    snake: Math.max(0, Number(saved.scores && saved.scores.snake) || 0),
    pong: Math.max(0, Number(saved.scores && saved.scores.pong) || 0),
    "2048": Math.max(0, Number(saved.scores && saved.scores["2048"]) || 0)
  };
  let operator = typeof saved.operator === "string"
    ? saved.operator.slice(0, 30)
    : (typeof saved.user === "string" ? saved.user.slice(0, 30) : "operator");
  let currentDirectory = "/home/operator";
  let currentPage = "dashboard";
  let sessionStarted = Date.now();
  let commandHistory = [];
  let historyIndex = 0;
  let outputGeneration = 0;
  let outputQueue = Promise.resolve();
  let omegaUnlocked = saved.omegaUnlocked === true || Number(saved.level) >= 3;
  let omegaTheme = saved.omegaTheme === true;
  let reducedMotion = saved.reducedMotion === true;
  let scanSequence = 0;
  let selectedNetworkOrbit = null;

  const output = $("terminalOutput");
  const commandInput = $("commandInput");
  const terminalWindow = $("terminalWindow");
  const minimiser = $("minimiseTerminal");

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        operator,
        files,
        scores,
        omegaUnlocked,
        omegaTheme,
        reducedMotion
      }));
    } catch (error) {
      console.error("Unable to save CRIMSON OS data to local storage.", error);
      const notice = $("settingsNotice");
      if (notice) notice.textContent = "Browser storage is unavailable; changes are temporary.";
    }
  }

  function wait(milliseconds) {
    return new Promise(resolve => setTimeout(resolve, milliseconds));
  }

  function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  function trimOutput() {
    while (output.children.length > MAX_OUTPUT_LINES) output.firstElementChild.remove();
  }

  function appendLineNow(text, className = "muted") {
    const line = document.createElement("div");
    line.className = `terminal-line ${className}`;
    line.textContent = String(text);
    output.appendChild(line);
    trimOutput();
    output.scrollTop = output.scrollHeight;
    return line;
  }

  function printLine(text, className = "muted", animated = true) {
    const token = outputGeneration;
    const task = outputQueue.then(async () => {
      if (token !== outputGeneration) return;
      const line = appendLineNow("", className);
      const content = String(text);
      if (!animated || content.length > 420 || reducedMotion) {
        line.textContent = content;
        output.scrollTop = output.scrollHeight;
        return;
      }
      for (let index = 0; index < content.length; index++) {
        if (token !== outputGeneration) {
          line.remove();
          return;
        }
        line.textContent += content[index];
        output.scrollTop = output.scrollHeight;
        if (index % 2 === 0) await wait(5);
      }
    });
    outputQueue = task.catch(error => {
      console.error("Terminal output rendering failed.", error);
      appendLineNow("Terminal output could not be rendered.", "error");
    });
    return outputQueue;
  }

  function printInfoPanel() {
    const token = outputGeneration;
    const task = outputQueue.then(() => {
      if (token !== outputGeneration) return;
      const panel = document.createElement("section");
      panel.className = "help-terminal-panel";
      panel.setAttribute("aria-label", "System help and classified status");
      const sections = [
        {
          title: "GLOBAL NETWORK",
          lines: ["NODE 01 — ONLINE", "NODE 02 — ONLINE", "NODE 03 — ONLINE", "NODE 04 — ONLINE"]
        },
        {
          title: "CLASSIFIED STATUS",
          lines: ["OMEGA-777", "SIMULATED ACCESS"]
        },
        {
          title: "REMEMBER",
          lines: ["POWER IS A TOOL.", "USE IT WISELY."]
        }
      ];
      sections.forEach(section => {
        const card = document.createElement("div");
        card.className = "help-terminal-card";
        const heading = document.createElement("h3");
        heading.textContent = section.title;
        card.appendChild(heading);
        section.lines.forEach(text => {
          const line = document.createElement("p");
          line.textContent = text;
          if (text === "OMEGA-777") line.className = "omega-clue";
          card.appendChild(line);
        });
        panel.appendChild(card);
      });
      output.appendChild(panel);
      trimOutput();
      output.scrollTop = output.scrollHeight;
    });
    outputQueue = task.catch(error => {
      console.error("Help panel rendering failed.", error);
      appendLineNow("Help panel could not be rendered.", "error");
    });
    return outputQueue;
  }

  function clearTerminal() {
    outputGeneration++;
    outputQueue = Promise.resolve();
    output.replaceChildren();
  }

  function updateOperatorLabels() {
    setText("sessionName", `OPERATOR / ${operator.toUpperCase()}`);
    setText("footerOperator", operator.toUpperCase());
    setText("commandPrompt", `${operator}@crimson:~$`);
    setText("omegaState", omegaUnlocked ? "ACTIVE" : "LOCKED");
    setText("omegaMonitorState", omegaUnlocked ? "ACTIVE" : "LOCKED");
    setText("footerOmega", omegaUnlocked ? "ACTIVE" : "LOCKED");
    setText("settingsOmegaState", omegaUnlocked
      ? "The fictional Omega command layer is unlocked in this browser."
      : "The Omega command layer is currently locked.");
    document.body.classList.toggle("omega-theme", omegaTheme);
    document.body.classList.toggle("reduced-motion", reducedMotion);
    $("reducedMotion").checked = reducedMotion;
    updateNetworkOrbitControl();
  }

  function updateClock() {
    const now = new Date();
    setText("clock", now.toLocaleTimeString("en-GB", { hour12: false }));
    const elapsed = Math.floor((Date.now() - sessionStarted) / 1000);
    const formatted = [Math.floor(elapsed / 3600), Math.floor((elapsed % 3600) / 60), elapsed % 60]
      .map(value => String(value).padStart(2, "0"))
      .join(":");
    setText("sessionUptime", formatted);
    setText("monitorUptime", formatted);
  }

  function updateMetrics() {
    const values = {
      cpu: 15 + Math.floor(Math.random() * 45),
      ram: 25 + Math.floor(Math.random() * 50),
      net: 5 + Math.floor(Math.random() * 70)
    };
    Object.keys(values).forEach(name => {
      document.querySelectorAll(`.${name}-value`).forEach(element => {
        element.textContent = `SIM ${values[name]}%`;
      });
      document.querySelectorAll(`.${name}-fill`).forEach(element => {
        element.style.width = `${values[name]}%`;
      });
    });
  }

  function visiblePageFor(route) {
    return route === "terminal" ? "dashboard" : route;
  }

  function setPage(route, options = {}) {
    const validPages = ["dashboard", "terminal", "monitor", "network", "files", "arcade", "settings"];
    const nextRoute = validPages.includes(route) ? route : "dashboard";
    const visiblePage = visiblePageFor(nextRoute);
    currentPage = nextRoute;

    document.querySelectorAll("[data-page]").forEach(page => {
      const active = page.dataset.page === visiblePage;
      page.hidden = !active;
      page.classList.toggle("is-current", active);
    });
    document.querySelectorAll("[data-nav]").forEach(button => {
      button.classList.toggle("is-active", button.dataset.nav === nextRoute);
      button.setAttribute("aria-current", button.dataset.nav === nextRoute ? "page" : "false");
    });

    if (options.push !== false && location.hash !== `#${nextRoute}`) {
      history.pushState({ page: nextRoute }, "", `#${nextRoute}`);
    }
    if (visiblePage === "files") renderFiles();
    if (visiblePage === "arcade") CrimsonGames.updateBestScores();
  }

  function boot() {
    const boot = $("boot");
    const login = $("login");
    const system = $("system");
    const fill = $("bootFill");
    const percent = $("bootPercent");
    const message = $("bootMessage");
    const phases = [
      [0, "INITIALISING CRIMSON CORE..."],
      [25, "MOUNTING VIRTUAL FILESYSTEM..."],
      [50, "CALIBRATING LOCAL SIGNALS..."],
      [75, "LOADING INTERFACE MODULES..."],
      [100, "SYSTEM READY / SIMULATION MODE"]
    ];

    boot.classList.remove("hidden");
    login.classList.add("hidden");
    system.classList.add("hidden");
    let progress = 0;
    return new Promise(resolve => {
      const timer = setInterval(() => {
        progress = Math.min(100, progress + 4);
        fill.style.width = `${progress}%`;
        fill.parentElement.setAttribute("aria-valuenow", String(progress));
        percent.textContent = `${String(progress).padStart(2, "0")}%`;
        const phase = phases.findLast ? phases.findLast(item => progress >= item[0]) : phases.slice().reverse().find(item => progress >= item[0]);
        message.textContent = phase[1];
        if (progress === 100) {
          clearInterval(timer);
          boot.classList.add("hidden");
          login.classList.remove("hidden");
          $("operatorName").value = operator;
          $("operatorName").focus();
          resolve();
        }
      }, 28);
    });
  }

  async function startSession(name) {
    operator = name.trim().slice(0, 30) || "operator";
    sessionStarted = Date.now();
    persist();
    $("login").classList.add("hidden");
    $("system").classList.remove("hidden");
    currentDirectory = "/home/operator";
    updateOperatorLabels();
    renderFiles();
    const initialRoute = location.hash.slice(1) || "dashboard";
    setPage(initialRoute, { push: false });
    clearTerminal();
    await printLine("◈ CRIMSON OS // LOCAL OPERATIONS INTERFACE", "accent");
    await printLine("[ OK ] Virtual filesystem mounted", "success");
    await printLine("[ OK ] Simulated telemetry online", "success");
    await printLine(`Welcome, ${operator}. Type help to begin.`, "muted");
    commandInput.focus();
  }

  function resolvePath(path) {
    let input = path || ".";
    if (input === "~") input = "/home/operator";
    else if (input.startsWith("~/")) input = `/home/operator/${input.slice(2)}`;
    const segments = (input.startsWith("/") ? input : `${currentDirectory}/${input}`).split("/");
    const resolved = [];
    segments.forEach(segment => {
      if (!segment || segment === ".") return;
      if (segment === "..") resolved.pop();
      else resolved.push(segment);
    });
    return `/${resolved.join("/")}`;
  }

  function parentPath(path) {
    return path.slice(0, path.lastIndexOf("/")) || "/";
  }

  function listDirectory(path) {
    const prefix = path === "/" ? "/" : `${path}/`;
    return Object.keys(files)
      .filter(key => key !== path && key.startsWith(prefix))
      .map(key => key.slice(prefix.length))
      .filter(name => name && !name.includes("/"))
      .sort((left, right) => left.localeCompare(right));
  }

  function saveFile(path, content) {
    if (path === "/" || files[parentPath(path)]?.type !== "dir" || files[path]?.type === "dir") return false;
    files[path] = { type: "file", content };
    persist();
    return true;
  }

  function renderFiles(filter = $("fileSearch").value.trim().toLowerCase()) {
    setText("filePath", currentDirectory);
    const list = $("fileList");
    list.replaceChildren();
    const names = listDirectory(currentDirectory).filter(name => name.toLowerCase().includes(filter));
    if (!names.length) {
      const empty = document.createElement("p");
      empty.className = "file-empty";
      empty.textContent = "No matching virtual files.";
      list.appendChild(empty);
      return;
    }
    names.forEach(name => {
      const path = resolvePath(name);
      const item = files[path];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "file-item";
      button.dataset.path = path;
      const label = document.createElement("span");
      label.textContent = `${item.type === "dir" ? "▸" : "▤"}  ${name}${item.type === "dir" ? "/" : ""}`;
      const kind = document.createElement("small");
      kind.textContent = item.type === "dir" ? "DIRECTORY" : "TEXT";
      button.append(label, kind);
      button.addEventListener("click", () => {
        if (item.type === "dir") {
          currentDirectory = path;
          renderFiles();
        } else {
          document.querySelectorAll(".file-item").forEach(element => element.classList.remove("is-selected"));
          button.classList.add("is-selected");
          setText("fileName", name);
          setText("fileType", path);
          setText("fileContent", item.content || "");
        }
      });
      list.appendChild(button);
    });
  }

  function printHelp() {
    const commands = [
      "SYSTEM     help, status, diagnostics, monitor, uptime, date, whoami, history",
      "FILES      files, ls, pwd, cd, cat, mkdir, touch, write, rm, tree, find",
      "SIMULATION scan, ping, trace, matrix, binary, password, echo, banner",
      "CONTROL    clear, reboot, logout",
      "CODECS     hex, unhex, base64, unbase64",
      "",
      "Use ↑ / ↓ for history. Tab completes standard commands.",
      "Password analysis is educational; use only a made-up sample."
    ];
    printLine("STANDARD COMMAND DIRECTORY", "accent");
    commands.forEach(line => printLine(line, line ? "muted" : "muted", false));
    printInfoPanel();
  }

  function binaryWidth() {
    const characterWidth = 8.5;
    const available = Math.max(0, output.clientWidth - 34);
    return Math.max(12, Math.min(18, Math.floor(available / characterWidth)));
  }

  async function digitalRain(enhanced = false) {
    const width = binaryWidth();
    const rows = enhanced ? 7 : 5;
    const alphabet = "01";
    for (let row = 0; row < rows; row++) {
      let bits = "";
      for (let index = 0; index < width; index++) {
        bits += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
      await printLine(bits, "success");
      if (!reducedMotion && row < rows - 1) await wait(enhanced ? 32 : 46);
    }
  }

  function encodeBinary(text) {
    const bytes = Array.from(new TextEncoder().encode(text), byte => byte.toString(2).padStart(8, "0"));
    const groups = [];
    for (let index = 0; index < bytes.length; index += 2) {
      groups.push(bytes.slice(index, index + 2).join(" "));
    }
    return groups.join("\n") || "(empty)";
  }

  function decodeBytes(text, base) {
    const value = text.replace(/\s/g, "");
    const groupSize = base === 2 ? 8 : 2;
    const valid = base === 2 ? /^[01]+$/ : /^[0-9a-f]+$/i;
    if (!value || value.length % groupSize || !valid.test(value)) {
      throw new Error("Invalid encoded byte sequence.");
    }
    const bytes = value.match(new RegExp(`.{${groupSize}}`, "g")).map(part => parseInt(part, base));
    return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes));
  }

  function analysePassword(value) {
    let score = 0;
    if (value.length >= 12) score++;
    if (value.length >= 16) score++;
    if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
    if (/\d/.test(value)) score++;
    if (/[^a-zA-Z0-9]/.test(value)) score++;
    if (value.length < 8) return "VERY WEAK";
    if (score <= 2) return "WEAK";
    if (score === 3) return "MODERATE";
    if (score === 4) return "STRONG";
    return "VERY STRONG";
  }

  function updateNetworkLog(message) {
    setText("networkLog", message);
  }

  function selectNetworkNode(button) {
    const orbit = button.closest(".network-orbit");
    const details = NETWORK_NODE_DETAILS[button.dataset.networkNode];
    if (!orbit || !details) {
      console.error("Unable to select network node: orbit or node details are missing.");
      return;
    }

    document.querySelectorAll(".network-orbit").forEach(candidate => {
      const selected = candidate === orbit;
      candidate.classList.toggle("is-selected", selected);
      candidate.classList.add("is-paused");
      candidate.querySelector(".network-node").setAttribute("aria-pressed", String(selected));
    });

    orbit.closest(".network-visual").classList.add("is-paused");
    selectedNetworkOrbit = orbit;
    setText("networkNodeName", details.name);
    setText("networkNodeDescription", details.description);
    setText("networkNodeStatus", "ONLINE / SIMULATED");
    setText("networkNodeLatency", details.latency);
    setText("networkNodeRoute", details.route);
    $("networkNodeStatus").dataset.online = "true";
    updateNetworkOrbitControl();
  }

  function networkMotionIsReduced() {
    return reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function updateNetworkOrbitControl() {
    if (!selectedNetworkOrbit) return;

    const node = selectedNetworkOrbit.querySelector(".network-node");
    const details = NETWORK_NODE_DETAILS[node.dataset.networkNode];
    const reduced = networkMotionIsReduced();
    const paused = selectedNetworkOrbit.classList.contains("is-paused");
    setText("networkNodeOrbit", reduced ? "STATIC / REDUCED" : paused ? "PAUSED" : "IN MOTION");
    $("networkOrbitToggle").disabled = reduced;
    $("networkOrbitToggle").textContent = reduced
      ? "MOTION REDUCED"
      : paused ? "RESUME ORBIT" : "PAUSE ORBIT";
    $("networkOrbitToggle").setAttribute(
      "aria-label",
      reduced
        ? "Network animation disabled by reduced-motion preference"
        : `${paused ? "Resume" : "Pause"} ${details.name} orbit`
    );
  }

  function toggleSelectedNetworkOrbit() {
    if (!selectedNetworkOrbit || networkMotionIsReduced()) return;

    const paused = !selectedNetworkOrbit.classList.contains("is-paused");
    const visual = selectedNetworkOrbit.closest(".network-visual");
    visual.classList.toggle("is-paused", paused);
    visual.querySelectorAll(".network-orbit").forEach(orbit => {
      orbit.classList.toggle("is-paused", paused);
    });
    updateNetworkOrbitControl();
  }

  async function simulatedScan() {
    scanSequence++;
    const run = scanSequence;
    updateNetworkLog(`SIMULATION ${String(run).padStart(2, "0")} / generating local demonstration results...`);
    await printLine("[SIMULATED NETWORK SCAN]", "accent");
    await printLine("No packets are sent. These nodes are fictional.", "muted");
    for (const line of [
      "NODE 01   192.0.2.10   ONLINE",
      "NODE 02   192.0.2.20   ONLINE",
      "NODE 03   192.0.2.30   ONLINE",
      "NODE 04   192.0.2.40   ONLINE"
    ]) {
      await printLine(line, "success");
    }
    await printLine("SIMULATION COMPLETE / EXTERNAL NETWORK UNTOUCHED", "muted");
    updateNetworkLog(`Simulation ${String(run).padStart(2, "0")} complete. Four fictional nodes returned ONLINE.`);
  }

  function redactedCommand(text) {
    return /\bpassword(?:\s|$)/i.test(text) ? "[password command redacted]" : text;
  }

  function commandParts(text) {
    const parts = text.split(/\s*&&\s*/).slice(0, 8);
    const passwordIndex = parts.findIndex(part => /^\s*password(?:\s|$)/i.test(part));
    if (passwordIndex >= 0 && passwordIndex < parts.length - 1) {
      parts.splice(passwordIndex, parts.length - passwordIndex, parts.slice(passwordIndex).join(" && "));
    }
    return parts;
  }

  async function runCommand(raw) {
    const text = raw.trim();
    if (!text) return;
    commandHistory.push(redactedCommand(text));
    if (commandHistory.length > MAX_HISTORY) commandHistory.shift();
    historyIndex = commandHistory.length;

    for (const part of commandParts(text)) {
      const tokens = part.trim().split(/\s+/);
      const command = tokens.shift().toLowerCase();
      const argument = tokens.join(" ");
      const displayed = command === "password" ? "password [redacted]" : redactedCommand(part);
      await printLine(`${operator}@crimson:~$ ${displayed}`, "accent", false);
      try {
        await executeCommand(command, argument);
      } catch (error) {
        console.error(`Command failed: ${command}`, error);
        await printLine(`Command failed: ${error.message}`, "error");
      }
    }
  }

  async function executeCommand(command, argument) {
    const arg = argument.trim();
    switch (command) {
      case "help":
        printHelp();
        break;
      case "status":
        await printLine(`SYSTEM ONLINE / BUILD 1.0\nOPERATOR ${operator}\nFILESYSTEM READY\nNETWORK SIMULATED\nOMEGA ${omegaUnlocked ? "UNLOCKED" : "LOCKED"}`, "success");
        break;
      case "diagnostics":
        await printLine("[ OK ] CORE / [ OK ] VIRTUAL FILESYSTEM / [ OK ] TERMINAL / [ OK ] LOCAL ARCADE", "success");
        await printLine("All diagnostics are simulations. No hardware is inspected.", "muted");
        break;
      case "monitor":
        setPage("monitor");
        await printLine("SYSTEM MONITOR OPEN / all metrics are simulated.", "muted");
        break;
      case "uptime":
        await printLine(getUptime(), "success");
        break;
      case "date":
        await printLine(new Date().toLocaleString("en-GB"), "success");
        break;
      case "whoami":
        await printLine(operator, "success");
        break;
      case "history":
        await printLine(commandHistory.join("\n") || "No command history.", "muted", false);
        break;
      case "scan":
        await simulatedScan();
        break;
      case "ping":
        await printLine(`SIMULATED PING ${arg || "192.0.2.20"}\nReply: 12ms\nReply: 15ms\nNo network packets sent.`, "success");
        break;
      case "trace":
        await printLine(`SIMULATED TRACE\n192.0.2.1 → ${arg || "192.0.2.20"}\nFictional route only.`, "success");
        break;
      case "files":
        currentDirectory = "/home/operator";
        setPage("files");
        await printLine("VIRTUAL FILE EXPLORER OPEN.", "success");
        break;
      case "ls": {
        const path = resolvePath(arg || ".");
        if (files[path]?.type === "dir") {
          const names = listDirectory(path).map(name => {
            const child = path === "/" ? `/${name}` : `${path}/${name}`;
            return files[child].type === "dir" ? `${name}/` : name;
          });
          await printLine(names.join("   ") || "(empty directory)", "muted");
        } else if (files[path]?.type === "file") {
          await printLine(path.split("/").pop(), "muted");
        } else {
          await printLine("Path not found. Try: files", "error");
        }
        break;
      }
      case "pwd":
        await printLine(currentDirectory, "success");
        break;
      case "cd": {
        const path = resolvePath(arg || "~");
        if (files[path]?.type !== "dir") {
          await printLine("Directory not found.", "error");
          break;
        }
        currentDirectory = path;
        setText("commandPrompt", `${operator}@crimson:${path === "/home/operator" ? "~" : path}$`);
        await printLine(path, "success");
        break;
      }
      case "cat": {
        const path = resolvePath(arg);
        if (files[path]?.type !== "file") {
          await printLine("File not found. Use files or ls.", "error");
          break;
        }
        await printLine(files[path].content || "", "muted", false);
        break;
      }
      case "mkdir": {
        const path = resolvePath(arg);
        if (!arg || files[path] || files[parentPath(path)]?.type !== "dir") {
          await printLine("Cannot create directory. Check the parent path.", "error");
          break;
        }
        files[path] = { type: "dir" };
        persist();
        await printLine("Virtual directory created.", "success");
        break;
      }
      case "touch": {
        const path = resolvePath(arg);
        if (!arg || !saveFile(path, "")) {
          await printLine("Usage: touch FILE (virtual filesystem only)", "error");
          break;
        }
        await printLine("Virtual file created.", "success");
        break;
      }
      case "write": {
        const split = arg.indexOf(" ");
        const saved = split > 0 && saveFile(resolvePath(arg.slice(0, split)), arg.slice(split + 1));
        await printLine(saved ? "Virtual file saved." : "Usage: write FILE TEXT", saved ? "success" : "error");
        break;
      }
      case "rm": {
        const path = resolvePath(arg);
        if (files[path]?.type !== "file") {
          await printLine("Virtual file not found.", "error");
          break;
        }
        delete files[path];
        persist();
        await printLine("Virtual file removed.", "success");
        break;
      }
      case "tree": {
        const path = resolvePath(arg || ".");
        if (files[path]?.type !== "dir") {
          await printLine("Directory not found.", "error");
          break;
        }
        const prefix = path === "/" ? "/" : `${path}/`;
        const entries = Object.keys(files).filter(name => name === path || name.startsWith(prefix));
        await printLine(entries.sort().join("\n"), "muted", false);
        break;
      }
      case "find": {
        const results = Object.keys(files).filter(path => path.toLowerCase().includes(arg.toLowerCase()));
        await printLine(results.join("\n") || "No virtual files found.", "muted", false);
        break;
      }
      case "matrix":
        await digitalRain(false);
        break;
      case "binary":
        if (arg.toLowerCase() === "help") await printLine("Usage: binary TEXT / decode BITS", "muted");
        else await printLine(encodeBinary(arg), "success", false);
        break;
      case "decode":
        await printLine(decodeBytes(arg, 2), "success", false);
        break;
      case "hex":
        await printLine(Array.from(new TextEncoder().encode(arg), byte => byte.toString(16).padStart(2, "0")).join("\n"), "success", false);
        break;
      case "unhex":
        await printLine(decodeBytes(arg, 16), "success", false);
        break;
      case "base64":
        await printLine(btoa(String.fromCharCode(...new TextEncoder().encode(arg))), "success", false);
        break;
      case "unbase64":
        await printLine(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(arg), char => char.charCodeAt(0))), "success", false);
        break;
      case "password":
        if (!arg) {
          await printLine("Usage: password MADE-UP-SAMPLE / never enter a real password.", "muted");
          break;
        }
        await printLine(`Estimated strength: ${analysePassword(arg)}`, "success");
        await printLine("Educational estimate only. The sample is analysed locally and is not saved.", "muted");
        break;
      case "echo":
        await printLine(arg, "muted", false);
        break;
      case "banner":
        await printLine("◈  C R I M S O N   O S  ◈", "accent");
        break;
      case "logs":
        await printLine(VIRTUAL_LOGS.join("\n"), "muted", false);
        break;
      case "omega":
        if (arg) await runOmegaCommand(arg);
        else {
          setPage("arcade");
          await printLine("OMEGA ARCADE OPEN / local games ready.", "success");
        }
        break;
      case "unlock":
        if (arg.toLowerCase() === "omega-777") await unlockOmega();
        else await printLine("Authorization rejected. The supplied token is not valid.", "error");
        break;
      case "lock":
        if (arg.toLowerCase() !== "omega") {
          await printLine("Usage: lock omega", "error");
          break;
        }
        lockOmega();
        await printLine("OMEGA ACCESS RESET / classified commands locked.", "success");
        break;
      case "clear":
        clearTerminal();
        break;
      case "reboot":
        CrimsonGames.stop();
        await boot();
        break;
      case "logout":
        CrimsonGames.stop();
        $("system").classList.add("hidden");
        $("login").classList.remove("hidden");
        $("operatorName").focus();
        break;
      default:
        await printLine(`Unknown command: ${command}. Type help.`, "error");
    }
  }

  function getUptime() {
    const seconds = Math.floor((Date.now() - sessionStarted) / 1000);
    return [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60]
      .map(value => String(value).padStart(2, "0"))
      .join(":");
  }

  function renderSecretCommandList(container) {
    container.replaceChildren();
    SECRET_COMMANDS.forEach(([command, description]) => {
      const line = document.createElement("div");
      line.textContent = `${command} — ${description}`;
      container.appendChild(line);
    });
  }

  async function unlockOmega() {
    if (omegaUnlocked) {
      await printLine("OMEGA-777 ACCESS IS ALREADY ACTIVE.", "success");
      await printLine(SECRET_COMMANDS.map(([command]) => command).join("  /  "), "muted", false);
      return;
    }

    const overlay = $("accessOverlay");
    const progress = $("accessProgress");
    const status = $("accessStatus");
    const secretCommands = $("secretCommands");
    const closeButton = $("accessClose");
    const stages = [
      "VERIFYING LOCAL CREDENTIAL...",
      "AUTHORIZING SIMULATED SUBSYSTEM...",
      "MOUNTING CLASSIFIED COMMAND DIRECTORY...",
      "OMEGA-777 ACCESS GRANTED"
    ];
    overlay.classList.remove("hidden");
    overlay.setAttribute("aria-hidden", "false");
    closeButton.classList.add("hidden");
    secretCommands.classList.add("hidden");
    $("accessTitle").textContent = "SIGNAL DETECTED";
    progress.style.width = "0%";

    for (let index = 0; index < stages.length; index++) {
      status.textContent = stages[index];
      progress.style.width = `${Math.round(((index + 1) / stages.length) * 100)}%`;
      await wait(reducedMotion ? 80 : 300);
    }

    omegaUnlocked = true;
    persist();
    updateOperatorLabels();
    renderSecretCommandList(secretCommands);
    secretCommands.classList.remove("hidden");
    closeButton.classList.remove("hidden");
    $("accessTitle").textContent = "ACCESS GRANTED";
    await printLine("OMEGA-777 ACCESS GRANTED / fictional local authorization.", "success");
    await printLine("Secret command directory mounted. Use omega help.", "accent");
  }

  function closeAccessOverlay() {
    $("accessOverlay").classList.add("hidden");
    $("accessOverlay").setAttribute("aria-hidden", "true");
    commandInput.focus();
  }

  function lockOmega() {
    omegaUnlocked = false;
    omegaTheme = false;
    document.body.classList.remove("omega-theme");
    persist();
    updateOperatorLabels();
    closeAccessOverlay();
  }

  async function runOmegaCommand(argument) {
    const [subcommand] = argument.trim().toLowerCase().split(/\s+/);
    if (!omegaUnlocked) {
      await printLine("CLASSIFIED SUBSYSTEM LOCKED. Use unlock omega-777 to request local access.", "error");
      return;
    }
    switch (subcommand) {
      case "help":
        await printLine("OMEGA / CLASSIFIED COMMAND DIRECTORY", "accent");
        await printLine(SECRET_COMMANDS.map(([command, description]) => `${command} — ${description}`).join("\n"), "muted", false);
        break;
      case "status":
        await printLine("[OMEGA] CORE LINK: STABLE\n[OMEGA] VIRTUAL FILESYSTEM: READY\n[OMEGA] ARCADE: ONLINE\n[OMEGA] NETWORK: SIMULATED", "success", false);
        break;
      case "network":
        setPage("network");
        updateNetworkLog("CLASSIFIED VIEW / four fictional nodes / no external traffic.");
        await printLine("CLASSIFIED NETWORK VISUALISATION OPEN / simulation only.", "success");
        break;
      case "files":
        await printLine("/classified/\n  omega.log\n  signal-map.txt\n  access-record.txt", "muted", false);
        break;
      case "logs":
        await printLine("[OMEGA] Local command channel authorized.\n[OMEGA] Arcade modules responding.\n[OMEGA] No external connection detected.", "muted", false);
        break;
      case "core":
        setPage("dashboard");
        document.querySelector(".core-art").classList.add("core-surge");
        await printLine("OMEGA CORE VISUALISATION ACTIVE.", "success");
        break;
      case "matrix":
        await digitalRain(true);
        break;
      case "theme":
        omegaTheme = !omegaTheme;
        document.body.classList.toggle("omega-theme", omegaTheme);
        persist();
        await printLine(`OMEGA THEME ${omegaTheme ? "ENGAGED" : "DISENGAGED"}.`, "success");
        break;
      case "arcade":
        setPage("arcade");
        await printLine("OMEGA ARCADE OPEN.", "success");
        break;
      case "snake":
      case "pong":
      case "2048":
        setPage("arcade");
        launchGame(subcommand);
        break;
      case "exit":
        setPage("terminal");
        commandInput.focus();
        await printLine("Returned to the standard terminal.", "muted");
        break;
      default:
        await printLine(`Unknown Omega command: ${subcommand}. Try omega help.`, "error");
    }
  }

  function launchGame(name) {
    setPage("arcade");
    if (!CrimsonGames.start(name, scores, persist)) {
      printLine(`Unable to launch game: ${name}`, "error");
    }
  }

  function updateHistoryInput(direction) {
    if (!commandHistory.length) return;
    if (direction < 0) historyIndex = Math.max(0, historyIndex - 1);
    else historyIndex = Math.min(commandHistory.length, historyIndex + 1);
    commandInput.value = commandHistory[historyIndex] || "";
  }

  function setTerminalMinimized(minimized) {
    terminalWindow.classList.toggle("is-minimized", minimized);
    minimiser.setAttribute("aria-expanded", String(!minimized));
    minimiser.setAttribute("aria-label", minimized ? "Restore terminal" : "Minimise terminal");
    minimiser.title = minimized ? "Restore terminal" : "Minimise terminal";
    $("terminalOutput").setAttribute("aria-hidden", String(minimized));
  }

  function runQuickCommand(command) {
    runCommand(command);
    commandInput.focus();
  }

  $("loginForm").addEventListener("submit", event => {
    event.preventDefault();
    startSession($("operatorName").value);
  });

  $("commandForm").addEventListener("submit", event => {
    event.preventDefault();
    const command = commandInput.value;
    commandInput.value = "";
    runCommand(command);
    commandInput.focus();
  });

  minimiser.addEventListener("click", () => {
    setTerminalMinimized(!terminalWindow.classList.contains("is-minimized"));
  });

  document.querySelectorAll("[data-nav]").forEach(button => {
    button.addEventListener("click", () => {
      setPage(button.dataset.nav);
      if (button.dataset.nav === "terminal") commandInput.focus();
    });
  });

  document.querySelectorAll("[data-page-link]").forEach(button => {
    button.addEventListener("click", () => {
      setPage(button.dataset.pageLink);
      if (button.dataset.pageLink === "terminal") commandInput.focus();
    });
  });

  document.querySelectorAll("[data-command]").forEach(button => {
    button.addEventListener("click", () => runQuickCommand(button.dataset.command));
  });

  document.querySelectorAll("[data-game]").forEach(button => {
    button.addEventListener("click", () => launchGame(button.dataset.game));
  });

  document.querySelectorAll("[data-dir]").forEach(button => {
    button.addEventListener("click", () => CrimsonGames.direction(button.dataset.dir));
  });

  $("gamePause").addEventListener("click", () => CrimsonGames.togglePause());
  $("gameRestart").addEventListener("click", () => CrimsonGames.restart());
  $("gameBack").addEventListener("click", () => CrimsonGames.showLobby());

  $("networkScan").addEventListener("click", () => simulatedScan());
  document.querySelectorAll("[data-network-node]").forEach(button => {
    button.addEventListener("click", () => selectNetworkNode(button));
  });
  $("networkOrbitToggle").addEventListener("click", toggleSelectedNetworkOrbit);
  $("fileUp").addEventListener("click", () => {
    currentDirectory = parentPath(currentDirectory);
    renderFiles();
  });
  $("fileSearch").addEventListener("input", event => renderFiles(event.target.value.trim().toLowerCase()));

  $("reducedMotion").addEventListener("change", event => {
    reducedMotion = event.target.checked;
    persist();
    updateOperatorLabels();
  });

  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (motionPreference.addEventListener) {
    motionPreference.addEventListener("change", updateNetworkOrbitControl);
  } else {
    motionPreference.addListener(updateNetworkOrbitControl);
  }

  $("resetOmega").addEventListener("click", () => {
    lockOmega();
    setText("settingsNotice", "Omega access has been reset.");
  });

  $("clearScores").addEventListener("click", () => {
    scores.snake = 0;
    scores.pong = 0;
    scores["2048"] = 0;
    persist();
    CrimsonGames.updateBestScores();
    setText("settingsNotice", "Local high scores have been reset.");
  });

  $("accessClose").addEventListener("click", closeAccessOverlay);

  $("accessOverlay").addEventListener("click", event => {
    if (event.target === $("accessOverlay") && !$("accessClose").classList.contains("hidden")) {
      closeAccessOverlay();
    }
  });

  $("commandInput").addEventListener("keydown", event => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      updateHistoryInput(-1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      updateHistoryInput(1);
    } else if (event.key === "Tab") {
      event.preventDefault();
      const partial = commandInput.value.toLowerCase();
      const choices = NORMAL_COMMANDS.concat(omegaUnlocked ? SECRET_COMMANDS.map(([command]) => command.split(" ")[1]) : []);
      const matches = [...new Set(choices)].filter(command => command.startsWith(partial));
      if (matches.length === 1) commandInput.value = `${matches[0]} `;
    }
  });

  document.addEventListener("keydown", event => {
    if (document.activeElement === commandInput || currentPage !== "arcade") return;
    const directions = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
      w: "up",
      s: "down",
      a: "left",
      d: "right"
    };
    const direction = directions[event.key] || directions[event.key.toLowerCase()];
    if (direction && CrimsonGames.currentGame) {
      event.preventDefault();
      CrimsonGames.direction(direction);
    }
  });

  window.addEventListener("popstate", () => {
    setPage(location.hash.slice(1) || "dashboard", { push: false });
  });

  window.addEventListener("hashchange", () => {
    const route = location.hash.slice(1) || "dashboard";
    if (route !== currentPage) setPage(route, { push: false });
  });

  window.addEventListener("beforeunload", () => CrimsonGames.stop());

  function updateMetricsLoop() {
    updateMetrics();
    setInterval(updateMetrics, 2500);
  }

  updateOperatorLabels();
  updateClock();
  updateMetricsLoop();
  setInterval(updateClock, 1000);
  CrimsonGames.updateBestScores();
  boot();
})();
