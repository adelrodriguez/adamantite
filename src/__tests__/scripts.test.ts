import { spawnSync } from "node:child_process"
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { describe, expect, it, onTestFinished } from "@effect/vitest"
import packageJson from "../../package.json" with { type: "json" }

const BUILD_INPUTS = [
  "package.json",
  "pnpm-lock.yaml",
  "presets/lint/core.ts",
  "skills/adamantite/SKILL.md",
  "src/cli.ts",
  "tsconfig.json",
  "tsdown.config.ts",
]

const SOURCES = new Date("2026-01-01T00:00:00Z")
const BUILD = new Date("2026-01-02T00:00:00Z")
const EDIT = new Date("2026-01-03T00:00:00Z")

// The stub records each build in `builds.log`, and writes `dist/index.js` as a build does.
const PNPM_STUB = [
  "#!/bin/sh",
  'echo "$*" >> builds.log',
  'if [ -n "$FAIL_BUILD" ]; then exit 1; fi',
  "mkdir -p dist && touch dist/index.js",
  "",
].join("\n")

function writeFile(dir: string, file: string, time: Date) {
  mkdirSync(dirname(join(dir, file)), { recursive: true })
  writeFileSync(join(dir, file), "")
  utimesSync(join(dir, file), time, time)
}

function writeProject() {
  const dir = mkdtempSync(join(tmpdir(), "adamantite-build-stale-"))

  onTestFinished(() => {
    rmSync(dir, { force: true, recursive: true })
  })

  for (const file of BUILD_INPUTS) {
    writeFile(dir, file, SOURCES)
  }

  writeFile(dir, "src/__tests__/cli.test.ts", SOURCES)

  for (const folder of [
    "presets/lint",
    "presets",
    "skills/adamantite",
    "skills",
    "src",
    "src/__tests__",
  ]) {
    utimesSync(join(dir, folder), SOURCES, SOURCES)
  }

  writeFile(dir, "bin/pnpm", SOURCES)
  writeFileSync(join(dir, "bin/pnpm"), PNPM_STUB)
  chmodSync(join(dir, "bin/pnpm"), 0o755)

  return dir
}

function writeBuild(dir: string) {
  writeFile(dir, "dist/index.js", BUILD)
}

function buildStale(dir: string, env: Readonly<Record<string, string>> = {}) {
  const result = spawnSync("sh", ["-c", packageJson.scripts["build:stale"]], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, ...env, PATH: `${join(dir, "bin")}:${process.env["PATH"]}` },
  })

  if (result.error) {
    throw result.error
  }

  const log = join(dir, "builds.log")

  return {
    builds: existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : [],
    status: result.status,
  }
}

describe("package scripts", () => {
  it.each(["check", "fix"] as const)("build a stale CLI before %s runs it", (script) => {
    expect(packageJson.scripts[script]).toBe(
      `pnpm run build:stale && node bin/adamantite ${script}`
    )
  })

  it("build when dist has no build", () => {
    const dir = writeProject()
    expect(buildStale(dir)).toStrictEqual({ builds: ["run build"], status: 0 })
  })

  it("skip the build when no build input changed after the last build", () => {
    const dir = writeProject()
    writeBuild(dir)

    expect(buildStale(dir)).toStrictEqual({ builds: [], status: 0 })
  })

  it.each(BUILD_INPUTS)("build after an edit to %s", (file) => {
    const dir = writeProject()
    writeBuild(dir)
    utimesSync(join(dir, file), EDIT, EDIT)

    expect(buildStale(dir)).toStrictEqual({ builds: ["run build"], status: 0 })
  })

  it("build after a source file is deleted", () => {
    const dir = writeProject()
    writeBuild(dir)
    rmSync(join(dir, "src/cli.ts"))

    expect(buildStale(dir)).toStrictEqual({ builds: ["run build"], status: 0 })
  })

  it("skip the build after an edit to a test only", () => {
    const dir = writeProject()
    writeBuild(dir)
    writeFile(dir, "src/__tests__/cli.test.ts", EDIT)
    utimesSync(join(dir, "src/__tests__"), EDIT, EDIT)

    expect(buildStale(dir)).toStrictEqual({ builds: [], status: 0 })
  })

  it("fail when the build fails", () => {
    const dir = writeProject()
    writeBuild(dir)
    utimesSync(join(dir, "src/cli.ts"), EDIT, EDIT)

    expect(buildStale(dir, { FAIL_BUILD: "1" })).toStrictEqual({
      builds: ["run build"],
      status: 1,
    })
  })
})
