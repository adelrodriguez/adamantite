import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { delimiter, dirname, join, sep } from "node:path"
import process from "node:process"
import { pathToFileURL } from "node:url"
import * as Predicate from "effect/Predicate"
import * as Schema from "effect/Schema"
import packageJson from "../package.json" with { type: "json" }

const repoRoot = join(import.meta.dirname, "..")

const JsonDocument = Schema.fromJsonString(Schema.Struct({ schemaVersion: Schema.Literal(1) }))
const cliPath = join(repoRoot, "bin", "adamantite")

interface RunOptions {
  readonly cwd: string
  readonly env?: NodeJS.ProcessEnv
  readonly input?: string
}

function spawn(command: string, args: string[], options: RunOptions) {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    encoding: "utf8",
    env: options.env ?? process.env,
    input: options.input,
    // A dependency install can print more than the 1 MiB default of Node.js.
    maxBuffer: 64 * 1024 * 1024,
    stdio: [options.input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
    timeout: 5 * 60 * 1000,
  })

  const output = `--- stdout ---\n${result.stdout}\n--- stderr ---\n${result.stderr}`

  // A failed launch sets `error` with no output. A timeout or a `maxBuffer` overrun sets it after
  // the command printed some output.
  if (result.error) {
    throw new Error(`Command did not finish: ${command} ${args.join(" ")}\n${output}`, {
      cause: result.error,
    })
  }

  return {
    description: `${command} ${args.join(" ")}`,
    output,
    status: result.status,
    stdout: result.stdout,
  }
}

function run(command: string, args: string[], options: RunOptions) {
  const result = spawn(command, args, options)

  if (result.status !== 0) {
    throw new Error(`Command failed: ${result.description}\n${result.output}`)
  }

  return result.stdout
}

function runExpectingFailure(command: string, args: string[], options: RunOptions) {
  const result = spawn(command, args, options)

  if (result.status === 0 || result.status === null) {
    throw new Error(`Expected a non-zero exit from: ${result.description}\n${result.output}`)
  }

  return { output: result.output, status: result.status }
}

// Sherif refuses to fix inside a CI environment, which it detects from these variables.
function withoutCiVariables(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(env).filter(
      ([name]) =>
        !["BUILD_NUMBER", "CI", "CI_NAME", "CONTINUOUS_INTEGRATION", "RUN_ID"].includes(name)
        && !name.startsWith("GITHUB_")
    )
  )
}

function assertIncludes(output: string, expected: string) {
  if (!output.includes(expected)) {
    throw new Error(`Expected output to contain ${JSON.stringify(expected)}, received:\n${output}`)
  }
}

function writeWorkspacePackage(root: string, name: string, dependencyVersion: string) {
  const directory = join(root, "packages", name)

  mkdirSync(join(directory, "src"), { recursive: true })
  writeFileSync(
    join(directory, "package.json"),
    JSON.stringify(
      {
        dependencies: { "is-number": dependencyVersion },
        exports: "./src/index.ts",
        name: `@adamantite-smoke/${name}`,
        private: true,
        type: "module",
        version: "0.0.0",
      },
      null,
      2
    )
  )
  writeFileSync(
    join(directory, "src", "index.ts"),
    'import isNumber from "is-number"\n\nexport default function check(value: unknown): boolean {\n  return isNumber(value)\n}\n'
  )
}

function assertFileContains(path: string, expected: string) {
  const content = readFileSync(path, "utf8")

  if (!content.includes(expected)) {
    throw new Error(
      `Expected ${path} to contain ${JSON.stringify(expected)}, received:\n${content}`
    )
  }
}

