---
"adamantite": patch
---

Keep `JSON.parse()` results typed as `unknown` with the ES2026 library

The `adamantite/typescript` preset now covers the overload that passes a third argument to the reviver. The reviver can read `context.source` when the compiler includes that library. Validate the result before using it, even when you supply a reviver.
