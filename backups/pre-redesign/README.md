# CRIMSON OS

CRIMSON OS is a browser-based terminal simulator with an interactive virtual
filesystem, simulated system/network tools, and the Omega Protocol arcade.
It uses plain HTML, CSS, and JavaScript; no build step or external packages are
required.

## Launch

Open `index.html` in a modern browser. If you prefer to serve it locally, run
`python -m http.server 8000` from this folder and visit
`http://localhost:8000`.

Enter an operator name to start. Type `help` in the terminal for commands.
The Omega interface is unlocked with the demonstration code `OMEGA-777`;
then use `omega` or the OMEGA button to open it. Use `arcade` to choose Snake,
Pong, or 2048. High scores are saved in this browser's local storage.

All network and system activity is simulated. The password analyzer accepts
made-up samples only; do not enter a real password.

## Project layout

```text
index.html
css/
  style.css
js/
  main.js
backups/
  pre-recovery/   Original workspace files and the untouched 0.9 source
```

The original single-file 0.9 build is preserved in
`backups/pre-recovery/crimson-terminal-0.9.html`. The old flat workspace files
are also preserved there.
