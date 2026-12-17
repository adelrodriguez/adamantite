import { describe, expect, it } from "@effect/vitest"
import { classify, listSkipped, parseTestRun, selectCompatiblePackages } from "../test-latest.ts"

const PASSED = JSON.stringify({
  modules: [{ errors: [], id: "a.test.ts", state: "passed" }],
  tests: [
    { errors: [], id: "a.test.ts > runs", module: "a.test.ts", state: "passed" },
    { errors: [], id: "a.test.ts > skips", module: "a.test.ts", state: "skipped" },
  ],
})

const UNKNOWN_STATE = JSON.stringify({
  modules: [{ errors: [], id: "a.test.ts", state: "passed" }],
  tests: [{ errors: [], id: "a.test.ts > runs", module: "a.test.ts", state: "running" }],
})

const CANDIDATE = { "@oxlint/plugins": "1.98.0", oxlint: "1.98.0", tsrs: "7.1.0-rc.5" }

describe("the weekly check with the native builds of @effect/tsgo", () => {
  it("retry the missing builds at their newest supported versions and keep the Oxlint packages together", () => {
    expect(
      selectCompatiblePackages(CANDIDATE, {
        oxlint: ["1.97.0", "1.96.0"],
        tsrs: ["7.1.0-rc.3", "7.1.0-rc.1", "7.1.0-beta.tsrs7"],
      })
    ).toStrictEqual(["oxlint@1.97.0", "@oxlint/plugins@1.97.0", "tsrs@7.1.0-rc.3"])
  })

  it("keep a supported Oxlint when only the tsrs build is missing", () => {
    expect(
      selectCompatiblePackages(CANDIDATE, { oxlint: ["1.98.0"], tsrs: ["7.1.0-rc.3"] })
    ).toStrictEqual(["tsrs@7.1.0-rc.3"])
  })

  it.each([
    { oxlint: ["1.98.0"], tsrs: ["7.1.0-rc.5"] },
    { oxlint: ["1.97.0"], tsrs: [] },
  ])("avoid a retry when both builds exist or one tool has no build", (builds) => {
    expect(selectCompatiblePackages(CANDIDATE, builds)).toStrictEqual([])
  })
})

describe("the results of a latest-versions run", () => {
  it("keep the compatibility check red when only the run with matching builds passes", () => {
    const failed = JSON.stringify({
      modules: [{ errors: [], id: "a.test.ts", state: "failed" }],
      tests: [
        {
          errors: ["Missing builds"],
          id: "a.test.ts > runs",
          module: "a.test.ts",
          state: "failed",
        },
        { errors: [], id: "a.test.ts > skips", module: "a.test.ts", state: "passed" },
      ],
    })

    const result = classify({
      baseline: parseTestRun("baseline.results.json", PASSED),
      baselinePassed: true,
      candidate: parseTestRun("candidate.results.json", failed),
      candidatePassed: false,
      compatible: "pass",
      updated: true,
    })

    expect(result.outcome).toBe("unsupported-build")
    expect(result.failures[0]?.diagnostic).toBe("Missing builds")
  })

  it("report a candidate state that the schema does not know as an unreadable process failure", () => {
    const classification = classify({
      baseline: parseTestRun("baseline.results.json", PASSED),
      baselinePassed: true,
      candidate: parseTestRun("candidate.results.json", UNKNOWN_STATE),
      candidatePassed: true,
      updated: true,
    })

    expect(classification.outcome).toBe("process-failure")
    expect(classification.failures).toHaveLength(1)
    expect(classification.failures[0]).toMatchObject({
      id: "candidate.results.json",
      status: "unreadable",
    })
    expect(classification.failures[0]?.diagnostic).toContain('["tests"][0]["state"]')
  })

  it("list no skipped test when one run is unreadable", () => {
    expect(
      listSkipped(
        parseTestRun("baseline.results.json", PASSED),
        parseTestRun("candidate.results.json", UNKNOWN_STATE)
      )
    ).toStrictEqual([])
  })

  it("list a test that both runs skip", () => {
    expect(
      listSkipped(
        parseTestRun("baseline.results.json", PASSED),
        parseTestRun("candidate.results.json", PASSED)
      )
    ).toStrictEqual(["a.test.ts > skips"])
  })
})
