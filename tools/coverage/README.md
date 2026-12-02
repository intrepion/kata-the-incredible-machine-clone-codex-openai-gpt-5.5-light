# Clockwork Mischief authored coverage

With Node.js 24 and npm, run from the repo root:

    npm --prefix tools/coverage ci --ignore-scripts --no-audit --no-fund
    npm --prefix tools/coverage run coverage

To save a copy of the report, supply your chosen absolute report path after `--`. Istanbul measures all six authored TypeScript modules and counts unloaded files as uncovered. The separate Node cases exercise app behavior with DOM/canvas/audio and Matter API fixtures; they do not validate physics trajectories, actual browser rendering, or sound. Ordinary project tests and builds are separate from this report. The .case.mjs filenames keep these Node cases out of Vitest's test discovery.