function addRuleAndVerify(cwd: string, env: NodeJS.ProcessEnv) {
  const rulePath = join(cwd, ".adamantite", "lint", "no-smoke.ts")

  assertIncludes(
    run(process.execPath, [cliPath, "rule", "add", "no-smoke"], { cwd, env }),
    "Wrote .adamantite/lint/no-smoke.ts."
  )

  const input = [
    'import { RuleTester } from "adamantite/rules/testing"',
    'import rule from "./.adamantite/lint/no-smoke.ts"',
    'new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } }).run("no-smoke", rule, {',
    '  invalid: [{ code: "debugger", errors: [{ messageId: "unexpected" }] }],',
    '  valid: ["const value: number = 1"],',
    "})",
  ].join("\n")

  const options = { cwd, env, input }
  const args = ["--input-type=module"]

  assertIncludes(run(process.execPath, args, options), "✔ debugger")
  const rule = readFileSync(rulePath, "utf8")

  writeFileSync(rulePath, rule.replace("DebuggerStatement", "WithStatement"))
  assertIncludes(runExpectingFailure(process.execPath, args, options).output, "✖ debugger")
  writeFileSync(rulePath, rule)

  const files = readdirSync(join(cwd, ".adamantite", "lint"))

  if (files.length !== 1 || files[0] !== "no-smoke.ts") {
    throw new Error(`Expected only the custom rule to remain, received: ${files.join(", ")}`)
  }

  assertIncludes(
    runExpectingFailure(process.execPath, [cliPath, "rule", "test", "add", "missing"], { cwd, env })
      .output,
    "does not exist"
  )
  const testPath = join(cwd, ".adamantite", "lint", "no-smoke.test.ts")
  run(process.execPath, [cliPath, "rule", "test", "add", "no-smoke"], { cwd, env })

  try {
    assertIncludes(run(process.execPath, [cliPath, "rule", "test"], { cwd, env }), "✔ debugger")
    run(process.execPath, [cliPath, "check", "oxlint.config.ts", "--only", "lint"], { cwd, env })
  } finally {
    rmSync(testPath)
  }

  const customTest = join(cwd, "tests", "no-smoke.test.ts")
  run(process.execPath, [cliPath, "rule", "test", "add", "no-smoke", "--path", customTest], {
    cwd,
    env,
  })

  try {
    assertIncludes(
      run(process.execPath, [cliPath, "rule", "test", "--path", customTest], { cwd, env }),
      "✔ debugger"
    )
  } finally {
    rmSync(customTest)
  }
}

const InstalledManifest = Schema.Struct({
  exports: Schema.Record(
    Schema.String,
    Schema.Union([Schema.String, Schema.Struct({ default: Schema.String, types: Schema.String })])
  ),
})

const decodeInstalledManifest = Schema.decodeUnknownSync(Schema.fromJsonString(InstalledManifest))

async function verifyPackageExports(cwd: string) {
  const packageRoot = join(cwd, "node_modules", "adamantite")

  const { exports } = decodeInstalledManifest(
    readFileSync(join(packageRoot, "package.json"), "utf8")
  )

  for (const [subpath, target] of Object.entries(exports)) {
    if (!Predicate.isString(target) && !existsSync(join(packageRoot, target.types))) {
      throw new Error(`The export ${subpath} names the missing declaration file ${target.types}`)
    }
  }

  const projectRequire = createRequire(join(cwd, "package.json"))

  const publicImports = new Set(
    Object.keys(exports).map((subpath) => `adamantite${subpath.slice(1)}`)
  )

  await Promise.all(
    [...publicImports].flatMap((specifier) => {
      const path = projectRequire.resolve(specifier)

      return path.endsWith(".js") ? [import(pathToFileURL(path).href)] : []
    })
  )

  const privateImports = [
    "adamantite",
    ...readdirSync(join(packageRoot, "dist", "presets"), {
      encoding: "utf8",
      recursive: true,
    }).flatMap((file) => {
      const specifier = `adamantite/${file.slice(0, -".js".length).split(sep).join("/")}`

      return file.endsWith(".js") && !publicImports.has(specifier) ? [specifier] : []
    }),
  ]

  for (const specifier of privateImports) {
    try {
      projectRequire.resolve(specifier)
    } catch (error) {
      if (Predicate.hasProperty(error, "code") && error.code === "ERR_PACKAGE_PATH_NOT_EXPORTED") {
        continue
      }

      throw error
    }

    throw new Error(`Expected the package to keep ${specifier} private`)
  }

  return privateImports
}

