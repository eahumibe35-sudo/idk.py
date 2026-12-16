# CRIMSON OS

CRIMSON OS is a browser-based local operations simulator with a command
terminal, virtual filesystem, simulated telemetry, fictional network centre,
and the Omega Arcade. It uses vanilla HTML, CSS, and JavaScript with no build
step or runtime dependencies.

## Launch

Open `index.html` in a modern browser. If your browser restricts storage on
local files and Python is installed, open PowerShell in this folder and run
`python -m http.server 8000`, then visit `http://localhost:8000`.

Enter an operator name to start. Navigate with the top bar or use the fixed
terminal window at the bottom of the screen. Its minus control collapses the
output while keeping the title bar and command input available.

## Terminal and Omega

Type `help` for standard commands and the Global Network, Classified Status,
and Remember panels. Common commands include `status`, `scan`, `files`,
`cat readme.txt`, `matrix`, `password SAMPLE`, `whoami`, `date`, `echo`,
`clear`, and `reboot`.

`omega` opens the arcade immediately; no access code is needed to play Snake,
Pong, or 2048. To enable the separate fictional classified command directory,
enter `unlock omega-777`. Then use `omega help` to list its commands. `lock
omega` or **Settings → Lock Omega** resets that access. Access and high scores
are stored locally in the browser.

Use only a made-up password sample. No real network traffic or system access
occurs; all monitoring, scanning, and classified interfaces are simulations.

## Project layout

```text
index.html
css/
  style.css
js/
  main.js
  games.js
backups/
  pre-recovery/   Original workspace files and untouched 0.9 source
  pre-redesign/   Recovered app snapshot before the interface refinements
```

The original complete single-file build is preserved at
`backups/pre-recovery/crimson-terminal-0.9.html`.
