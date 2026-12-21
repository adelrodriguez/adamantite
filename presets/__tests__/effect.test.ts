import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import process from "node:process"
import { describe, expect, it } from "@effect/vitest"
import * as EffectArray from "effect/Array"
import * as Order from "effect/Order"
import * as Schema from "effect/Schema"
import effect from "#presets/lint/effect.ts"
import qualityEffectPlugin from "#presets/lint/plugins/quality-effect/index.ts"
import { listFixtureRules } from "./rule-fixtures.ts"

const REPO_ROOT = join(import.meta.dirname, "../..")
const NAMESPACE = "effecttsgo"
const QUALITY_NAMESPACE = "quality-effect"
const FIXTURES_DIR = join(import.meta.dirname, "../../src/__tests__/presets/fixtures/effect")
const CATEGORY_PRESETS = ["correctness", "antipattern", "effect-native", "style"] as const

const EXCLUDED_RULES = new Set([
  // It depends on the entry points of the project.
  "strict-effect-provide",
  // They ban platform APIs in code that is not Effect code.
  "async-function",
  "crypto-random-uuid",
  "extends-native-error",
  "global-console",
  "global-date",
  "global-fetch",
  "global-json",
  "global-random",
  "global-timers",
  "new-promise",
  "node-builtin-import",
  "prefer-effect-array",
  "prefer-effect-number",
  "prefer-effect-record",
  "prefer-effect-string",
  "process-env",
  "schema-sync",
  // A rule that Adamantite enables reports the same defect, or core or strict decides it.
  "strict-boolean-expressions",
  "unnecessary-arrow-block",
  // They depend on the project layout or on library-authoring choices.
  "deterministic-keys",
  "missing-pipeable-signature",
  "no-static-layer-on-service",
  "prefer-barrel-import",
  "prefer-namespace-import",
  // They are a style preference and report no defect.
  "missed-pipeable-opportunity",
  "new-schema-class",
  "prefer-schema-tagged-error",
  "type-union-to-schema-union",
  "yield-in-call-argument",
  // `Effect.Service` exists only in Effect v3.
  "missing-effect-service-dependency",
])

const require = createRequire(import.meta.url)
const tsgoPackageJson = require.resolve("@effect/tsgo/package.json")

const CategoryPreset = Schema.Struct({ rules: Schema.Record(Schema.String, Schema.String) })
const decodeCategoryPreset = Schema.decodeUnknownSync(Schema.fromJsonString(CategoryPreset))

const RootPackageJson = Schema.Struct({
  devDependencies: Schema.Record(Schema.String, Schema.String),
})

const decodeRootPackageJson = Schema.decodeUnknownSync(Schema.fromJsonString(RootPackageJson))

const upstreamRules = CATEGORY_PRESETS.flatMap((category) =>
  Object.keys(
    decodeCategoryPreset(
      readFileSync(join(dirname(tsgoPackageJson), "oxlint-presets", `${category}.json`), "utf8")
    ).rules
  )
).map((name) => name.slice(NAMESPACE.length + 1))

function listPresetRules(namespace: string) {
  return Object.keys(effect.rules ?? {})
    .filter((name) => name.startsWith(`${namespace}/`))
    .map((name) => name.slice(namespace.length + 1))
}

const presetRules = listPresetRules(NAMESPACE)
const qualityPresetRules = listPresetRules(QUALITY_NAMESPACE)

const OxlintJsonOutput = Schema.Struct({
  diagnostics: Schema.Array(
    Schema.Struct({ code: Schema.optional(Schema.String), filename: Schema.String })
  ),
})

const decodeOxlintJsonOutput = Schema.decodeUnknownSync(Schema.fromJsonString(OxlintJsonOutput))

