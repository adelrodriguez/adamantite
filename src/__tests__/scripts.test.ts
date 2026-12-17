import { describe, expect, it } from "@effect/vitest"
import packageJson from "../../package.json" with { type: "json" }

const scriptsThatRunTheCli = Object.entries(packageJson.scripts).filter(([, command]) =>
  command.includes("node bin/adamantite")
)

describe("package scripts", () => {
  it("run the built CLI in check and fix", () => {
    expect(scriptsThatRunTheCli.map(([name]) => name)).toStrictEqual(["check", "fix"])
  })

  it.each(scriptsThatRunTheCli)("build the CLI before %s runs it", (_name, command) => {
    expect(command).toMatch(/^pnpm run build && /)
  })
})
