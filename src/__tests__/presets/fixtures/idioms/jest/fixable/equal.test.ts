import { describe, expect, it } from "@jest/globals"

describe("calculator", () => {
  it("adds two values", () => {
    expect(1 + 2).toStrictEqual(3)
  })

  it("adds each pair", () => {
    expect([1 + 2, 3 + 4]).toEqual([3, 7])
  })
})
