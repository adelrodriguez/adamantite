# Idiom sources

Each idiom is a short adaptation of ordinary code from a permissively licensed project, or code
written for Adamantite. A source link points to the lines at a pinned commit. A fixable idiom and
its fixed file share one row. [NOTICES.md](NOTICES.md) holds the copyright and license notice of
each source project.

Most adaptations add the forms that Adamantite accepts, such as blank lines between statements, a
brand on each `Schema.Class` and `Schema.TaggedError`, and sorted keys.

## core

| File | Source | License | Changes |
| --- | --- | --- | --- |
| `clean/abort-error.ts` | [p-retry](https://github.com/sindresorhus/p-retry/blob/ac3c4cdb7f015e1f71825e4274e2323a49b615eb/index.js#L59-L83) | MIT | A TypeScript class with an `override` name, and an optional call of `throwIfAborted`. |
| `clean/build-object.ts` | [Jest](https://github.com/jestjs/jest/blob/aa88f7cf0bfc7a3a2efbfcab97914886b22d4454/packages/jest-each/src/table/template.ts#L40-L44), [defu](https://github.com/unjs/defu/blob/82632b66f5914e9946edce300e10633a3d5c0cb7/src/defu.ts#L45-L49) | MIT | Two small functions in place of the upstream modules. |
| `clean/cli-options.ts` | [Node.js docs](https://github.com/nodejs/node/blob/530b8e3a983666c958d8f3b8b42c7cea3afd2765/doc/api/util.md#L2381-L2399) | MIT | A `port` option with a `process.env` fallback and a range check. |
| `clean/compress.ts` | [Node.js docs](https://github.com/nodejs/node/blob/530b8e3a983666c958d8f3b8b42c7cea3afd2765/doc/api/stream.md#L122-L132) | MIT | The awaited `pipeline` in a function. |
| `clean/copy-options.ts` | [defu](https://github.com/unjs/defu/blob/82632b66f5914e9946edce300e10633a3d5c0cb7/src/defu.ts#L4-L10), [ufo](https://github.com/unjs/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/url.ts#L117-L126) | MIT | One function with a spread copy, an `Object.assign` merge, and `structuredClone`. |
| `clean/guards.ts` | [Jest](https://github.com/jestjs/jest/blob/aa88f7cf0bfc7a3a2efbfcab97914886b22d4454/packages/jest-util/src/isNonNullable.ts#L8-L10) | MIT | Adds a `typeof` predicate. |
| `clean/index.ts` | [ufo](https://github.com/unjs/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/index.ts#L1-L5) | MIT | Re-exports the guards and segments idioms. |
| `clean/literals.ts` | [ufo](https://github.com/unjs/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/utils.ts#L11-L16) | MIT | Lowercase hex and numeric separators, from the hex case of `format.test.ts`. Oxfmt always writes hex digits in lowercase. |
| `clean/queue.ts` | [p-queue](https://github.com/sindresorhus/p-queue/blob/7f272ab5ff2254c0dc2537b7977e88ede1cd55e8/source/index.ts#L97-L154) | MIT | A small class with a private counter and a `Map` of `Set` listeners. |
| `clean/read-config.ts` | [Node.js docs](https://github.com/nodejs/node/blob/530b8e3a983666c958d8f3b8b42c7cea3afd2765/doc/api/fs.md#L1960-L1985) | MIT | `readFile` of a joined path, with the error in `cause`. |
| `clean/retry.ts` | [p-retry](https://github.com/sindresorhus/p-retry/blob/ac3c4cdb7f015e1f71825e4274e2323a49b615eb/index.js#L293-L312) | MIT | One awaited attempt that wraps the error in `cause`. |
| `clean/segments.ts` | [ufo](https://github.com/unjs/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/utils.ts#L463-L483) | MIT | A `for...of` loop over `entries()` that labels each segment. |
| `clean/undefined.ts` | Written for Adamantite | | Required `undefined` arguments, concise arrow results, expression callbacks, and typed optional block returns. |
| `clean/worker-message.ts` | [Jest](https://github.com/jestjs/jest/blob/aa88f7cf0bfc7a3a2efbfcab97914886b22d4454/packages/jest-worker/src/types.ts#L234-L239) | MIT | Two message kinds with an exhaustive `switch`. |
| `fixable/abort-error.ts` | [p-retry](https://github.com/sindresorhus/p-retry/blob/ac3c4cdb7f015e1f71825e4274e2323a49b615eb/index.js#L59-L83) | MIT | Adds a constructor that only calls `super`, which the fix removes. |
| `fixable/braces.ts` | Written for Adamantite | | An `if` without braces, which `curly` wraps in a block that then needs a blank line. A known second pass. |
| `fixable/greeting.ts` | Written for Adamantite | | String concatenation, which the fix writes as a template literal. |
| `fixable/literals.ts` | `format.test.ts` | | Uppercase hex and a number without separators. |
| `fixable/moved.ts` | `fix.test.ts` | | `no-else-return` moves a statement that then needs a blank line. A known second pass. |
| `fixable/suppressed.ts` | `fix.test.ts` | | A suppression with a reason that suppresses nothing. |
| `fixable/unbreakable.ts` | `fix.test.ts` | | A template literal past the print width that Oxfmt cannot wrap. |
| `fixable/wrapped.ts` | `fix.test.ts` | | A line that Oxfmt wraps, after which the spacing rule needs a blank line. |

## effect

| File | Source | License | Changes |
| --- | --- | --- | --- |
| `clean/array.ts` | [Array tests](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/packages/effect/test/Array.test.ts#L834-L842) | MIT | `Array.map` and `Array.head` as exports, in place of assertions. |
| `clean/catch-tag.ts` | [error-handling](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/ai-docs/src/01_effect/04_errors/01_error-handling.ts#L14-L29) | MIT | One branded error and one `catchTag` handler that reads its payload. |
| `clean/cli.ts` | [cli basics](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/ai-docs/src/70_cli/10_basics.ts#L41-L74) | MIT | One command with one argument. |
| `clean/clock.test.ts` | [effect-tests](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/ai-docs/src/09_testing/10_effect-tests.ts#L28-L39) | MIT | One test that adjusts the clock before it joins the fiber. |
| `clean/config.ts` | [layer-unwrap](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/ai-docs/src/01_effect/03_services/20_layer-unwrap.ts#L51-L63) | MIT | The two config values in `Effect.gen`, without the layer. |
| `clean/counter.test.ts` | [layer-tests](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/ai-docs/src/09_testing/20_layer-tests.ts#L92-L105) | MIT | A `Ref` service in place of the upstream services. |
| `clean/database.ts` | [service](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/ai-docs/src/01_effect/03_services/01_service.ts#L13-L37) | MIT | `Layer.succeed` in place of `Layer.effect`, a query without an error type, and blank lines. |
| `clean/layers.ts` | [layer-composition](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/ai-docs/src/01_effect/03_services/20_layer-composition.ts#L24-L69) | MIT | Two small services in place of the upstream services. |
| `clean/match.ts` | [Match tests](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/packages/effect/test/Match.test.ts#L38-L46) | MIT | An export in place of assertions. |
| `clean/option.ts` | [Option tests](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/packages/effect/test/Option.test.ts#L211-L218) | MIT | Exports in place of assertions. |
| `clean/process-file.ts` | [effect-gen](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/ai-docs/src/01_effect/01_basics/01_effect-gen.ts#L8-L30) | MIT | A branded error, the program as an export, and a span without attributes. |
| `clean/read-file.ts` | [Generate.ts](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/packages/tools/graphql-generator/src/internal/Generate.ts#L52-L67) | MIT | One read of a joined path. |
| `clean/recover.ts` | [catch-tags](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/ai-docs/src/01_effect/04_errors/10_catch-tags.ts#L9-L24) | MIT | Branded errors, and sorted handlers. |
| `clean/string.ts` | [String tests](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/packages/effect/test/String.test.ts#L210-L227) | MIT | Exports in place of assertions. |
| `clean/user.ts` | [schema-basics](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/ai-docs/src/01_effect/02_schema/10_schema-basics.ts#L15-L33) | MIT | A brand, and the decoder and encoder as exports. |
| `fixable/as.ts` | Written for Adamantite | | `Effect.map` of a constant, which the fix writes as `Effect.as`. |
| `fixable/handlers.ts` | [catch-tags](https://github.com/Effect-TS/effect/blob/f18320b2b84f77a197037fdccaf41808d8c82d4b/ai-docs/src/01_effect/04_errors/10_catch-tags.ts#L9-L24) | MIT | The upstream order of the handlers, which the fix sorts. |
| `fixable/map.ts` | Written for Adamantite | | `Effect.flatMap` of `Effect.succeed`, which the fix writes as `Effect.map`. |

## react

| File | Source | License | Changes |
| --- | --- | --- | --- |
| `clean/ref-input.tsx` | [shadcn/ui](https://github.com/shadcn-ui/ui/blob/e62c9435fff729a175f38983dee73b2cb4f6a069/apps/v4/registry/new-york-v4/ui/input.tsx#L1-L20) | MIT | `ref` as a prop of an input, without the classes. |
| `clean/sidebar-provider.tsx` | [shadcn/ui](https://github.com/shadcn-ui/ui/blob/e62c9435fff729a175f38983dee73b2cb4f6a069/apps/v4/registry/new-york-v4/ui/sidebar.tsx#L116-L150) | MIT | A context with one `open` value, without the state and the callbacks. |
| `clean/todo-list.tsx` | [TanStack Query](https://github.com/TanStack/query/blob/36dd7927c85ce6cee37ab1eb3af25e7fc7ccbb14/examples/react/optimistic-updates-nextjs-app-router/components/TodoListUI.tsx#L60-L68) | MIT | The list with stable keys as its own component. |
| `fixable/arrow-component.tsx` | Written for Adamantite |  | An arrow component, which the fix writes as a function declaration. |
| `fixable/boolean-prop.tsx` | Written for Adamantite |  | `required={true}`, which the fix writes as `required`. |
| `fixable/curly-text.tsx` | Written for Adamantite |  | A string child in braces, which the fix writes as text. |
| `fixable/empty-input.tsx` | Written for Adamantite |  | An empty closing tag, which the fix removes. |
| `fixable/fragment.tsx` | Written for Adamantite |  | `<Fragment>`, which the fix writes as `<>`. A known second pass removes the import. |

## react-strict

| File | Source | License | Changes |
| --- | --- | --- | --- |
| `clean/controlled-form.tsx` | [TanStack Query](https://github.com/TanStack/query/blob/36dd7927c85ce6cee37ab1eb3af25e7fc7ccbb14/examples/react/optimistic-updates-nextjs-app-router/components/TodoListUI.tsx#L13-L52) | MIT | A controlled input whose state comes from `use-input.ts`. |
| `clean/counter.tsx` | [Next.js with-vitest](https://github.com/vercel/next.js/blob/cbd8159c02ea96064457f7b654bbb9d4eab45137/examples/with-vitest/app/counter.tsx#L1-L15) | MIT | The state moves to `use-counter.ts`. |
| `clean/use-counter.ts` | [Next.js with-vitest](https://github.com/vercel/next.js/blob/cbd8159c02ea96064457f7b654bbb9d4eab45137/examples/with-vitest/app/counter.tsx#L1-L15) | MIT | The counter state, with an effect that listens to an event. |
| `clean/use-input.ts` | [TanStack Query](https://github.com/TanStack/query/blob/36dd7927c85ce6cee37ab1eb3af25e7fc7ccbb14/examples/react/optimistic-updates-nextjs-app-router/components/TodoListUI.tsx#L13-L52) | MIT | The input state of the form. |
| `clean/use-mobile.ts` | [shadcn/ui](https://github.com/shadcn-ui/ui/blob/e62c9435fff729a175f38983dee73b2cb4f6a069/apps/v4/hooks/use-mobile.ts#L1-L17) | MIT | `useSyncExternalStore` in place of state and an effect. |

## nextjs

| File | Source | License | Changes |
| --- | --- | --- | --- |
| `clean/app/actions.ts` | [next-forms](https://github.com/vercel/next.js/blob/cbd8159c02ea96064457f7b654bbb9d4eab45137/examples/next-forms/app/actions.ts#L16-L46) | MIT | A type guard in place of Zod, and no database. |
| `clean/app/add-form.tsx` | [next-forms](https://github.com/vercel/next.js/blob/cbd8159c02ea96064457f7b654bbb9d4eab45137/examples/next-forms/app/add-form.tsx#L21-L34) | MIT | `<output>` in place of the status paragraph, and a plain submit button. |
| `clean/app/api/todos/route.ts` | [TanStack Query](https://github.com/TanStack/query/blob/36dd7927c85ce6cee37ab1eb3af25e7fc7ccbb14/examples/react/optimistic-updates-nextjs-app-router/app/api/todos/route.ts#L1-L7) | MIT | A fixed list in place of the store. |
| `clean/app/form-page.tsx` | [next-forms](https://github.com/vercel/next.js/blob/cbd8159c02ea96064457f7b654bbb9d4eab45137/examples/next-forms/app/page.tsx#L10-L26) | MIT | A page that passes the two server actions to forms. |
| `clean/app/layout.tsx` | [create-next-app](https://github.com/vercel/next.js/blob/cbd8159c02ea96064457f7b654bbb9d4eab45137/packages/create-next-app/templates/app/ts/app/layout.tsx#L15-L26) | MIT | Metadata as a plain object, and no fonts. |
| `clean/app/page.tsx` | [next-forms](https://github.com/vercel/next.js/blob/cbd8159c02ea96064457f7b654bbb9d4eab45137/examples/next-forms/app/page.tsx#L10-L26) | MIT | A fixed list in place of the database, and no forms. |
| `clean/app/revalidate.ts` | [cache-handler-redis](https://github.com/vercel/next.js/blob/cbd8159c02ea96064457f7b654bbb9d4eab45137/examples/cache-handler-redis/app/server-actions.ts#L1-L7) | MIT | A server action without `await` (#776). An event stands for `updateTag`. |
| `clean/app/state-action.ts` | [next-forms](https://github.com/vercel/next.js/blob/cbd8159c02ea96064457f7b654bbb9d4eab45137/examples/next-forms/app/actions.ts#L16-L46) | MIT | The state action of `useActionState`, without Zod and the database. |

## tanstack

| File | Source | License | Changes |
| --- | --- | --- | --- |
| `clean/routes/posts.tsx` | [TanStack Router](https://github.com/TanStack/router/blob/0b6d4f3f6b42e704555d9ff0014ddbf8b44f8e09/examples/react/basic-react-query-file-based/src/routes/posts.index.tsx#L1-L10) | MIT | The route type that the router generator writes, declared in the file. |
| `clean/use-create-todo.ts` | [TanStack Query](https://github.com/TanStack/query/blob/36dd7927c85ce6cee37ab1eb3af25e7fc7ccbb14/examples/react/optimistic-updates-nextjs-app-router/components/TodoListUI.tsx#L11-L29) | MIT | A mutation that invalidates the query, without the optimistic update. |
| `clean/use-posts.ts` | [TanStack Query](https://github.com/TanStack/query/blob/36dd7927c85ce6cee37ab1eb3af25e7fc7ccbb14/examples/react/basic/src/services/posts/queries.ts#L1-L16) | MIT | A fixed list in place of the fetch. |

## tailwind

| File | Source | License | Changes |
| --- | --- | --- | --- |
| `clean/components/ui/input.tsx` | [shadcn/ui](https://github.com/shadcn-ui/ui/blob/e62c9435fff729a175f38983dee73b2cb4f6a069/apps/v4/registry/new-york-v4/ui/input.tsx#L1-L20) | MIT | A local `cn()`, and fewer classes. |

## vitest

| File | Source | License | Changes |
| --- | --- | --- | --- |
| `clean/sum.test.ts` | [Jest](https://github.com/jestjs/jest/blob/aa88f7cf0bfc7a3a2efbfcab97914886b22d4454/packages/jest-util/src/__tests__/isPromise.test.ts#L10-L17) | MIT | Vitest imports, a local `sum`, and one `it.each` table. |
| `clean/table.test.ts` | [Jest](https://github.com/jestjs/jest/blob/aa88f7cf0bfc7a3a2efbfcab97914886b22d4454/packages/jest-util/src/__tests__/isPromise.test.ts#L10-L17) | MIT | Vitest imports of `test`, a local `sum`, and one `test.each` table in `describe`. |

## jest

| File | Source | License | Changes |
| --- | --- | --- | --- |
| `clean/calc.test.ts` | [Jest](https://github.com/jestjs/jest/blob/aa88f7cf0bfc7a3a2efbfcab97914886b22d4454/examples/typescript/__tests__/calc.test.ts#L17-L29) | MIT | One `toBe` assertion, with imports from `@jest/globals`. |
| `clean/user.test.ts` | [Jest](https://github.com/jestjs/jest/blob/aa88f7cf0bfc7a3a2efbfcab97914886b22d4454/examples/async/__tests__/user.test.js#L21-L33) | MIT | `expect.hasAssertions()` and a resolved value in place of the request. |
| `clean/table.test.ts` | [Jest](https://github.com/jestjs/jest/blob/aa88f7cf0bfc7a3a2efbfcab97914886b22d4454/packages/jest-util/src/__tests__/isPromise.test.ts#L10-L17) | MIT | Imports of `test` from `@jest/globals`, a local `sum`, and one `test.each` table in `describe`. |
| `clean/utils.test.ts` | [Jest](https://github.com/jestjs/jest/blob/aa88f7cf0bfc7a3a2efbfcab97914886b22d4454/examples/typescript/__tests__/utils.test.ts#L3-L14) | MIT | A typed `jest.fn` that `beforeEach` resets, and that records calls without a return value, because the strict preset bans `mockReturnValue`. |
| `fixable/equal.test.ts` | Written for Adamantite | | A primitive needs `toBe` and an array needs `toStrictEqual`. The two fixes overlap on `toEqual(3)`, so each has its own assertion. |

## vue

The vue idioms do not prove template rules or type checks of `.vue` scripts. No rule reads a template, and the type check skips `.vue` scripts.

| File | Source | License | Changes |
| --- | --- | --- | --- |
| `clean/async-panel.ts` | [Vue core](https://github.com/vuejs/core/blob/cbd95955a5362b44060908f6e28ad447c3031b8a/packages/runtime-core/__tests__/apiAsyncComponent.spec.ts#L895-L902) | MIT | An async component that imports a local `.vue` module. |
| `clean/counter-context.ts` | [Vue core](https://github.com/vuejs/core/blob/cbd95955a5362b44060908f6e28ad447c3031b8a/packages-private/dts-test/inject.test-d.ts#L16-L26) | MIT | A provide function and an inject function that throws when the provider is missing. |
| `clean/model-input.vue` | [Vue core](https://github.com/vuejs/core/blob/cbd95955a5362b44060908f6e28ad447c3031b8a/packages-private/sfc-playground/src/VersionSelect.vue#L1-L12) | MIT | A required `defineModel` on one input. |
| `clean/name-list.vue` | [Vitesse](https://github.com/antfu-collective/vitesse/blob/a8785264f83c2ebe1b3cf689296775a4949957c8/src/pages/hi/%5Bname%5D.vue#L28-L37) | MIT | A keyed `v-for` over a destructured prop. |
| `clean/props-emits.vue` | [Vue core](https://github.com/vuejs/core/blob/cbd95955a5362b44060908f6e28ad447c3031b8a/packages-private/sfc-playground/src/Header.vue#L1-L28) | MIT | One destructured prop and one typed event. |
| `clean/use-counter.ts` | [VueUse](https://github.com/vueuse/vueuse/blob/bed1dce149ce6760fec13d4798c047f51a563180/packages/shared/useCounter/index.ts#L54-L72) | MIT | `inc` and `dec` only, with sorted keys. |
| `clean/use-search.ts` | [Vitesse](https://github.com/antfu-collective/vitesse/blob/a8785264f83c2ebe1b3cf689296775a4949957c8/src/stores/user.ts#L3-L11) | MIT | A composable with `computed` and `watch`, without Pinia. |
| `fixable/counter-store.ts` | [Pinia](https://github.com/vuejs/pinia/blob/4817135a25431172d363bd928476db7cdbf875c4/packages/docs/core-concepts/index.md#L58-L70) | MIT | `count.value++`, which the fix writes as `count.value += 1`. |
| `fixable/counter.test.ts` | [Vitesse](https://github.com/antfu-collective/vitesse/blob/a8785264f83c2ebe1b3cf689296775a4949957c8/test/component.test.ts#L1-L28) | MIT | One async test without `expect.hasAssertions()`, which the fix adds. |
| `fixable/router.ts` | [Vue Router](https://github.com/vuejs/router/blob/1a944681c6b07cbe5e673a8eecfbbe8e6c1dc5b0/packages/router/e2e/scroll-restoration/index.ts#L46-L56) | MIT | One route record with unsorted keys, which the fix sorts. |
| `modules/env.d.ts` | Written for Adamantite |  | The type of a `.vue` import, which a target project declares, because TypeScript cannot resolve one without it. |
| `modules/home-view.vue` | Written for Adamantite |  | The component that the router and the async component import. |
| `modules/test-counter.vue` | [Vitesse](https://github.com/antfu-collective/vitesse/blob/a8785264f83c2ebe1b3cf689296775a4949957c8/test/component.test.ts#L1-L28) | MIT | The counter component that the test mounts. |
