"use strict";

const output = document.getElementById("output");
const input = document.getElementById("command");
const form = document.getElementById("terminalForm");

let queue = Promise.resolve();
let history = [];
let historyIndex = 0;
let generation = 0;

const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

function addLine(text = "", cls = "") {
    const line = document.createElement("div");
    line.className = "line " + cls;
    line.textContent = text;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
    return line;
}

async function typeLine(text, cls = "", token = generation) {
    if (token !== generation) return;

    const line = addLine("", cls);

    for (let i = 0; i < text.length; i++) {
        if (token !== generation) {
            line.remove();
            return;
        }

        line.textContent += text[i];
        output.scrollTop = output.scrollHeight;

        if (i % 3 === 0) {
            await sleep(5);
        }
    }
}

function enqueue(action) {
    const token = generation;

    queue = queue
        .then(() => {
            if (token !== generation) return;
            return action(token);
        })
        .catch(error => {
            console.error(error);

            if (token === generation) {
                addLine("An internal error occurred.", "accent");
            }
        });
}

function clearTerminal() {
    generation++;
    output.replaceChildren();
    queue = Promise.resolve();
}

const commands = {
    help: async token => {
        await typeLine("AVAILABLE COMMANDS", "accent", token);

        const lines = [
            "help          Show command list",
            "status        Display simulated system status",
            "scan          Run simulated local network scan",
            "password      Open password strength tool",
            "password TEXT Analyse a sample password",
            "files         List virtual files",
            "cat NAME      Read a virtual file",
            "matrix        Display digital rain",
            "whoami        Display user identity",
            "date          Display current date and time",
            "echo TEXT     Print text",
            "about         About Crimson OS",
            "clear         Clear terminal",
            "reboot        Restart terminal simulation"
        ];

        for (const line of lines) {
            await typeLine(line, "muted", token);
        }
    },

    status: async token => {
        const lines = [
            "[SYSTEM DIAGNOSTICS]",
            "Core engine: ONLINE",
            "Terminal interface: ACTIVE",
            "Virtual file system: READY",
            "Security mode: DEMONSTRATION",
            "Hardware telemetry: NOT CONNECTED",
            "All core interface checks completed."
        ];

        for (const line of lines) {
            await typeLine(line, "success", token);
        }
    },

    scan: async token => {
        await typeLine(
            "[SIMULATED NETWORK SCAN]",
            "accent",
            token
        );

        await typeLine(
            "This is a fictional scan. No packets are sent.",
            "muted",
            token
        );

        const lines = [
            "Checking virtual gateway...",
            "192.0.2.1     DEMO-GATEWAY     ONLINE",
            "192.0.2.10    DEMO-WORKSTATION ONLINE",
            "192.0.2.20    DEMO-SERVER      ONLINE",
            "Scan simulation complete."
        ];

        for (const line of lines) {
            if (token !== generation) return;

            await sleep(250);
            await typeLine(line, "success", token);
        }
    },

    files: async token => {
        const lines = [
            "/virtual/",
            "  readme.txt",
            "  mission.log",
            "  system.cfg",
            "Use: cat readme.txt"
        ];

        for (const line of lines) {
            await typeLine(line, "muted", token);
        }
    },

    matrix: async token => {
        await typeLine(
            "INITIALISING DIGITAL RAIN...",
            "accent",
            token
        );

        const chars = "01ABCDEF";

        for (let row = 0; row < 12; row++) {
            if (token !== generation) return;

            let line = "";

            for (let i = 0; i < 48; i++) {
                line += chars[
                    Math.floor(Math.random() * chars.length)
                ];
            }

            await typeLine(line, "success", token);
            await sleep(55);
        }

        await typeLine(
            "VISUAL SIMULATION COMPLETE",
            "accent",
            token
        );
    },

    password: async token => {
        await typeLine(
            "PASSWORD STRENGTH ANALYSER",
            "accent",
            token
        );

        await typeLine(
            "Usage: password YourSample123!",
            "muted",
            token
        );

        await typeLine(
            "Use a made-up password, never a real one.",
            "muted",
            token
        );
    },

    whoami: async token => {
        await typeLine(
            "USER: crimson",
            "success",
            token
        );

        await typeLine(
            "ROLE: Local terminal operator",
            "muted",
            token
        );
    },

    about: async token => {
        const lines = [
            "CRIMSON OS // CYBER TERMINAL",
            "A cinematic, browser-based terminal simulator.",
            "Built with HTML, CSS and JavaScript.",
            "No real hacking or system-level access."
        ];

        for (const line of lines) {
            await typeLine(line, "muted", token);
        }
    }
};

const virtualFiles = {
    "readme.txt":
        "Welcome to Crimson OS. Type help to explore.",

    "mission.log":
        "Mission: Build, learn, test and improve.",

    "system.cfg":
        "theme=crimson\nmode=simulation\nnetwork=disabled"
};

