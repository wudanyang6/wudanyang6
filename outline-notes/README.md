# 📝 大纲笔记 (Outline Notes)

一款基于 React + TypeScript + Vite 构建的大纲类笔记软件，支持无限层级嵌套、折叠/展开、本地存储持久化。

## 功能特性

- **无限层级嵌套** — 通过 Tab/Shift+Tab 自由缩进/取消缩进节点
- **折叠/展开** — 点击 ▼/▶ 折叠或展开子节点
- **键盘优先操作** — 全键盘快捷键，无需鼠标即可流畅编辑
- **本地存储** — 内容自动保存到浏览器 localStorage，刷新不丢失
- **暗色主题** — 护眼的深色 UI 设计

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Enter` | 在当前节点下方新建节点 |
| `Tab` | 缩进（成为上一节点的子节点） |
| `Shift + Tab` | 取消缩进（上移一级） |
| `Backspace` | 删除当前空节点 |
| `↑ / ↓` | 在可见节点间上下导航 |
| 点击 `▼/▶` | 折叠/展开子节点 |

## 快速开始

```bash
cd outline-notes
npm install
npm run dev
```

打开浏览器访问 `http://localhost:5173`

## 构建生产版本

```bash
npm run build
```

## 技术栈

- [React 19](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Vite 8](https://vite.dev/)
- [Oxlint](https://oxc.rs/docs/guide/usage/linter.html)

