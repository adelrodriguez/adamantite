import { join } from "node:path"
import { describe, expect, it } from "@effect/vitest"
import * as EffectArray from "effect/Array"
import * as Order from "effect/Order"
import reactStrict from "#presets/lint/react-strict.ts"
import { listFixtureRules } from "./rule-fixtures.ts"

const FIXTURES_DIR = join(import.meta.dirname, "../../src/__tests__/presets/fixtures/react-strict")
const NAMESPACE = "adamantite"

const presetRules = Object.keys(reactStrict.rules ?? {}).filter((name) =>
  name.startsWith(`${NAMESPACE}/`)
)

describe("react-strict preset", () => {
  it("cover the first-party rules and the forwarded setter that react/set-state-in-effect misses", () => {
    expect(listFixtureRules(FIXTURES_DIR)).toStrictEqual(
      EffectArray.sort([...presetRules, "react-doctor/forwarded-set-state-in-effect"], Order.String)
    )
  })
})