function lint(
  files: Record<string, string>,
  {
    jsPlugins = [],
    presets = ["effect"],
  }: { jsPlugins?: readonly string[]; presets?: ReadonlyArray<"core" | "effect"> } = {}
) {
  const tempDir = mkdtempSync(join(tmpdir(), "adamantite-effect-"))

  try {
    symlinkSync(join(REPO_ROOT, "node_modules"), join(tempDir, "node_modules"))

    for (const [file, content] of Object.entries(files)) {
      writeFileSync(join(tempDir, file), content)
    }

    writeFileSync(
      join(tempDir, "package.json"),
      JSON.stringify({ name: "fixture", type: "module" })
    )
    writeFileSync(
      join(tempDir, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { module: "esnext", moduleResolution: "bundler", strict: true },
      })
    )
    writeFileSync(
      join(tempDir, "oxlint.config.ts"),
      [
        'import { defineConfig } from "oxlint"',
        ...presets.map(
          (preset) =>
            `import ${preset} from ${JSON.stringify(join(REPO_ROOT, `presets/lint/${preset}.ts`))}`
        ),
        "",
        `export default defineConfig({ extends: [${presets.join(", ")}], jsPlugins: ${JSON.stringify(jsPlugins)} })`,
        "",
      ].join("\n")
    )

    const result = spawnSync(
      process.execPath,
      [
        join(REPO_ROOT, "src/oxlint/index.ts"),
        "-c",
        "oxlint.config.ts",
        "-f",
        "json",
        ...Object.keys(files).filter((file) => file.endsWith(".ts")),
      ],
      { cwd: tempDir, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
    )

    if (result.error) {
      throw result.error
    }

    try {
      return decodeOxlintJsonOutput(result.stdout).diagnostics
    } catch (error) {
      throw new Error(`Oxlint did not print JSON diagnostics.\n${result.stdout}${result.stderr}`, {
        cause: error,
      })
    }
  } finally {
    rmSync(tempDir, { force: true, recursive: true })
  }
}

