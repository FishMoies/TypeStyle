/**
 * @kumiko/typewriter
 * Typewriter animation web component for Vue + GSAP
 *
 * 注册为自定义元素 <type-writer>（无 Shadow DOM，外部 CSS 可直接穿透）
 */
import { createApp, h } from "vue"
import TypeWriter from "./TypeWriter.vue"

/** 属性名映射：HTML 属性名 → Vue prop 名称 */
const ATTR_MAP = {
  speed: "speed",
  "delete-speed": "deleteSpeed",
  cursor: "cursor",
  "cursor-color": "cursorColor",
  "cursor-width": "cursorWidth",
  "cursor-style": "cursorStyleType",
  "pause-between": "pauseBetween",
  "pause-after": "pauseAfter",
  loop: "loop"
}

/** 布尔属性列表 */
const BOOLEAN_ATTRS = new Set(["cursor", "loop"])

/** 数字属性列表 */
const NUMBER_ATTRS = new Set(["speed", "delete-speed", "cursor-width", "pause-between", "pause-after"])

class TypeWriterElement extends HTMLElement {
  constructor() {
    super()
    this._app = null
  }

  /**
   * 将 HTML 属性转换为 Vue props 对象
   */
  _extractProps() {
    const props = {}
    for (const [attr, prop] of Object.entries(ATTR_MAP)) {
      if (this.hasAttribute(attr)) {
        const raw = this.getAttribute(attr)
        if (raw === "" || raw === null) {
          // 空属性视为 true（布尔属性如 cursor, loop）
          props[prop] = BOOLEAN_ATTRS.has(attr) ? true : raw
        } else if (NUMBER_ATTRS.has(attr)) {
          props[prop] = Number(raw)
        } else {
          props[prop] = raw
        }
      }
    }
    return props
  }

  connectedCallback() {
    if (this._app) return

    // 收集 light DOM 中的 <script type="application/json"> 作为 slot 内容
    const scriptEl = this.querySelector('script[type="application\\/json"], script[type="application/json"]')
    let scriptContent = null
    if (scriptEl) {
      scriptContent = scriptEl.textContent
    }

    const props = {
      ...this._extractProps(),
      scriptContent
    }

    this._app = createApp({
      render() {
        return h(TypeWriter, props)
      }
    })
    this._app.mount(this)
  }

  disconnectedCallback() {
    if (this._app) {
      this._app.unmount()
      this._app = null
    }
  }

  /**
   * 监听属性变化以支持动态更新
   */
  static get observedAttributes() {
    return Object.keys(ATTR_MAP)
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return
    // 属性变化时重新挂载以传递新 props
    if (this._app) {
      this._app.unmount()
      this._app = null
    }
    this.connectedCallback()
  }
}

// 自动注册
if (typeof window !== "undefined" && !customElements.get("type-writer")) {
  customElements.define("type-writer", TypeWriterElement)
}

export { TypeWriterElement }
export { useTypewriter } from "./useTypewriter.js"