const npmVersion = run("npm", ["--version"], { cwd: repoRoot }).trim()
const packDirectory = mkdtempSync(join(tmpdir(), "adamantite-smoke-pack-"))
const fixture = mkdtempSync(join(tmpdir(), "adamantite-smoke-"))
const monorepoFixture = mkdtempSync(join(tmpdir(), "adamantite-smoke-monorepo-"))
const effectFixture = mkdtempSync(join(tmpdir(), "adamantite-smoke-effect-"))
const pluginFixture = mkdtempSync(join(tmpdir(), "adamantite-smoke-plugin-languages-"))

try {
  writeFileSync(
    join(fixture, "package.json"),
    JSON.stringify(
      {
        name: "adamantite-smoke-fixture",
        packageManager: `npm@${npmVersion}`,
        private: true,
        scripts: { check: "tsc --noEmit", test: "node --test" },
        version: "0.0.0",
      },
      null,
      2
    )
  )
  mkdirSync(join(fixture, "src"))
  writeFileSync(
    join(fixture, "src", "index.ts"),
    "export function add(left: number, right: number): number {\n  return left + right\n}\n"
  )

  run("pnpm", ["pack", "--pack-destination", packDirectory], { cwd: repoRoot })
  const [tarball, ...extraTarballs] = readdirSync(packDirectory)

  if (!tarball || extraTarballs.length > 0) {
    throw new Error(`Expected exactly one packed tarball in ${packDirectory}`)
  }

  run("npm", ["install", "--save-dev", join(packDirectory, tarball)], { cwd: fixture })

  run(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      [
        'import architecture from "adamantite/lint/architecture"',
        'if (Object.keys(architecture.rules ?? {}).length > 0) throw new Error("The architecture preset must enable no rules")',
      ].join("\n"),
    ],
    { cwd: fixture }
  )

  console.info("Checking Effect editor setup after an install with scripts disabled...")
  writeFileSync(
    join(effectFixture, "package.json"),
    JSON.stringify({
      name: "adamantite-effect-editor-smoke",
      packageManager: `npm@${npmVersion}`,
      private: true,
      type: "module",
      version: "0.0.0",
    })
  )
  const effectEnv = { ...process.env, npm_config_ignore_scripts: "true" }
  run(
    "npm",
    [
      "install",
      "--ignore-scripts",
      "--save-dev",
      join(packDirectory, tarball),
      `typescript@${packageJson.devDependencies.typescript}`,
      `effect@${packageJson.devDependencies.effect}`,
    ],
    { cwd: effectFixture, env: effectEnv }
  )

  const typescriptResolver = join(
    effectFixture,
    "node_modules",
    "typescript",
    "lib",
    "getExePath.js"
  )

  const originalResolver = readFileSync(typescriptResolver, "utf8")

  const originalCompiler = run(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      [
        'import fs from "node:fs"',
        'import module from "node:module"',
        'import path from "node:path"',
        'import url from "node:url"',
        'import getExePath from "./node_modules/typescript/lib/getExePath.js"',
        "process.stdout.write(getExePath({ fs, module, path, url }))",
      ].join("\n"),
    ],
    { cwd: effectFixture, env: effectEnv }
  ).trim()

  const originalCompilerHash = createHash("sha256")
    .update(readFileSync(originalCompiler))
    .digest("hex")

  run(
    process.execPath,
    [
      cliPath,
      "init",
      "--non-interactive",
      "--script",
      "check",
      "--preset",
      "effect",
      "--typescript",
      "typescript",
      "--agents",
      "--editor",
      "vscode",
      "--editor",
      "zed",
    ],
    { cwd: effectFixture, env: effectEnv }
  )
  writeFileSync(
    join(effectFixture, "index.ts"),
    'import * as Effect from "effect/Effect"\n\nexport const value = Effect.succeed(1)\n'
  )
  const sdkDirectory = join(effectFixture, "node_modules", ".cache", "adamantite", "effect")
  const sdkCompiler = join(sdkDirectory, process.platform === "win32" ? "tsc.exe" : "tsc")
  assertIncludes(
    run(sdkCompiler, ["--version"], { cwd: effectFixture, env: effectEnv }),
    "effect-tsgo"
  )
  run(sdkCompiler, ["--noEmit", "--project", "tsconfig.json"], {
    cwd: effectFixture,
    env: effectEnv,
  })
  assertFileContains(
    join(effectFixture, ".vscode", "settings.json"),
    '"js/ts.tsdk.path": "node_modules/.cache/adamantite/effect"'
  )
  assertFileContains(
    join(effectFixture, ".vscode", "settings.json"),
    '"effecttsgo/global-json-in-effect"'
  )
  assertFileContains(join(effectFixture, ".zed", "settings.json"), '"typescript-ls"')
  assertFileContains(join(effectFixture, "tsconfig.json"), '"diagnostics": true')

  const serverFiles = run(
    process.execPath,
    [
      join(effectFixture, "node_modules", "@effect", "tsgo", "dist", "effect-tsgo.cjs"),
      "tsc",
      "--listFilesOnly",
      "--project",
      "tsconfig.json",
    ],
    { cwd: effectFixture, env: effectEnv }
  )

  assertIncludes(serverFiles, join(effectFixture, "index.ts"))
  run(process.execPath, [cliPath, "doctor"], { cwd: effectFixture, env: effectEnv })

  const effectWorkspacePackage = join(effectFixture, "packages", "app")
  mkdirSync(effectWorkspacePackage, { recursive: true })
  writeFileSync(
    join(effectWorkspacePackage, "package.json"),
    JSON.stringify({ name: "effect-workspace-package", private: true, type: "module" })
  )
  run("npm", ["install", "--ignore-scripts", "--save-dev", join(packDirectory, tarball)], {
    cwd: effectWorkspacePackage,
    env: effectEnv,
  })
  run(
    process.execPath,
    [cliPath, "init", "--non-interactive", "--typescript", "typescript", "--editor", "zed"],
    { cwd: effectWorkspacePackage, env: effectEnv }
  )
  const ancestorEffectCli = "../../node_modules/@effect/tsgo/dist/effect-tsgo.cjs"
  assertFileContains(
    join(effectWorkspacePackage, ".zed", "settings.json"),
    JSON.stringify(ancestorEffectCli)
  )
  assertIncludes(
    run(
      process.execPath,
      [ancestorEffectCli, "tsc", "--listFilesOnly", "--project", "../../tsconfig.json"],
      { cwd: effectWorkspacePackage, env: effectEnv }
    ),
    join(effectFixture, "index.ts")
  )
  rmSync(sdkDirectory, { force: true, recursive: true })
  assertIncludes(
    runExpectingFailure(process.execPath, [cliPath, "doctor"], {
      cwd: effectFixture,
      env: effectEnv,
    }).output,
    "The Effect editor SDK needs preparation"
  )
  run(
    process.execPath,
    [cliPath, "init", "--non-interactive", "--script", "check", "--editor", "vscode"],
    {
      cwd: effectFixture,
      env: effectEnv,
    }
  )
  run(process.execPath, [cliPath, "doctor"], { cwd: effectFixture, env: effectEnv })

  if (
    readFileSync(typescriptResolver, "utf8") !== originalResolver
    || createHash("sha256").update(readFileSync(originalCompiler)).digest("hex")
      !== originalCompilerHash
  ) {
    throw new Error("Effect editor setup changed the installed TypeScript package")
  }

  const initArgs = [
    cliPath,
    "init",
    "--non-interactive",
    "--script",
    "check",
    "--script",
    "analyze",
    "--preset",
    "architecture",
    "--typescript",
    "typescript",
    "--agents",
    "--github-actions",
  ]

  console.info("Running `adamantite init` against the fixture project...")
  run(process.execPath, initArgs, { cwd: fixture })

  assertFileContains(join(fixture, "package.json"), '"adamantite": "file:')

  assertFileContains(join(fixture, "oxlint.config.ts"), "adamantite/lint")
  assertFileContains(join(fixture, "oxlint.config.ts"), "adamantite/lint/architecture")
  assertFileContains(join(fixture, "oxfmt.config.ts"), "adamantite/format")
  assertFileContains(join(fixture, "knip.config.ts"), "adamantite/analyze")
  assertFileContains(join(fixture, "tsconfig.json"), "adamantite/typescript")
  assertFileContains(join(fixture, "AGENTS.md"), "<!-- ADAMANTITE:START -->")
  assertFileContains(join(fixture, ".github", "workflows", "adamantite.yml"), "runs-on")
  assertFileContains(join(fixture, "package.json"), '"check": "adamantite check"')
  assertFileContains(join(fixture, "package.json"), '"analyze": "adamantite analyze"')
  assertFileContains(join(fixture, "package.json"), '"test": "node --test"')

  console.info("Running `adamantite init` again, which must leave every file unchanged...")
  const initialized = readFileSync(join(fixture, "package.json"), "utf8")
  const again = spawn(process.execPath, initArgs, { cwd: fixture })

  if (readFileSync(join(fixture, "package.json"), "utf8") !== initialized) {
    throw new Error("Expected a second `adamantite init` to leave package.json byte-identical")
  }

  for (const line of again.stdout.split("\n").filter((text) => /^[✔●] `/u.test(text))) {
    if (!line.endsWith("is up to date.") && !line.endsWith("already records this setup.")) {
      throw new Error(`Expected a second \`adamantite init\` to change nothing, received: ${line}`)
    }
  }

  console.info("Running `adamantite init --json` and `adamantite doctor --json`...")

  for (const args of [
    ["init", "--json", ...initArgs.slice(3)],
    ["doctor", "--json"],
  ]) {
    Schema.decodeSync(JsonDocument)(run(process.execPath, [cliPath, ...args], { cwd: fixture }))
  }

  console.info("Checking the public and private imports of the installed package...")
  const privateImports = await verifyPackageExports(fixture)

  for (const specifier of [
    "adamantite/lint/core",
    "adamantite/lint/plugins/shared/options",
    "adamantite/lint/plugins/adamantite/rules/layers",
    "adamantite/rules/load",
  ]) {
    if (!privateImports.includes(specifier)) {
      throw new Error(`Expected the private import check to cover ${specifier}`)
    }
  }

  // Package scripts run with `node_modules/.bin` on `PATH`.
  const fixtureEnv = {
    ...process.env,
    PATH: `${join(fixture, "node_modules", ".bin")}${delimiter}${process.env.PATH ?? ""}`,
  }

  console.info("Running `adamantite rule add` and temporary RuleTester verification...")
  addRuleAndVerify(fixture, fixtureEnv)

  console.info("Type-checking a custom rule without `@oxlint/plugins` installed...")

  if (existsSync(join(fixture, "node_modules", "@oxlint", "plugins"))) {
    throw new Error("Expected the package to install without `@oxlint/plugins`")
  }

  const ruleTypesProbe = join(fixture, "rule-types-probe.mts")
  writeFileSync(
    ruleTypesProbe,
    [
      'import { type Context, type ESTree, defineRule } from "adamantite/rules/plugin"',
      "",
      "export default defineRule({",
      "  create(context: Context) {",
      "    return {",
      "      DebuggerStatement(node: ESTree.DebuggerStatement) {",
      '        context.report({ message: "Remove the debugger statement.", node })',
      "      },",
      "    }",
      "  },",
      "})",
      "",
      "// @ts-expect-error - A rule must supply create or createOnce.",
      'defineRule({ meta: { type: "problem" } })',
      "",
    ].join("\n")
  )

  try {
    run(
      "tsc",
      [
        "--ignoreConfig",
        "--noEmit",
        "--strict",
        "--module",
        "nodenext",
        "--target",
        "esnext",
        ruleTypesProbe,
      ],
      { cwd: fixture, env: fixtureEnv }
    )
  } finally {
    rmSync(ruleTypesProbe)
  }

  const guide = join(fixture, "src", "guide.mdx")
  const home = join(fixture, "src", "home.astro")
  writeFileSync(guide, "#   Guide\n")
  writeFileSync(home, "<p  class='greeting'>Hello</p>\n")

  for (const command of ["fix", "check", "analyze"]) {
    console.info(`Running \`adamantite ${command}\` with the real tool binaries...`)
    run(process.execPath, [cliPath, command], { cwd: fixture, env: fixtureEnv })
  }

  assertFileContains(guide, "# Guide")
  assertFileContains(home, '<p class="greeting">Hello</p>')

  // With `NODE_DEBUG_NATIVE=COMPILE_CACHE`, Node.js logs each module that it reads or writes for the
  // compile cache, and `NODE_DISABLE_COMPILE_CACHE` turns the cache off.
  console.info("Checking that Oxlint gets the compile cache of the CLI...")
  const userCache = mkdtempSync(join(tmpdir(), "adamantite-smoke-compile-cache-"))

  // Windows reads variable names in any case.
  const cacheFreeEnv = Object.fromEntries(
    Object.entries(fixtureEnv).filter(
      ([name]) => !["NODE_COMPILE_CACHE", "NODE_DISABLE_COMPILE_CACHE"].includes(name.toUpperCase())
    )
  )

  try {
    for (const { cacheFolder, env } of [
      { cacheFolder: join(tmpdir(), "node-compile-cache"), env: {} },
      { cacheFolder: userCache, env: { NODE_COMPILE_CACHE: userCache } },
      { cacheFolder: undefined, env: { NODE_DISABLE_COMPILE_CACHE: "1" } },
    ]) {
      const result = spawn(process.execPath, [cliPath, "check", "--only", "lint"], {
        cwd: fixture,
        env: { ...cacheFreeEnv, ...env, NODE_DEBUG_NATIVE: "COMPILE_CACHE" },
      })

      if (result.status !== 0) {
        throw new Error(`Command failed: ${result.description}\n${result.output}`)
      }

      // The log names a module by its URL and the cache folder by its path, which has backslashes
      // on Windows, so the comparison uses forward slashes.
      const oxlintCacheLines = result.output
        .split("\n")
        .map((line) => line.replaceAll("\\", "/"))
        .filter(
          (line) => line.startsWith("[compile cache]") && line.includes("/oxlint/dist/cli.js")
        )

      const usesFolder =
        cacheFolder !== undefined
        && oxlintCacheLines.some((line) =>
          line.includes(`reading cache from ${cacheFolder.replaceAll("\\", "/")}`)
        )

      if (cacheFolder === undefined ? oxlintCacheLines.length > 0 : !usesFolder) {
        throw new Error(
          `Expected Oxlint to use the compile cache folder ${String(cacheFolder)} with ${JSON.stringify(env)}, received:\n${result.output}`
        )
      }
    }
  } finally {
    rmSync(userCache, { force: true, recursive: true })
  }

  // Outside Windows, the Oxlint launch sets no backend variable, so Oxlint finds the `tsrs-lint`
  // launcher of tsrs by itself.
  console.info("Checking the type resets of the installed TypeScript preset...")
  const resetProbe = join(fixture, "src", "reset-probe.ts")
  writeFileSync(resetProbe, 'export const value: { a: number } = JSON.parse("{}")\n')

  // A shell with an old tsgolint setup passes `OXLINT_TSGOLINT_PATH`.
  const staleBackendEnv = { ...fixtureEnv, OXLINT_TSGOLINT_PATH: join(fixture, "missing-tsgolint") }

  for (const [command, args, env] of [
    ["tsc", ["--noEmit", "--project", "tsconfig.json"], fixtureEnv],
    [process.execPath, [cliPath, "check", "--only", "lint"], staleBackendEnv],
  ] as const) {
    assertIncludes(
      runExpectingFailure(command, [...args], { cwd: fixture, env }).output,
      "Type 'unknown' is not assignable to type '{ a: number; }'"
    )
  }

  rmSync(resetProbe)

  console.info("Checking that Doctor reports the type resets in a library...")
  const fixtureManifest = readFileSync(join(fixture, "package.json"), "utf8")

  const libraryManifest = JSON.stringify({
    ...JSON.parse(fixtureManifest),
    private: false,
    types: "./dist/index.d.ts",
  })

  writeFileSync(join(fixture, "package.json"), libraryManifest)
  assertIncludes(
    runExpectingFailure(process.execPath, [cliPath, "doctor"], { cwd: fixture, env: fixtureEnv })
      .output,
    "Type resets in a library"
  )
  writeFileSync(join(fixture, "package.json"), fixtureManifest)

  const pnpmVersion = run("pnpm", ["--version"], { cwd: repoRoot }).trim()

  writeFileSync(
    join(monorepoFixture, "package.json"),
    JSON.stringify(
      {
        name: "adamantite-smoke-monorepo",
        packageManager: `pnpm@${pnpmVersion}`,
        private: true,
        version: "0.0.0",
      },
      null,
      2
    )
  )
  writeFileSync(join(monorepoFixture, "pnpm-workspace.yaml"), 'packages:\n  - "packages/*"\n')
  writeWorkspacePackage(monorepoFixture, "first", "7.0.0")
  writeWorkspacePackage(monorepoFixture, "second", "6.0.0")

  run("pnpm", ["add", "--save-dev", "--workspace-root", join(packDirectory, tarball)], {
    cwd: monorepoFixture,
  })

  console.info("Running `adamantite init` against the monorepo fixture...")
  run(
    process.execPath,
    [cliPath, "init", "--non-interactive", "--script", "check", "--script", "analyze"],
    { cwd: monorepoFixture }
  )
  assertFileContains(join(monorepoFixture, "package.json"), '"sherif"')
  assertFileContains(join(monorepoFixture, "package.json"), '"adamantite": "file:')

  const monorepoEnv = {
    ...process.env,
    PATH: `${join(monorepoFixture, "node_modules", ".bin")}${delimiter}${process.env.PATH ?? ""}`,
  }

  // Sherif would fail on the version mismatch if --only unused ran both stages.
  console.info("Running `adamantite analyze --only unused` in the monorepo fixture...")

  run(process.execPath, [cliPath, "analyze", "--only", "unused"], {
    cwd: monorepoFixture,
    env: monorepoEnv,
  })

  const unusedFile = join(monorepoFixture, "packages", "first", "src", "unused.ts")
  writeFileSync(unusedFile, "export const unused = true\n")

  console.info("Running `adamantite analyze` against the version mismatch...")

  const analysis = runExpectingFailure(process.execPath, [cliPath, "analyze"], {
    cwd: monorepoFixture,
    env: monorepoEnv,
  })

  if (analysis.status !== 1) {
    throw new Error(`Expected \`analyze\` to exit 1, received ${analysis.status}`)
  }

  assertIncludes(analysis.output, "multiple-dependency-versions")
  assertIncludes(analysis.output, "unused.ts")

  console.info("Running `adamantite analyze --only monorepo --fix`...")

  run(
    process.execPath,
    [
      cliPath,
      "analyze",
      "--only",
      "monorepo",
      "--fix",
      "--",
      "--select",
      "highest",
      "--no-install",
    ],
    { cwd: monorepoFixture, env: withoutCiVariables(monorepoEnv) }
  )

  // Knip runs with --allow-remove-files when fixing. Only Sherif should have run.
  assertFileContains(unusedFile, "export const unused = true")
  rmSync(unusedFile)
  assertFileContains(join(monorepoFixture, "packages", "second", "package.json"), '"7.0.0"')

  console.info(
    "Running `adamantite rule add` and temporary RuleTester verification in the monorepo..."
  )
  addRuleAndVerify(monorepoFixture, monorepoEnv)

  // Node.js loads `./rules.js`, not the `rules.ts` beside it.
  const lintPackage = join(monorepoFixture, "packages", "lint")

  mkdirSync(join(lintPackage, "rules"), { recursive: true })
  writeFileSync(
    join(lintPackage, "package.json"),
    JSON.stringify(
      {
        exports: { "./config": "./config.ts" },
        name: "@adamantite-smoke/lint",
        private: true,
        type: "module",
        version: "0.0.0",
      },
      null,
      2
    )
  )
  writeFileSync(join(lintPackage, "config.ts"), 'export { default } from "./rules.js"\n')
  writeFileSync(
    join(lintPackage, "rules.js"),
    'import custom from "adamantite/rules"\n\nexport default custom({ dir: "rules", name: "smoke" })\n'
  )
  writeFileSync(
    join(lintPackage, "rules.ts"),
    'import custom from "adamantite/rules"\n\nexport default custom({ dir: "source-rules", name: "smoke" })\n'
  )
  writeFileSync(
    join(lintPackage, "rules", "no-enum.ts"),
    'import { defineRule } from "adamantite/rules/plugin"\n\nenum Kind { A }\n\nexport default defineRule({ create: () => ({}), meta: { kind: Kind.A } })\n'
  )
  run("pnpm", ["add", "--save-dev", "--workspace-root", "@adamantite-smoke/lint@workspace:*"], {
    cwd: monorepoFixture,
  })
  writeFileSync(
    join(monorepoFixture, "oxlint.config.ts"),
    'import { defineConfig } from "oxlint"\nimport core from "adamantite/lint"\nimport smoke from "@adamantite-smoke/lint/config"\n\nexport default defineConfig({ extends: [core, smoke] })\n'
  )

  console.info("Running `adamantite doctor` against a config that imports a workspace package...")

  const doctorOutput = spawn(process.execPath, [cliPath, "doctor"], {
    cwd: monorepoFixture,
    env: monorepoEnv,
  }).output

  assertIncludes(doctorOutput, "packages/lint/rules/no-enum.ts")

  if (doctorOutput.includes("Doctor cannot resolve")) {
    throw new Error(`Expected Doctor to resolve the workspace import, received:\n${doctorOutput}`)
  }

  // Oxfmt formats Astro files natively and loads the Svelte compiler from the project.
  // Pin both frameworks to releases old enough for pnpm's one-day minimum release age.
  console.info("Running `adamantite fix` on Astro and Svelte files in a pnpm project...")
  writeFileSync(
    join(pluginFixture, "package.json"),
    JSON.stringify({
      name: "adamantite-smoke-plugin-languages",
      packageManager: `pnpm@${pnpmVersion}`,
      private: true,
      type: "module",
      version: "0.0.0",
    })
  )
  run("pnpm", ["add", "--save-dev", join(packDirectory, tarball), "astro@7.5.1", "svelte@5.61.0"], {
    cwd: pluginFixture,
  })
  run(process.execPath, [cliPath, "init", "--non-interactive", "--script", "check"], {
    cwd: pluginFixture,
  })

  const astroPage = join(pluginFixture, "src", "pages", "index.astro")
  const sveltePage = join(pluginFixture, "src", "counter.svelte")
  mkdirSync(dirname(astroPage), { recursive: true })
  writeFileSync(astroPage, "---\nconst greeting = 'hello';\n---\n<p>{greeting}</p>\n")
  writeFileSync(
    sveltePage,
    "<script lang=\"ts\">\n  const count = 'one';\n</script>\n<p>{count}</p>\n"
  )

  const pluginEnv = {
    ...process.env,
    PATH: `${join(pluginFixture, "node_modules", ".bin")}${delimiter}${process.env.PATH ?? ""}`,
  }

  run(process.execPath, [cliPath, "fix"], { cwd: pluginFixture, env: pluginEnv })
  assertFileContains(astroPage, 'const greeting = "hello"\n---\n\n<p>{greeting}</p>')
  assertFileContains(
    sveltePage,
    '<script lang="ts">\n  const count = "one"\n</script>\n\n<p>{count}</p>'
  )
  run(process.execPath, [cliPath, "check", "--only", "format"], {
    cwd: pluginFixture,
    env: pluginEnv,
  })

  const pluginDoctor = spawn(process.execPath, [cliPath, "doctor"], {
    cwd: pluginFixture,
    env: pluginEnv,
  }).output

  if (pluginDoctor.includes("Oxfmt cannot format")) {
    throw new Error(`Expected Oxfmt to load the plugin packages, received:\n${pluginDoctor}`)
  }

  console.info("Smoke test passed: init output is accepted by the pinned tool versions.")
} catch (error) {
  console.info(
    `Fixtures kept for debugging at: ${fixture}, ${monorepoFixture}, ${effectFixture}, and ${pluginFixture}`
  )
  throw error
} finally {
  rmSync(packDirectory, { force: true, recursive: true })
}

rmSync(fixture, { force: true, recursive: true })

rmSync(monorepoFixture, { force: true, recursive: true })

rmSync(effectFixture, { force: true, recursive: true })

rmSync(pluginFixture, { force: true, recursive: true })
