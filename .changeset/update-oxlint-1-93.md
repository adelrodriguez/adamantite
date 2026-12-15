---
"adamantite": minor
---

Format Astro files natively with Oxfmt 0.83 and update Knip to 6.56.0

Run `adamantite update` to install Oxfmt 0.83.0 and Knip 6.56.0 and to switch Zed's Astro formatter from Prettier to Oxfmt. The format preset and the Zed and VS Code settings enable both Astro and Svelte.

- Oxfmt formats `.astro` files without a separate compiler, including in Astro 5 and 6 projects. Doctor checks for `@astrojs/compiler-rs` only with older versions of Oxfmt.
- For `.svelte` files, install Svelte 5 or later. Doctor reports a missing or incompatible compiler.
- MDX files work without either compiler. If you set `overrides` in `oxfmt.config.ts`, keep the preset's entries first with `...(format.overrides ?? [])`. To format Astro or Svelte code blocks in MDX, install `@astrojs/compiler-rs` or Svelte 5, then append an override for `**/*.mdx` with `astro: true` or `svelte: true` in its `options`.
- Review the formatting of `.vue` files after the first `adamantite fix`. Oxfmt now uses its [native Vue formatter](https://github.com/oxc-project/oxc/issues/28848).

Adamantite's only runtime dependency is now `oxc-resolver` 11.25.0. Adamantite no longer installs `@clack/prompts`, `jsonc-parser`, `nypm`, `oxc-parser`, `@oxlint/plugins`, or `@effect/platform-node-shared`. Effect parses project files, so a JSON error gives one line and column, such as `Invalid JSONC at line 3, column 3`. A `__proto__` key is an ordinary property.
