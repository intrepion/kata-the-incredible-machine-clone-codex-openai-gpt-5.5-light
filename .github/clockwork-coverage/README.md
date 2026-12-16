# Clockwork Mischief browser coverage

Run with Node.js 24 from the checkout root:

```sh
npm ci
npm --prefix tools/coverage ci --ignore-scripts --no-audit --no-fund
npx playwright install chromium
node .github/clockwork-coverage/browser-report.mjs
```

Use `CLOCKWORK_CHROMIUM` to supply an existing compatible Chromium executable. Supply an output path to save the combined Istanbul data. This combines the existing six fixture cases with real Chromium physics and persistence through the unchanged localhost development entry. The counters use the same authored-source map; a map mismatch fails rather than joining incomparable reports. An optional `--shipped` run checks the published entry without browser instrumentation.

No coverage threshold, workflow, or deployment inputs change.

Set `COVERAGE_LOCAL_SANDBOX=1` to enable Chromium sandboxing on hosts that
support it. The expanded fixture suite covers toolbox availability and
overlap, editor restart, settled failure, recovered saves, and audio timing.
