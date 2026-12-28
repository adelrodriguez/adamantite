---
"adamantite": patch
---

Load the Oxlint config when `bun run --bun` starts the CLI

`bun run --bun adamantite rule test` could not load `oxlint.config.ts`, so it skipped the tests of custom rules and exited with code 0. `harden` did not list the rules folders. Both commands now load the config, also in an environment without Node.js.

Rule tests still need Node.js. The CLI now runs them with the Node.js on `PATH`. Without one, `rule test` fails.
