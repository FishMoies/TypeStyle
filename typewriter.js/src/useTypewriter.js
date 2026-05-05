/**
 * 打字动画 composable
 * 管理终端的打字机效果（打字 / 删除 / 等待）
 */
import { ref } from "vue"
import gsap from "gsap"

/** 默认每字符打字时间（秒） */
const DEFAULT_TYPE_SPEED = 0.1
/** 默认每字符删除时间（秒） */
const DEFAULT_DELETE_SPEED = 0.05

/**
 * 根据字符数构建显示 token 数组
 * @param {Array} lineTokens - 原始 token 数组
 * @param {number} charCount - 需要显示的字符数
 * @returns {Array} 构建好的显示 token 数组
 */
function buildDisplayTokens(lineTokens, charCount) {
  const result = []
  let remaining = charCount
  for (const token of lineTokens) {
    if (remaining <= 0) {
      result.push({ text: "", type: token.type })
    } else if (remaining >= token.text.length) {
      result.push({ text: token.text, type: token.type })
      remaining -= token.text.length
    } else {
      result.push({ text: token.text.slice(0, remaining), type: token.type })
      remaining = 0
    }
  }
  return result
}

export function useTypewriter() {
  /** 当前显示的打字 token 数组 */
  const displayTokens = ref([])

  /**
   * 打字动画（支持 token 高亮）
   * @param {Array} lineTokens - 要打出的 token 数组
   * @param {number} speed - 每字符打字时间（秒），默认 0.1
   * @returns {Promise} 动画完成时 resolve 的 Promise
   */
  function typeText(lineTokens, speed = DEFAULT_TYPE_SPEED) {
    const totalChars = lineTokens.reduce((sum, token) => sum + token.text.length, 0)
    return new Promise((resolve) => {
      gsap.to({}, {
        duration: totalChars * speed,
        ease: "none",
        onUpdate: function () {
          const progress = this.progress()
          const charCount = Math.floor(progress * totalChars)
          displayTokens.value = buildDisplayTokens(lineTokens, charCount)
        },
        onComplete: resolve
      })
    })
  }

  /**
   * 删除文字动画（支持 token 高亮）
   * @param {Array} lineTokens - 要删除的 token 数组
   * @param {number} speed - 每字符删除时间（秒），默认 0.05
   * @returns {Promise} 动画完成时 resolve 的 Promise
   */
  function deleteText(lineTokens, speed = DEFAULT_DELETE_SPEED) {
    const totalChars = lineTokens.reduce((sum, token) => sum + token.text.length, 0)
    return new Promise((resolve) => {
      gsap.to({}, {
        duration: totalChars * speed,
        ease: "none",
        onUpdate: function () {
          const progress = this.progress()
          const charCount = Math.floor((1 - progress) * totalChars)
          displayTokens.value = buildDisplayTokens(lineTokens, charCount)
        },
        onComplete: resolve
      })
    })
  }

  /**
   * 等待指定秒数
   * @param {number} seconds - 等待的秒数
   * @returns {Promise}
   */
  function wait(seconds) {
    return new Promise((resolve) => {
      gsap.delayedCall(seconds, resolve)
    })
  }

  return { displayTokens, typeText, deleteText, wait }
}