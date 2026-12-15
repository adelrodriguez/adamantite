import type { FormatConfig } from "oxfmt"
import * as Effect from "effect/Effect"
import * as Option from "effect/Option"
import * as Result from "effect/Result"
import * as SemVer from "effect/SemVer"
import * as SemVerRange from "effect/SemVerRange"
import type { Finding } from "#lib/integrations/base.ts"
import * as Project from "#lib/project/index.ts"
import { resolvePackageDirectory } from "#lib/project/module-resolver.ts"
import { readPackageJson } from "#lib/project/package-json.ts"

// Older Oxfmt versions need a plugin even for standalone Astro files.
interface PluginLanguage {
  readonly editors: { readonly vscode: string; readonly zed: string }
  readonly framework: string
  readonly name: string
  readonly nativeSince?: SemVer.SemVer
  readonly option: keyof FormatConfig
  // The installed Oxfmt names the versions of this package that it supports as an optional peer
  // dependency.
  readonly requires: string
  readonly upgrade: string
}

export const pluginLanguages = [
  {
    editors: { vscode: "astro", zed: "Astro" },
    framework: "astro",
    name: "Astro",
    nativeSince: SemVer.parseUnsafe("0.83.0"),
    option: "astro",
    requires: "@astrojs/compiler-rs",
    upgrade:
      "Update `astro` to 7.0.0 or later, which depends on `@astrojs/compiler-rs`. If the package manager does not make dependencies of dependencies available to Oxfmt, add `@astrojs/compiler-rs` as a devDependency.",
  },
  {
    editors: { vscode: "svelte", zed: "Svelte" },
    framework: "svelte",
    name: "Svelte",
    option: "svelte",
    requires: "svelte",
    upgrade: "Update `svelte` to 5.0.0 or later.",
  },
] as const satisfies readonly PluginLanguage[]

export const assessPluginLanguages = Effect.fn("assessPluginLanguages")(function* ({
  packageJson,
}: Project.Snapshot) {
  const cwd = yield* Project.Directory
  const oxfmt = yield* resolvePackageDirectory(cwd, "oxfmt")

  if (Option.isNone(oxfmt)) {
    return [] satisfies readonly Finding[]
  }

  const { peerDependencies = {}, version: oxfmtVersion = "" } = yield* readPackageJson(oxfmt.value)
  const formatterVersion = SemVer.parse(oxfmtVersion)

  const findings = yield* Effect.forEach(
    pluginLanguages,
    (language) =>
      Effect.gen(function* () {
        // Since 0.83 only Astro fences inside MDX use the optional compiler.
        if (
          "nativeSince" in language
          && Result.isSuccess(formatterVersion)
          && SemVer.isGreaterThanOrEqualTo(formatterVersion.success, language.nativeSince)
        ) {
          return []
        }

        const declared =
          packageJson.devDependencies?.[language.framework]
          ?? packageJson.dependencies?.[language.framework]

        const range = peerDependencies[language.requires]

        if (declared === undefined || range === undefined) {
          return []
        }

        // Oxfmt imports the package from its own package folder.
        const installed = yield* resolvePackageDirectory(oxfmt.value, language.requires)

        const installedVersion = Option.isSome(installed)
          ? (yield* readPackageJson(installed.value)).version
          : undefined

        const supported =
          installedVersion !== undefined
          && Result.all([SemVerRange.parse(range), SemVer.parse(installedVersion)]).pipe(
            Result.map(([supportedRange, version]) => SemVerRange.matches(supportedRange, version)),
            Result.getOrElse(() => false)
          )

        if (supported) {
          return []
        }

        const state =
          installedVersion === undefined
            ? `\`${language.requires}\` is not installed`
            : `\`${language.requires}\` ${installedVersion} is installed`

        return [
          {
            currentState: `\`package.json\` declares \`${language.framework}\` as \`${declared}\`, but ${state}. Oxfmt ${oxfmtVersion} formats ${language.name} files only with \`${language.requires}\` ${range}, so it fails on each of them.`,
            goal: [`Make \`${language.requires}\` ${range} available to Oxfmt.`, language.upgrade],
            id: `unavailable-${language.option}-plugin`,
            integration: "oxfmt",
            notes: ["Verification: run `adamantite check --only format` after the repair."],
            title: `Oxfmt cannot format ${language.name} files`,
          } satisfies Finding,
        ]
      }),
    // `Effect.forEach` keeps the findings in list order under concurrency.
    { concurrency: "unbounded" }
  )

  return findings.flat()
})