function analysePassword(value) {
    let score = 0;

    if (value.length >= 12) score++;
    if (value.length >= 16) score++;

    if (/[a-z]/.test(value) && /[A-Z]/.test(value)) {
        score++;
    }

    if (/\d/.test(value)) score++;
    if (/[^a-zA-Z0-9]/.test(value)) score++;

    if (value.length < 8) return "VERY WEAK";
    if (score <= 2) return "WEAK";
    if (score === 3) return "MODERATE";
    if (score === 4) return "STRONG";

    return "VERY STRONG";
}

async function execute(raw, token) {
    const trimmed = raw.trim();

    if (!trimmed) return;

    const space = trimmed.indexOf(" ");

    const cmd = (
        space < 0
            ? trimmed
            : trimmed.slice(0, space)
    ).toLowerCase();

    const arg = space < 0
        ? ""
        : trimmed.slice(space + 1);

    if (cmd === "clear") {
        clearTerminal();
        return;
    }

    if (cmd === "reboot") {
        clearTerminal();
        boot();
        return;
    }

    await typeLine(
        "root@crimson:~$ " + trimmed,
        "accent",
        token
    );

    if (cmd === "echo") {
        await typeLine(arg, "", token);

    } else if (cmd === "date") {
        await typeLine(
            new Date().toLocaleString("en-GB"),
            "success",
            token
        );

    } else if (cmd === "cat") {
        const key = arg.trim().toLowerCase();

        if (
            Object.prototype.hasOwnProperty.call(
                virtualFiles,
                key
            )
        ) {
            await typeLine(
                virtualFiles[key],
                "muted",
                token
            );
        } else {
            await typeLine(
                "File not found. Try: files",
                "accent",
                token
            );
        }

    } else if (cmd === "password" && arg) {
        const result = analysePassword(arg);

        await typeLine(
            "Estimated strength: " + result,
            "success",
            token
        );

        await typeLine(
            "Educational estimate only. Not a security audit.",
            "muted",
            token
        );

    } else if (
        Object.prototype.hasOwnProperty.call(
            commands,
            cmd
        )
    ) {
        await commands[cmd](token);

    } else {
        await typeLine(
            "Unknown command: " + cmd,
            "accent",
            token
        );

        await typeLine(
            "Type 'help' for available commands.",
            "muted",
            token
        );
    }
}

function runCommand(raw) {
    const text = raw.trim();

    if (!text) return;

    const command = text.toLowerCase();

    if (command === "clear") {
        clearTerminal();
        input.value = "";
        return;
    }

    if (command === "reboot") {
        clearTerminal();
        input.value = "";
        boot();
        return;
    }

    history.push(text);
    historyIndex = history.length;
    input.value = "";

    enqueue(token => execute(text, token));
}

form.addEventListener("submit", event => {
    event.preventDefault();
    runCommand(input.value);
});

input.addEventListener("keydown", event => {
    if (event.key === "ArrowUp") {
        event.preventDefault();

        historyIndex = Math.max(
            0,
            historyIndex - 1
        );

        input.value = history[historyIndex] || "";

    } else if (event.key === "ArrowDown") {
        event.preventDefault();

        historyIndex = Math.min(
            history.length,
            historyIndex + 1
        );

        input.value = history[historyIndex] || "";
    }
});

document.querySelectorAll("[data-cmd]").forEach(button => {
    button.addEventListener("click", () => {
        runCommand(button.dataset.cmd);
        input.focus();
    });
});

function boot() {
    enqueue(async token => {
        const lines = [
            "╔══════════════════════════════════════╗",
            "║          C R I M S O N   O S         ║",
            "║         TERMINAL INTERFACE           ║",
            "╚══════════════════════════════════════╝",
            "",
            "[BOOT] Loading Crimson kernel simulation...",
            "[BOOT] Initialising terminal modules...",
            "[BOOT] Mounting virtual file system...",
            "[BOOT] Starting interface services...",
            "[OK] All simulated services operational.",
            "",
            "WELCOME TO CRIMSON OS",
            "Type 'help' to begin.",
            ""
        ];

        for (const line of lines) {
            await typeLine(
                line,
                line.includes("[OK]")
                    ? "success"
                    : "accent",
                token
            );
        }
    });
}

function updateClock() {
    document.getElementById("clock").textContent =
        new Date().toLocaleTimeString("en-GB");
}

function updateDemoMetrics() {
    const metrics = [
        ["cpu", 15 + Math.floor(Math.random() * 45)],
        ["ram", 30 + Math.floor(Math.random() * 30)],
        ["net", 5 + Math.floor(Math.random() * 65)]
    ];

    for (const [name, value] of metrics) {
        document.getElementById(
            name + "Text"
        ).textContent = value + "%";

        document.getElementById(
            name + "Bar"
        ).style.width = value + "%";
    }
}

updateClock();
updateDemoMetrics();

setInterval(updateClock, 1000);
setInterval(updateDemoMetrics, 2500);

boot();