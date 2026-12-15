import type { FormatConfig } from "oxfmt"
import type { PresetIdentity } from "./identity.ts"

const config: FormatConfig & Required<Pick<FormatConfig, "printWidth">> = {
  [Symbol.for("adamantite.preset")]: { module: "adamantite/format" } satisfies PresetIdentity,
  arrowParens: "always",
  astro: true,
  bracketSameLine: false,
  bracketSpacing: true,
  embeddedLanguageFormatting: "auto",
  endOfLine: "lf",
  experimentalOperatorPosition: "start",
  htmlWhitespaceSensitivity: "css",
  insertFinalNewline: true,
  jsdoc: {
    addDefaultToDescription: true,
    bracketSpacing: false,
    capitalizeDescriptions: true,
    commentLineStrategy: "multiline",
    descriptionTag: false,
    descriptionWithDot: false,
    keepUnparsableExampleIndent: false,
    lineWrappingStyle: "greedy",
    preferCodeFences: false,
    separateReturnsFromParam: true,
  },
  jsxSingleQuote: false,
  objectWrap: "preserve",
  // Oxfmt loads both framework compilers for every MDX file, even one with no code blocks.
  // Standalone Astro files use the native formatter: https://github.com/oxc-project/oxc/pull/31008
  overrides: [{ files: ["**/*.mdx"], options: { astro: false, svelte: false } }],
  printWidth: 100,
  quoteProps: "as-needed",
  semi: false,
  singleAttributePerLine: false,
  singleQuote: false,
  sortImports: {
    groups: [
      ["value-builtin", "type-import"],
      ["value-external"],
      ["type-internal"],
      ["value-internal"],
      ["type-subpath"],
      ["value-subpath"],
      ["type-parent", "type-sibling", "type-index"],
      ["value-parent", "value-sibling", "value-index"],
      ["unknown"],
    ],
    ignoreCase: true,
    newlinesBetween: false,
    order: "asc",
    partitionByComment: true,
    partitionByNewline: true,
    sortSideEffects: false,
  },
  sortPackageJson: {
    sortScripts: true,
  },
  sortTailwindcss: {
    attributes: ["className", "class"],
    functions: ["clsx", "cn", "cva", "tw", "twMerge"],
    preserveDuplicates: false,
    preserveWhitespace: false,
  },
  svelte: true,
  tabWidth: 2,
  trailingComma: "es5",
  useTabs: false,
}

export default config
