# @kumiko/typewriter

基于 Vue 3 与 GSAP 的打字机动画 Web Component。  
提供 token 级别语法高亮、可配置光标样式，以及零配置即可使用的 `<type-writer>` 自定义元素。

![License](https://img.shields.io/badge/License-MIT-blue?logo=github)
![Vue](https://img.shields.io/badge/Vue-3.x-green?logo=vue.js)
![Status](https://img.shields.io/badge/Status-Development-orange)
![Made with Love](https://img.shields.io/badge/Made%20with-%E2%9D%A4%20Soul%20and%20Node.js-white)


## 展示
你可以在[这里](https://www.omaekumiko529.online/)查看具体的效果。

## 起步

### 安装

```bash
npm install @kumiko/typewriter
```
你也可以自行下载该项目页之中的发行版。

本库有两个 **peer dependency**，需要在你自己的项目中安装：

```bash
npm install vue gsap
```

### 快速开始

```html
<!-- 1. 在页面任意位置放置自定义元素 -->
<type-writer speed="0.08" cursor loop>
  <script type="application/json">
    [
      { "text": "const ", "type": "keyword" },
      { "text": "print", "type": "function" },
      { "text": "(", "type": "symbol" },
      { "text": "\"Hello\"", "type": "string" },
      { "text": ")", "type": "symbol" }
    ]
  </script>
</type-writer>

<!-- 2. 引入库和默认样式 -->
<script type="module">
  import "@kumiko/typewriter"
  import "@kumiko/typewriter/typeStyle.css"
</script>
```

## 使用方式

### 效果一 — 内嵌 JSON 使用 `<type-writer>`

最简单的使用方式：在页面中放入 `<type-writer>` 标签，并嵌入一个 JSON 脚本块。

```html
<type-writer speed="0.06" cursor="false" loop>
  <script type="application/json">
    [
      [
        { "text": "const name = \"Kumiko\"", "type": "plain" },
        { "text": "  // 等待 1 秒后删除", "type": "comment" }
      ],
      [
        { "text": "console.", "type": "plain" },
        { "text": "log", "type": "function" },
        { "text": "(name)", "type": "plain" },
        { "text": "  // 等待并循环", "type": "comment" }
      ]
    ]
  </script>
</type-writer>
```

- **单行**：`[{...}, {...}]` — token 逐字打出，打完后保留在屏幕上。
- **多行**：`[[{...}], [{...}]]` — 每个内层数组为一行。  
  若启用 `loop`，上一行打字完毕后会被删除再打出下一行；最后一行结束后从头循环。

### 效果二 — 使用 `typeStyle.css` 自定义样式

本包附带一个样式表（`@kumiko/typewriter/typeStyle.css`），通过 `data-type` 属性定位 token，**所有规则限定在 `<type-writer>` 作用域内**。

```css
type-writer [data-type="keyword"]   { color: #ffd54f; font-weight: bold; }
type-writer [data-type="function"]  { color: #4fc3f7; }
type-writer [data-type="string"]    { color: #a5d6a7; }
type-writer [data-type="variable"]  { color: #ffab40; }
type-writer [data-type="method"]    { color: #ce93d8; }
type-writer [data-type="symbol"]    { color: #b0bec5; }
type-writer [data-type="plain"]     { color: #e0e0e0; }
type-writer [data-type="infinity"]  { color: #ff7043; font-weight: bold; }
type-writer [data-type="number"]    { color: #f48fb1; }
type-writer [data-type="comment"]   { color: #78909c; font-style: italic; }
```

你可以在自己的 CSS 中随意**覆盖或扩展**这些样式。因为所有规则都用 `type-writer` 选择器限定，不会泄漏到页面其他部分。

### 效果三 — 可配置属性

动画的每个方面都可以通过在 `<type-writer>` 上直接写 HTML 属性来控制：

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `speed` | Number | `0.1` | 打字速度（每字符秒数） |
| `delete-speed` | Number | `0.05` | 删除速度（每字符秒数） |
| `cursor` | Boolean | `true` | 是否显示闪烁光标 |
| `cursor-color` | String | `#4fc3f7` | 光标颜色 |
| `cursor-width` | String | `2px` | 光标宽度（仅 line 模式） |
| `cursor-style` | String | `line` | 光标形状：`line`（竖线）或 `block`（块状） |
| `pause-between` | Number | `0.8` | 行间暂停时间（秒） |
| `pause-after` | Number | `1.5` | 所有行打完后的暂停时间（秒） |
| `loop` | Boolean | `false` | 是否循环播放 |

布尔属性（`cursor`、`loop`）只需在标签上写上属性名即可，无需赋值：

```html
<type-writer cursor loop>  <!-- cursor = true, loop = true -->
```

### 编程式 API

除了自定义元素，你也可以直接导入底层 composable：

```js
import { useTypewriter } from "@kumiko/typewriter"

const { displayTokens, typeText, deleteText, wait } = useTypewriter()

// typeText(tokens, speed?)
// deleteText(tokens, speed?)
// wait(seconds)  → Promise
```

## 包结构

```
@kumiko/typewriter/
├── src/
│   ├── useTypewriter.js    # 核心 composable（GSAP 驱动打字引擎）
│   ├── TypeWriter.vue      # Vue 组件，编排动画循环
│   └── index.js            # 入口：注册 <type-writer> + 导出 API
├── dist/                   # 构建产物（发布到 npm）
│   ├── index.js            # ESM 包
│   ├── index.cjs           # CJS 包
│   └── typewriter.css      # 默认命名作用域样式表
├── package.json
└── vite.config.js
```

## 技术实现

### 自定义元素（`<type-writer>`）

本包的核心是一个继承自 `HTMLElement` 的 **Web Component**（`TypeWriterElement`）。它**不使用** Shadow DOM，这样外部样式表（包括本包的 CSS）可以直接命中渲染输出。

- `connectedCallback` 触发时，元素提取自身的 HTML 属性，并在 light DOM 中查找 `<script type="application/json">` 标签的内容。
- 使用 `createApp` 创建 Vue 3 应用实例，将 `TypeWriter.vue` 组件挂载到元素内部。
- `observedAttributes` + `attributeChangedCallback` 处理动态属性更新 — 属性变化时，内部 Vue 应用会以新 props 重新挂载。

#### 属性 → Prop 映射

静态对象 `ATTR_MAP` 将 kebab-case 的 HTML 属性转换为 camelCase 的 Vue prop。没有值的布尔属性视为 `true`；数字属性通过 `Number()` 解析。

### 动画引擎（`useTypewriter.js`）

composable 暴露三个函数：

| 函数 | 机制 |
|------|------|
| `typeText(tokens, speed)` | 使用 `gsap.to({}, { ... })` 驱动一个虚拟补间动画，从进度 0 → 1。每次 `onUpdate` 回调中，根据 `floor(progress × totalChars)` 拼接 token。总时长 = `totalChars × speed`。 |
| `deleteText(tokens, speed)` | 同样机制，但按 `floor((1 − progress) × totalChars)` 拼接以模拟逐字退格删除。 |
| `wait(seconds)` | 将 `gsap.delayedCall` 包装为 Promise，便于 `async`/`await` 流程控制。 |

`TypeWriter.vue` 中的动画循环将上述原语编排为：

```
对每一行:
  typeText(行) → wait → deleteText(行) → wait
最后一行后 → wait → 若启用 loop 则从头循环
```

### 样式表

默认样式写在 `TypeWriter.vue` 的 `<style>` 块中，构建时由 Vite 提取为独立文件（`cssCodeSplit: false` 将所有 CSS 合并到一个文件）。所有 token 类型规则都使用 `type-writer [data-type="..."]` 选择器 — 元素名 `type-writer` 充当命名空间，样式永远不会影响 `<type-writer>` 之外的任何元素。

### 依赖

| 包 | 角色 | 是否打包进产物？ |
|----|------|:---:|
| `vue` | peer — 提供响应式运行时（`ref`、`computed`、`watch`、`createApp`） | 否 |
| `gsap` | peer — 驱动所有打字动画（`gsap.to`、`gsap.delayedCall`） | 否 |

二者都声明为 `peerDependencies`，由消费项目自行提供。`vue` 额外列在 `devDependencies` 中，仅用于构建时编译 `.vue` SFC 文件 — **不会**被打包进最终产物。

## 许可证

该项目的源代码根据MIT获得许可。  
请注意，该项目的的代码由其他项目的内容整编而来，其中部分代码包含AI生成内容，用途仅用于整理与重新排版，请仔细鉴别并自行规避相关法律风险。  
详情请参阅[LICENSE](LICENSE)。

## 一些感想 Something I want to say
>这是一个长期但不正式的项目，所以会在后续进行进一步维护。但是作为一个包体，更新速度会相应地更慢些。  

这个包体是出自我的另一个项目[PersonalWebsite](https://github.com/FishMoies/PersonalWebsite)，其中的大标题使用了类似GitHub欢迎页的打字机效果。我翻遍了GitHub和B站，发现还没有人做Vue框架下依赖GSAP的这一效果，于是我把项目里面的方法给单独编写成了一个包，任何在Vue3框架下使用GSAP的前端都可以直接通过HTML格式调用。  
相比于单纯的CSS动画，这个包可以做到的事情有很多，如果你熟悉GSAP的话，你可以通过暴露的函数去反查或反写机制，这样你就可以充分自定义了；如果你不熟悉，你也可以使用我已经写了的样式，例如`speed`。在`效果三 — 可配置属性`处可以找到完整的列表。  
这个包体算是我第一次尝试把自己常用的功能封装起来给大家展示，同时也是一个简单的小功能，对于科技风的前端展示非常好用。唯一的缺点是，每秒调用的数组数量实在太多，如果在老旧的浏览器内核如IE上展示，可能会导致掉帧或卡死。懂GSAP的朋友可以尝试将定时功能转移到Timeline上优化这一问题。  
正如我在`PersonalWebsite`里面说的：这是我第一次用专业的动画组件，所以难免有些生疏，可能用的不是最佳方案，但是你绝对可以挂到你自己的项目上然后狠狠装一波。  