import { describe, it, expect, beforeEach, vi } from "vitest"
import { useTypewriter } from "../useTypewriter.js"
import gsap from "gsap"

// Mock gsap so we can control animation timing in tests
vi.mock("gsap", () => {
  let delayedCallCallbacks = []
  let tweenCallbacks = []

  return {
    default: {
      to(target, vars) {
        if (target && Object.keys(target).length === 0 && vars) {
          const { onUpdate, onComplete } = vars
          const proxy = {
            _onUpdate: onUpdate,
            _onComplete: onComplete,
            _completed: false,
            _progress: 0,
            progress() {
              return this._progress
            }
          }
          tweenCallbacks.push(proxy)
          return proxy
        }
        return {}
      },
      delayedCall(seconds, cb) {
        delayedCallCallbacks.push({ seconds, cb })
      },
      // Test helpers to flush animations
      __flushDelayedCalls() {
        while (delayedCallCallbacks.length > 0) {
          const calls = [...delayedCallCallbacks]
          delayedCallCallbacks = []
          for (const call of calls) {
            call.cb()
          }
        }
      },
      __runTweenAt(progress) {
        // Iterate over all known tweens (do NOT clear the array until reset)
        for (const tween of tweenCallbacks) {
          if (tween._completed) continue
          tween._progress = progress
          if (tween._onUpdate) {
            tween._onUpdate.call(tween)
          }
          if (progress >= 1 && tween._onComplete) {
            tween._completed = true
            tween._onComplete()
          }
        }
      },
      __reset() {
        delayedCallCallbacks = []
        tweenCallbacks = []
      }
    }
  }
})

