---
"adamantite": patch
---

Read YAML string tags in pnpm catalogs with Effect 4.2.1

Doctor now reads `oxfmt: !!str 0.70` in `pnpm-workspace.yaml` as the version `0.70`. Earlier versions included the `!!str` tag in the version.
