---
"adamantite": minor
---

Require Bun 1.2.14 or later when Bun runs the CLI

Adamantite declared support for Bun 1.0, but the CLI does not work there. Bun 1.1.34 and earlier cannot start it. Later releases before 1.2.14 start it, but `doctor`, `harden`, and `rule test` crash with `TypeError: TextDecoder(options) is invalid`.

Run `bun upgrade` if `bun --version` prints a version before 1.2.14. Node.js support does not change.
