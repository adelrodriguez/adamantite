---
"adamantite": minor
---

Update Oxlint to 1.97 and tighten class and React state checks

The core rule `typescript/no-unsafe-class-instance-assignment` reports a plain object assigned to a class type. Construct the instance so its constructor runs, or use an interface or object type if you need only the data.

The react-strict preset uses `oxlint-plugin-react-doctor` 0.9.23. Its `react-doctor/forwarded-set-state-in-effect` rule reports an effect that passes a state setter to a local helper that calls it synchronously. Derive the value during render when it depends only on props or state.

The tailwind preset updates `@shadcn/lint` to 0.2.5.

Run `adamantite update`, then `adamantite check`. Review two other changes to the lint results.

- `promise/prefer-catch` reports a rejection callback passed as the second argument to `.then()`. Move the handler to `.catch()` if it should also handle errors from the fulfillment callback.
- Oxlint now treats several fixes as suggestions, including `no-useless-escape`, `no-regex-spaces`, `typescript/no-import-type-side-effects`, and the Jest and Vitest rules `prefer-to-be` and `prefer-called-with`. Run `adamantite fix --suggested` and review the edits. When two fixes target the same matcher, run `adamantite check` again to see which reports remain.
