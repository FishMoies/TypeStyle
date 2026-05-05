<template>
  <div class="typewriter-wrapper">
    <span
      v-for="(token, idx) in displayTokens"
      :key="idx"
      :data-type="token.type"
    >{{ token.text }}</span>
    <span
      v-if="showCursor"
      class="typewriter-cursor"
      :style="cursorStyle"
    ></span>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, onUnmounted } from "vue"
import { useTypewriter } from "./useTypewriter.js"

const props = defineProps({
  /** 每字符打字速度（秒） */
  speed: {
    type: Number,
    default: 0.1
  },
  /** 每字符删除速度（秒） */
  deleteSpeed: {
    type: Number,
    default: 0.05
  },
  /** 是否显示光标 */
  cursor: {
    type: Boolean,
    default: true
  },
  /** 光标颜色 */
  cursorColor: {
    type: String,
    default: "#4fc3f7"
  },
  /** 光标宽度 */
  cursorWidth: {
    type: String,
    default: "2px"
  },
  /** 光标样式：block | line */
  cursorStyleType: {
    type: String,
    default: "line"
  },
  /** 行间暂停时间（秒） */
  pauseBetween: {
    type: Number,
    default: 0.8
  },
  /** 所有行打完后的暂停时间（秒） */
  pauseAfter: {
    type: Number,
    default: 1.5
  },
  /** 是否循环播放 */
  loop: {
    type: Boolean,
    default: false
  },
  /** 从自定义元素传入的 JSON 脚本内容 */
  scriptContent: {
    type: String,
    default: null
  }
})

const { displayTokens, typeText, deleteText, wait } = useTypewriter()

const lines = ref([])
const running = ref(false)
let stopped = false

const showCursor = computed(() => props.cursor)

const cursorStyle = computed(() => {
  if (props.cursorStyleType === "block") {
    return {
      background: props.cursorColor,
      display: "inline-block",
      width: "0.6em",
      height: "1.2em",
      verticalAlign: "text-bottom"
    }
  }
  return {
    background: props.cursorColor,
    display: "inline-block",
    width: props.cursorWidth,
    height: "1.2em",
    verticalAlign: "text-bottom"
  }
})

/**
 * 解析 JSON 脚本内容
 */
function parseScript() {
  if (!props.scriptContent) return

  try {
    const data = JSON.parse(props.scriptContent.trim())
    if (Array.isArray(data)) {
      if (data.length > 0 && Array.isArray(data[0])) {
        lines.value = data
      } else {
        lines.value = [data]
      }
    }
  } catch (e) {
    console.error("[type-writer] Failed to parse JSON script:", e)
    lines.value = []
  }
}

/**
 * 执行动画循环：逐行打字 → 暂停 → 删除（非最后行或loop模式）
 */
async function runAnimation() {
  stopped = false
  running.value = true

  do {
    for (let i = 0; i < lines.value.length; i++) {
      if (stopped) break

      await typeText(lines.value[i], props.speed)
      if (stopped) break
      await wait(props.pauseBetween)
      if (stopped) break

      if (i < lines.value.length - 1 || props.loop) {
        await deleteText(lines.value[i], props.deleteSpeed)
        if (stopped) break
        await wait(props.pauseBetween * 0.5)
      }
    }

    if (stopped) break
    await wait(props.pauseAfter)
  } while (props.loop && !stopped)

  running.value = false
}

onMounted(() => {
  parseScript()
})

watch(() => props.scriptContent, () => {
  parseScript()
})

watch(lines, (val) => {
  if (val.length > 0 && !running.value) {
    runAnimation()
  }
}, { deep: true })

onUnmounted(() => {
  stopped = true
})
</script>

<style>
.typewriter-wrapper {
  display: inline;
  font-family: monospace;
  white-space: pre-wrap;
  word-break: break-all;
}

.typewriter-cursor {
  animation: typewriter-blink 0.8s step-end infinite;
}

@keyframes typewriter-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}

/* ===== Token 类型默认样式（命名空间：data-type，在 type-writer 作用域内） ===== */
type-writer [data-type="keyword"] {
  color: #ffd54f;
  font-weight: bold;
}

type-writer [data-type="function"] {
  color: #4fc3f7;
}

type-writer [data-type="string"] {
  color: #a5d6a7;
}

type-writer [data-type="variable"] {
  color: #ffab40;
}

type-writer [data-type="method"] {
  color: #ce93d8;
}

type-writer [data-type="symbol"] {
  color: #b0bec5;
}

type-writer [data-type="plain"] {
  color: #e0e0e0;
}

type-writer [data-type="infinity"] {
  color: #ff7043;
  font-weight: bold;
}

type-writer [data-type="number"] {
  color: #f48fb1;
}

type-writer [data-type="comment"] {
  color: #78909c;
  font-style: italic;
}
</style>