describe("effect preset", () => {
  it("enable only rules that @effect/tsgo defines", () => {
    expect(presetRules.filter((rule) => !upstreamRules.includes(rule))).toStrictEqual([])
  })

  it("decide on every @effect/tsgo rule", () => {
    const decided = new Set([...presetRules, ...EXCLUDED_RULES])
    const undecided = upstreamRules.filter((rule) => !decided.has(rule))

    expect(undecided).toStrictEqual([])
    expect(presetRules.filter((rule) => EXCLUDED_RULES.has(rule))).toStrictEqual([])
  })

  // The runtime loads the Effect builds from `artifacts/<tool>/<version>` of the platform package.
  it("ship Effect builds for the pinned Oxlint and tsrs", () => {
    const { devDependencies } = decodeRootPackageJson(
      readFileSync(join(REPO_ROOT, "package.json"), "utf8")
    )

    const platformDirectory = dirname(
      createRequire(tsgoPackageJson).resolve(
        `@effect/tsgo-${process.platform}-${process.arch}/package.json`
      )
    )

    const artifacts = ["oxlint", "tsrs"].map((tool) => `${tool}/${devDependencies[tool]}`)

    const missing = artifacts.filter(
      (artifact) => !existsSync(join(platformDirectory, "artifacts", artifact))
    )

    expect(missing).toStrictEqual([])
  })

  it("report Effect misuse through the Oxlint entry", () => {
    const diagnostics = lint({
      "bad.ts": [
        'import * as Effect from "effect/Effect"',
        "",
        "export function run() {",
        '  Effect.log("lost")',
        "}",
        "",
      ].join("\n"),
      "good.ts": [
        'import * as Effect from "effect/Effect"',
        "",
        'export const program = Effect.log("kept")',
        "",
      ].join("\n"),
    })

    expect(diagnostics.map(({ code, filename }) => ({ code, filename }))).toStrictEqual([
      { code: `${NAMESPACE}(floating-effect)`, filename: "bad.ts" },
    ])
  })

  it("report simple Option matches once with core and effect together", () => {
    const input = 'import { Option } from "effect"\n\ndeclare const name: Option.Option<string>\n'

    const diagnostics = lint(
      {
        "present.ts": `${input}export const present = Option.match(name, { onNone: () => false, onSome: () => true })`,
        "value.ts": `${input}export const value = Option.match(name, { onNone: () => null, onSome: (text) => text })`,
        "clean.ts": [
          input,
          "export const label = Option.match(name, { onNone: () => null, onSome: (text) => text.trim() })",
          "export const hasName = Option.isSome(name)",
          "export const nickname = Option.getOrNull(name)",
        ].join("\n"),
      },
      { presets: ["core", "effect"] }
    )

    expect(
      EffectArray.sort(
        diagnostics.map(({ code, filename }) => `${filename} ${code}`),
        Order.String
      )
    ).toStrictEqual([
      `present.ts ${NAMESPACE}(option-match-boolean-to-predicate)`,
      `value.ts ${NAMESPACE}(option-match-to-combinator)`,
    ])
  })

  // Effect 4.2 changed the data-first overload of catchTag. Older builds of @effect/tsgo
  // stopped recognizing that overload in both rules.
  it("recognize data-first catchTag calls through the Effect bridge", () => {
    const diagnostics = lint({
      "lookup.ts": [
        'import { Effect, Option } from "effect"',
        "declare const task: Effect.Effect<string>",
        'export const timed = Effect.catchTag(Effect.timeout(task, 1), "TimeoutError", () => Effect.succeed("fallback"))',
        "declare const name: string | undefined",
        'export const result = Effect.catchTag(Effect.fromNullishOr(name).pipe(Effect.map(Option.some)), "NoSuchElementError", () => Effect.succeed(Option.none()))',
      ].join("\n"),
    })

    expect(diagnostics.map(({ code }) => code)).toStrictEqual(
      expect.arrayContaining([
        `${NAMESPACE}(timeout-catch-tag-to-timeout-or-else)`,
        `${NAMESPACE}(map-some-catch-no-such-element)`,
      ])
    )
  })

  // Moving the read of state before the first effect runs changes the sum.
  // https://github.com/Effect-TS/tsgo/issues/1085
  it("suggest zipWith only for an independent effect that already exists", () => {
    const diagnostics = lint({
      "snapshot.ts": [
        'import * as Effect from "effect/Effect"',
        "let state = 0",
        "const advance = Effect.sync(() => ++state)",
        "export const sum = advance.pipe(Effect.flatMap((a) => Effect.succeed(state).pipe(Effect.map((b) => a + b))))",
      ].join("\n"),
      "sum.ts": [
        'import * as Effect from "effect/Effect"',
        "let state = 0",
        "const advance = Effect.sync(() => ++state)",
        "const other = Effect.succeed(1)",
        "export const sum = advance.pipe(Effect.flatMap((a) => other.pipe(Effect.map((b) => a + b))))",
      ].join("\n"),
    })

    expect(
      diagnostics
        .filter(({ code }) => code === `${NAMESPACE}(flat-map-map-to-zip-with)`)
        .map(({ filename }) => filename)
    ).toStrictEqual(["sum.ts"])
  })

  // The Effect bridge swaps only Oxlint's binding. The plugin loads the binding of `oxfmt`, so it
  // fails to load when the swap also reaches other napi-rs packages, as a lasting
  // `NAPI_RS_NATIVE_LIBRARY_PATH` does.
  it("load a JS plugin that loads a napi-rs package next to the Effect binding", () => {
    const diagnostics = lint(
      {
        "bad.ts": [
          'import * as Effect from "effect/Effect"',
          "",
          "export function run() {",
          '  Effect.log("lost")',
          "}",
          "",
        ].join("\n"),
        "napi-plugin.mjs": [
          'import { format } from "oxfmt"',
          "",
          'await format("probe.js", "1", {})',
          "",
          'export default { meta: { name: "napi" }, rules: {} }',
          "",
        ].join("\n"),
      },
      { jsPlugins: ["./napi-plugin.mjs"] }
    )

    expect(diagnostics.map(({ code }) => code)).toStrictEqual([`${NAMESPACE}(floating-effect)`])
  })

  // `Effect.succeed` needs its argument, so a fix that removes `undefined` fails the type check with
  // TS2554. The effect rule asks for `Effect.undefined` instead.
  it("report Effect.succeed(undefined) only with the effect rule when core comes first", () => {
    const diagnostics = lint(
      {
        "voided.ts": [
          'import * as Effect from "effect/Effect"',
          "",
          "export const voided = Effect.succeed(undefined)",
          "",
        ].join("\n"),
      },
      { presets: ["core", "effect"] }
    )

    expect(diagnostics.map(({ code }) => code)).toStrictEqual([
      `${NAMESPACE}(effect-succeed-with-undefined)`,
    ])
  })
})

describe("effect preset quality rules", () => {
  it("enable exactly the rules the quality-effect plugin defines", () => {
    expect(new Set(qualityPresetRules)).toStrictEqual(
      new Set(Object.keys(qualityEffectPlugin.rules))
    )
  })

  it("have fixtures for exactly the rules the preset enables", () => {
    expect(listFixtureRules(FIXTURES_DIR)).toStrictEqual(
      EffectArray.sort(
        qualityPresetRules.map((rule) => `${QUALITY_NAMESPACE}/${rule}`),
        Order.String
      )
    )
  })
})
