import { describe, it, expect, beforeEach, vi, afterEach } from "vitest"
import { mount } from "@vue/test-utils"
import { nextTick, ref } from "vue"
import TypeWriter from "../TypeWriter.vue"

// Mock useTypewriter composable
const mockDisplayTokens = ref([])
const mockTypeText = vi.fn()
const mockDeleteText = vi.fn()
const mockWait = vi.fn()

vi.mock("../useTypewriter.js", () => ({
  useTypewriter: () => ({
    displayTokens: mockDisplayTokens,
    typeText: mockTypeText,
    deleteText: mockDeleteText,
    wait: mockWait
  })
}))

// Flush all pending microtasks
async function flushAll() {
  await nextTick()
}

describe("TypeWriter.vue", () => {
  beforeEach(() => {
    mockDisplayTokens.value = []
    mockTypeText.mockReset()
    mockDeleteText.mockReset()
    mockWait.mockReset()

    // By default, resolve immediately
    mockTypeText.mockResolvedValue()
    mockDeleteText.mockResolvedValue()
    mockWait.mockResolvedValue()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe("rendering", () => {
    it("should render a wrapper div", () => {
      const wrapper = mount(TypeWriter)
      expect(wrapper.find(".typewriter-wrapper").exists()).toBe(true)
    })

    it("should render tokens from displayTokens", async () => {
      mockDisplayTokens.value = [
        { text: "hello", type: "plain" }
      ]
      const wrapper = mount(TypeWriter)
      await flushAll()

      const spans = wrapper.findAll("span[data-type]")
      expect(spans).toHaveLength(1)
      expect(spans[0].text()).toBe("hello")
      expect(spans[0].attributes("data-type")).toBe("plain")
    })

    it("should render multiple tokens", async () => {
      mockDisplayTokens.value = [
        { text: "const ", type: "keyword" },
        { text: "x", type: "variable" },
        { text: " = 'hi'", type: "plain" }
      ]
      const wrapper = mount(TypeWriter)
      await flushAll()

      const spans = wrapper.findAll("span[data-type]")
      expect(spans).toHaveLength(3)
      // Use element.textContent to preserve trailing spaces (wrapper.text() trims)
      expect(spans[0].element.textContent).toBe("const ")
      expect(spans[0].attributes("data-type")).toBe("keyword")
      expect(spans[1].element.textContent).toBe("x")
      expect(spans[1].attributes("data-type")).toBe("variable")
      expect(spans[2].element.textContent).toBe(" = 'hi'")
      expect(spans[2].attributes("data-type")).toBe("plain")
    })

    it("should handle empty displayTokens", () => {
      const wrapper = mount(TypeWriter)
      const spans = wrapper.findAll("span[data-type]")
      expect(spans).toHaveLength(0)
    })
  })

  describe("cursor", () => {
    it("should show cursor by default", () => {
      const wrapper = mount(TypeWriter)
      expect(wrapper.find(".typewriter-cursor").exists()).toBe(true)
    })

    it("should hide cursor when prop cursor is false", () => {
      const wrapper = mount(TypeWriter, {
        props: { cursor: false }
      })
      expect(wrapper.find(".typewriter-cursor").exists()).toBe(false)
    })

    it("should show cursor when prop cursor is true", () => {
      const wrapper = mount(TypeWriter, {
        props: { cursor: true }
      })
      expect(wrapper.find(".typewriter-cursor").exists()).toBe(true)
    })

    it("should apply line cursor style by default", () => {
      const wrapper = mount(TypeWriter)
      const cursor = wrapper.find(".typewriter-cursor")
      const style = cursor.attributes("style")
      expect(style).toContain("background: rgb(79, 195, 247)")
      expect(style).toContain("display: inline-block")
    })

    it("should apply block cursor style", () => {
      const wrapper = mount(TypeWriter, {
        props: {
          cursorStyleType: "block",
          cursorColor: "#ffffff"
        }
      })
      const cursor = wrapper.find(".typewriter-cursor")
      const style = cursor.attributes("style")
      expect(style).toContain("background: rgb(255, 255, 255)")
      expect(style).toContain("width: 0.6em")
    })

    it("should apply custom cursor color", () => {
      const wrapper = mount(TypeWriter, {
        props: {
          cursorColor: "#ff0000",
          cursorWidth: "4px"
        }
      })
      const cursor = wrapper.find(".typewriter-cursor")
      const style = cursor.attributes("style")
      expect(style).toContain("background: rgb(255, 0, 0)")
      expect(style).toContain("width: 4px")
    })
  })

  describe("props defaults", () => {
    it("should have correct default props", () => {
      const wrapper = mount(TypeWriter)

      expect(wrapper.props().speed).toBe(0.1)
      expect(wrapper.props().deleteSpeed).toBe(0.05)
      expect(wrapper.props().cursor).toBe(true)
      expect(wrapper.props().cursorColor).toBe("#4fc3f7")
      expect(wrapper.props().cursorWidth).toBe("2px")
      expect(wrapper.props().cursorStyleType).toBe("line")
      expect(wrapper.props().pauseBetween).toBe(0.8)
      expect(wrapper.props().pauseAfter).toBe(1.5)
      expect(wrapper.props().loop).toBe(false)
      expect(wrapper.props().scriptContent).toBe(null)
    })

    it("should accept custom prop values", () => {
      const wrapper = mount(TypeWriter, {
        props: {
          speed: 0.05,
          deleteSpeed: 0.02,
          pauseBetween: 1.0,
          pauseAfter: 3.0,
          loop: true
        }
      })

      expect(wrapper.props().speed).toBe(0.05)
      expect(wrapper.props().deleteSpeed).toBe(0.02)
      expect(wrapper.props().pauseBetween).toBe(1.0)
      expect(wrapper.props().pauseAfter).toBe(3.0)
      expect(wrapper.props().loop).toBe(true)
    })
  })

  describe("scriptContent parsing", () => {
    it("should parse a single-line JSON array", async () => {
      const json = JSON.stringify([
        { text: "hello", type: "plain" }
      ])
      const wrapper = mount(TypeWriter, {
        props: { scriptContent: json }
      })
      await flushAll()

      // The watcher on lines should trigger runAnimation
      expect(mockTypeText).toHaveBeenCalled()
      expect(mockTypeText.mock.calls[0][0]).toEqual([
        { text: "hello", type: "plain" }
      ])
    })

    it("should parse multi-line JSON array (nested arrays)", async () => {
      const json = JSON.stringify([
        [{ text: "line1", type: "plain" }],
        [{ text: "line2", type: "string" }]
      ])
      const wrapper = mount(TypeWriter, {
        props: { scriptContent: json }
      })
      await flushAll()

      expect(mockTypeText).toHaveBeenCalled()
      // First call should be for line1
      expect(mockTypeText.mock.calls[0][0]).toEqual([
        { text: "line1", type: "plain" }
      ])
    })

    it("should handle invalid JSON gracefully", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {})
      const wrapper = mount(TypeWriter, {
        props: { scriptContent: "invalid json {" }
      })
      await flushAll()

      expect(consoleSpy).toHaveBeenCalled()
      expect(mockTypeText).not.toHaveBeenCalled()
      consoleSpy.mockRestore()
    })

    it("should handle null scriptContent", async () => {
      const wrapper = mount(TypeWriter, {
        props: { scriptContent: null }
      })
      await flushAll()

      expect(mockTypeText).not.toHaveBeenCalled()
    })

    it("should handle empty string scriptContent", async () => {
      const wrapper = mount(TypeWriter, {
        props: { scriptContent: "" }
      })
      await flushAll()

      expect(mockTypeText).not.toHaveBeenCalled()
    })

    it("should ignore non-array JSON root", async () => {
      const json = JSON.stringify({ text: "solo", type: "plain" })
      const wrapper = mount(TypeWriter, {
        props: { scriptContent: json }
      })
      await flushAll()

      // Non-array root objects are not handled by parseScript
      expect(mockTypeText).not.toHaveBeenCalled()
    })
  })

  describe("key prop", () => {
    it("should assign :key based on index for each token", () => {
      mockDisplayTokens.value = [
        { text: "a", type: "plain" },
        { text: "b", type: "keyword" }
      ]
      const wrapper = mount(TypeWriter)

      const spans = wrapper.findAll("span[data-type]")
      expect(spans).toHaveLength(2)
      // Each should have a unique key handled by Vue
    })
  })
})