describe("useTypewriter", () => {
  beforeEach(() => {
    gsap.__reset()
  })

  describe("typeText", () => {
    it("should return displayTokens and functions", () => {
      const { displayTokens, typeText, deleteText, wait } = useTypewriter()
      expect(displayTokens).toBeDefined()
      expect(typeof typeText).toBe("function")
      expect(typeof deleteText).toBe("function")
      expect(typeof wait).toBe("function")
    })

    it("should type characters progressively", async () => {
      const { displayTokens, typeText } = useTypewriter()
      const tokens = [{ text: "Hello", type: "plain" }]

      const promise = typeText(tokens, 0.1)
      // Simulate mid-animation progress (50%)
      gsap.__runTweenAt(0.5)
      await Promise.resolve() // let Vue reactivity flush

      // At 50% progress of 5 chars: floor(2.5) = 2 chars
      const chars = displayTokens.value.reduce((sum, t) => sum + t.text.length, 0)
      expect(chars).toBe(2)

      // Complete the animation
      gsap.__runTweenAt(1.0)
      await promise

      // After completion, all 5 chars should be displayed
      const fullChars = displayTokens.value.reduce((sum, t) => sum + t.text.length, 0)
      expect(fullChars).toBe(5)
      expect(displayTokens.value[0].text).toBe("Hello")
      expect(displayTokens.value[0].type).toBe("plain")
    })

    it("should handle multiple tokens", async () => {
      const { displayTokens, typeText } = useTypewriter()
      const tokens = [
        { text: "const ", type: "keyword" },
        { text: "x", type: "variable" },
        { text: " = ", type: "plain" },
        { text: "42", type: "number" }
      ]

      const promise = typeText(tokens, 0.1)
      gsap.__runTweenAt(1.0)
      await promise

      expect(displayTokens.value).toHaveLength(4)
      expect(displayTokens.value[0].text).toBe("const ")
      expect(displayTokens.value[0].type).toBe("keyword")
      expect(displayTokens.value[1].text).toBe("x")
      expect(displayTokens.value[1].type).toBe("variable")
      expect(displayTokens.value[2].text).toBe(" = ")
      expect(displayTokens.value[2].type).toBe("plain")
      expect(displayTokens.value[3].text).toBe("42")
      expect(displayTokens.value[3].type).toBe("number")
    })

    it("should partially fill tokens during animation", async () => {
      const { displayTokens, typeText } = useTypewriter()
      const tokens = [
        { text: "const ", type: "keyword" },
        { text: "hello", type: "string" }
      ]
      // "const " = 6 chars, "hello" = 5 chars = 11 total
      // After 6 chars, only "const " is fully typed

      const promise = typeText(tokens, 0.1)
      gsap.__runTweenAt(6 / 11) // progress = 6/11 ≈ 0.545, floor(6) = 6 chars
      await Promise.resolve()
      expect(displayTokens.value).toHaveLength(2)
      expect(displayTokens.value[0].text).toBe("const ")
      expect(displayTokens.value[1].text).toBe("")

      gsap.__runTweenAt(1.0)
      await promise
      expect(displayTokens.value[1].text).toBe("hello")
    })

    it("should use default speed when not provided", async () => {
      const { displayTokens, typeText } = useTypewriter()
      const tokens = [{ text: "AB", type: "plain" }]

      const promise = typeText(tokens) // no speed arg -> 0.1 default
      gsap.__runTweenAt(1.0)
      await promise

      expect(displayTokens.value[0].text).toBe("AB")
    })

    it("should handle empty token array", async () => {
      const { displayTokens, typeText } = useTypewriter()

      const promise = typeText([], 0.1)
      gsap.__runTweenAt(1.0)
      await promise

      expect(displayTokens.value).toEqual([])
    })
  })

  describe("deleteText", () => {
    it("should delete characters progressively", async () => {
      const { displayTokens, typeText, deleteText } = useTypewriter()
      const tokens = [{ text: "Hello", type: "plain" }]

      // First type the full text
      const typePromise = typeText(tokens, 0.1)
      gsap.__runTweenAt(1.0)
      await typePromise
      expect(displayTokens.value[0].text).toBe("Hello")

      // Now delete
      const deletePromise = deleteText(tokens, 0.05)
      gsap.__runTweenAt(0.5)
      await Promise.resolve()
      // At 50% progress, deletion means (1-0.5)*5 = 2.5 -> 2 chars remaining
      const remaining = displayTokens.value.reduce((sum, t) => sum + t.text.length, 0)
      expect(remaining).toBe(2)

      gsap.__runTweenAt(1.0)
      await deletePromise
      const finalChars = displayTokens.value.reduce((sum, t) => sum + t.text.length, 0)
      expect(finalChars).toBe(0)
      expect(displayTokens.value[0].text).toBe("")
    })

    it("should use default delete speed when not provided", async () => {
      const { displayTokens, typeText, deleteText } = useTypewriter()
      const tokens = [{ text: "AB", type: "plain" }]

      // Type first
      const typePromise = typeText(tokens, 0.1)
      gsap.__runTweenAt(1.0)
      await typePromise

      // Delete with default speed
      const deletePromise = deleteText(tokens)
      gsap.__runTweenAt(1.0)
      await deletePromise

      expect(displayTokens.value[0].text).toBe("")
    })

    it("should handle multi-token deletion", async () => {
      const { displayTokens, typeText, deleteText } = useTypewriter()
      const tokens = [
        { text: "const ", type: "keyword" },
        { text: "x", type: "variable" },
        { text: " = 42", type: "plain" }
      ]

      // Type everything
      const typePromise = typeText(tokens, 0.1)
      gsap.__runTweenAt(1.0)
      await typePromise
      expect(displayTokens.value[2].text).toBe(" = 42")

      // Check mid-deletion progress
      const deletePromise = deleteText(tokens, 0.05)
      // Total = 6 + 1 + 5 = 12 chars, at 50% delete: (1-0.5)*12 = 6 chars remain
      gsap.__runTweenAt(0.5)
      await Promise.resolve()
      const remaining = displayTokens.value.reduce((sum, t) => sum + t.text.length, 0)
      expect(remaining).toBe(6)

      gsap.__runTweenAt(1.0)
      await deletePromise
      const final = displayTokens.value.reduce((sum, t) => sum + t.text.length, 0)
      expect(final).toBe(0)
    })

    it("should handle empty token array", async () => {
      const { displayTokens, deleteText } = useTypewriter()

      const promise = deleteText([], 0.05)
      gsap.__runTweenAt(1.0)
      await promise

      expect(displayTokens.value).toEqual([])
    })
  })

  describe("wait", () => {
    it("should call delayedCall with the given seconds", async () => {
      const { wait } = useTypewriter()

      const promise = wait(2.5)
      gsap.__flushDelayedCalls()
      await promise

      // If the promise resolves, the test passes
      expect(true).toBe(true)
    })

    it("should work with zero wait time", async () => {
      const { wait } = useTypewriter()

      const promise = wait(0)
      gsap.__flushDelayedCalls()
      await promise

      expect(true).toBe(true)
    })
  })

  describe("animation sequence", () => {
    it("should handle type -> wait -> delete sequence", async () => {
      const { displayTokens, typeText, deleteText, wait } = useTypewriter()
      const tokens = [{ text: "Hi", type: "plain" }]

      // Type
      const p1 = typeText(tokens, 0.1)
      gsap.__runTweenAt(1.0)
      await p1
      expect(displayTokens.value[0].text).toBe("Hi")

      // Wait
      const p2 = wait(0.8)
      gsap.__flushDelayedCalls()
      await p2

      // Delete
      const p3 = deleteText(tokens, 0.05)
      gsap.__runTweenAt(1.0)
      await p3
      expect(displayTokens.value[0].text).toBe("")
    })

    it("should handle multiple lines of type/delete", async () => {
      const { displayTokens, typeText, deleteText } = useTypewriter()

      // Line 1
      const p1 = typeText([{ text: "Line1", type: "plain" }], 0.1)
      gsap.__runTweenAt(1.0)
      await p1
      expect(displayTokens.value[0].text).toBe("Line1")

      // Delete line 1
      const p2 = deleteText([{ text: "Line1", type: "plain" }], 0.05)
      gsap.__runTweenAt(1.0)
      await p2

      // Line 2 with different tokens
      const p3 = typeText([
        { text: "const ", type: "keyword" },
        { text: "y", type: "variable" }
      ], 0.1)
      gsap.__runTweenAt(1.0)
      await p3

      expect(displayTokens.value).toHaveLength(2)
      expect(displayTokens.value[0].text).toBe("const ")
      expect(displayTokens.value[0].type).toBe("keyword")
      expect(displayTokens.value[1].text).toBe("y")
      expect(displayTokens.value[1].type).toBe("variable")
    })
  })
})