---
"adamantite": minor
---

Update tsrs to 7.1.0 and tighten promise and Effect checks

Adamantite now requires Oxlint 1.97.0 or later and tsrs 7.1.0-rc.5 or later when you install those optional peers. The effect preset needs matching builds of both tools. The managed `@effect/tsgo` 0.79.0 ships builds for Oxlint 1.97.0 and 1.98.0 and for tsrs 7.1.0-rc.5 and 7.1.0. The type-aware rules also run on Windows ARM64. Outside Windows, Oxlint finds `tsrs-lint` in `node_modules/.bin` itself.

1. If npm manages the project, install the matching peers together with `npm install -D --save-exact adamantite@latest oxlint@1.98.0 tsrs@7.1.0`. npm can reject the upgrade while the project pins older peers.
2. Run `adamantite update` to install the remaining tools.
3. Run `adamantite check` and review the new reports.

The type check reports compiler errors only in files Oxlint lints. A file in `ignorePatterns` no longer fails the check. A file excluded by `tsconfig.json` still gets type errors if Oxlint lints it. Invalid compiler options still fail the check.

The core preset sets `checksConditionals: { flagUnions: "strict" }` on `typescript/no-misused-promises`. Await a value such as `Promise<number> | number` before testing it. The promise itself is always truthy. You can still test for the presence of a `Promise<void> | undefined`. The rule reports `Promise<undefined> | undefined` because the awaited type matches the other member.

The effect preset recognizes data-first `Effect.catchTag` calls again with Effect 4.2. It also reports these patterns.

- `effecttsgo/sql-tagged-row-type-to-sql-schema` reports a type argument on a SQL tagged template. Use `SqlSchema` with a `Result` schema to validate rows at runtime.
- `effecttsgo/empty-schema-struct-in-tool` reports `Schema.Struct({})` as the parameters of `Tool.make` or `Tool.dynamic`. Use `Tool.EmptyParams` for a tool that takes no arguments.
- `effecttsgo/flat-map-map-to-zip-with` reports an `Effect.flatMap` that maps over an independent effect that already exists. Combine the results with `Effect.zipWith`. The rule leaves effects built inside the callback alone.
- `effecttsgo/missing-concurrency-option` asks for a `concurrency` option on `Effect.all` and `Effect.forEach`. Use `{ concurrency: 1 }` to keep sequential execution.
- `effecttsgo/on-exit-failure-to-on-error` reports an `Effect.onExit` callback that handles only failures. Use `Effect.onError`.
- `effecttsgo/option-match-boolean-to-predicate` reports an `Option.match` that tests for a value or checks a predicate. Use `Option.isSome`, `Option.isNone`, or `Option.exists`.
- `effecttsgo/option-match-to-combinator` reports an `Option.match` that only unwraps a value or converts it to an array. Use `Option.getOrNull`, `Option.getOrUndefined`, `Option.getOrElse`, or `Option.toArray`.
- `effecttsgo/flat-map-provide-service-to-provide-service-effect` reports an `Effect.flatMap` that only provides its result as a service. Use `Effect.provideServiceEffect`.
- `effecttsgo/for-loop-push-to-for-each` reports a loop that collects `yield*` results into a new array. Use `Effect.forEach`.
- `effecttsgo/promise-all-in-effect` reports `Promise.all` or `Promise.allSettled` over an array in Effect code. Use `Effect.all` or `Effect.forEach` and choose the concurrency and error handling you need.
- `effecttsgo/promise-race-in-effect` reports `Promise.race` and `Promise.any` in Effect code because the losing promises keep running.
