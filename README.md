# UIPin 界标

> 网页 UI 可视化标注浏览器扩展（Edge / Chrome）—— 在任意网页直接点选元素、框选截图、拖拽标注位移，一键生成结构化 Prompt 粘贴给 AI 编程助手。

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-2563EB.svg)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

---

## 核心功能

- **多模式精准标注**：
  - **元素点选**：悬停高亮页面元素，支持 `↑ / ↓` 快速切换父/子容器，支持 `Cmd/Ctrl + Shift + 点击` 多选合并批注。
  - **划词标注**：直接选中页面文案添加修改意见。
  - **区域框选截图（`S` 或 `Option/Alt + 拖拽`）**：框选任意区域并自动截取附图。
  - **元素移动标注（`L`）**：直接拖拽元素到目标位置，自动记录水平/垂直位移像素与目标位置。
- **一键结构化 Prompt**：
  - 自动提取精准元素定位、组件信息、批注类型（修复/修改/疑问/确认）与优先级（阻塞/重要/建议）。
  - 提供 4 档输出详细度：**精简 / 标准 / 详细 / 取证级**，并实时预估 Token 消耗。
  - 支持**中/英文界面**与**中/英文 Prompt 输出**自由切换，支持自定义固定前缀指令。
- **审查面板与图文剪贴板**：
  - 侧边审查面板（`R`）支持定位元素、微调批注、手动编辑 Prompt、单张/拼接下载 PNG 截图。
  - 一键复制（`C`）同时将 Prompt 文本与附带截图写入剪贴板，直接粘贴到 Cursor、Claude、ChatGPT、Copilot 等 AI 工具。
- **辅助工具与隐私友好**：
  - 一键暂停页面动画与视频（`P`）、显隐编号标记（`H`）、深色/浅色/跟随系统主题。
  - **100% 本地运行**：仅使用最小权限，零网络请求、零数据上传，详见 [隐私政策](./PRIVACY.md)。

---

## 安装使用

### 方式一：通过 Microsoft Edge 外接程序商店安装（上架后可用）
前往 Microsoft Edge Add-ons 搜索 **UIPin 界标** 并点击「获取」。

### 方式二：本地加载开发版（Edge / Chrome）
1. 克隆仓库并安装依赖：
   ```bash
   git clone https://github.com/RanMoAnRan/UIPin.git
   cd UIPin
   npm install
   npm run build
   ```
2. 在 Edge 中打开 `edge://extensions/`（或在 Chrome 中打开 `chrome://extensions/`）。
3. 开启「开发人员模式」，点击「加载解压缩的扩展」，选择项目下的 `dist/` 目录即可。

---

## 常用快捷键

| 快捷键 | 功能 |
|--------|------|
| `Alt + Shift + A` | 开启 / 关闭当前页面标注模式 |
| `S` / `Option(Alt) + 拖拽` | 框选区域并截图 |
| `L` | 进入元素移动标注模式 |
| `P` | 暂停 / 恢复页面动画与视频 |
| `H` | 隐藏 / 显示页面标记点 |
| `R` | 打开 / 关闭审查面板 |
| `C` | 一键复制 Prompt 与截图 |
| `X` | 清空当前页标注 |
| `↑ / ↓` | 悬停时切换父 / 子元素 |
| `Cmd/Ctrl + Shift + 点击` | 多选合并元素 |
| `Cmd/Ctrl + Enter` | 保存当前批注 |
| `Esc` | 取消当前操作或退出标注模式 |

---

## 开发与打包

```bash
# 类型检查
npm run typecheck

# 运行单元测试
npm test

# 生成扩展图标 (16/48/128) 与 Edge 商店图标 (300x300)
npm run icons

# 构建扩展到 dist/
npm run build

# 构建并打包可上传至 Edge / Chrome 商店的 ZIP 安装包 (release/uipin-v<version>.zip)
npm run package
```

本地调试可使用内置演示页 `demo/test-page.html`。

---

## 隐私与许可

- 隐私政策：[PRIVACY.md](./PRIVACY.md)
- 开源协议：[MIT License](./LICENSE)
