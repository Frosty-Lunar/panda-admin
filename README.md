# Panda Admin

Panda Admin 是一个基于 Vue 3 的现代化后台管理前端项目，面向中后台系统开发，提供开箱即用的工程结构、主题体系与常用业务组件。

- 仓库地址：<https://github.com/Frosty-Lunar/panda-admin>
- 本地 Logo：`public/logo.svg`、`public/logo-full.svg`

## 技术栈

- Vue 3.5、Vite 8、TypeScript
- Tailwind CSS v4、shadcn-vue（基于 reka-ui）
- Pinia、Vue Router
- VXE Table 表格
- AntV G2 图表

## 项目结构

项目采用单仓（非 monorepo）结构：

```text
.
├── public/          # 静态资源与 Logo
├── src/             # 应用源码
│   └── lib/         # 通用库、主题与皮肤等
└── .github/         # 仓库协作与 CI 配置
```

## 快速开始

环境要求：Node.js 26.14+，pnpm 12+（见 `package.json` 的 `engines` 与 `.node-version`）。

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev
```

开发服务器默认运行在 <http://localhost:5999>，端口配置见 `.env.development`。

## 常用脚本

| 命令             | 说明                     |
| ---------------- | ------------------------ |
| `pnpm dev`       | 启动开发服务器           |
| `pnpm build`     | 构建生产版本             |
| `pnpm test:unit` | 运行单元测试             |
| `pnpm typecheck` | 执行 TypeScript 类型检查 |
| `pnpm lint`      | 运行代码检查             |

## 主题与皮肤

Panda Admin 使用 shadcn-vue 的 CSS 变量体系（`build/tailwind/theme.css` 与 `src/lib/design`），皮肤实现位于 `src/lib/skins`，可调整配色、圆角、布局密度等视觉参数以适配不同业务场景。

皮肤调试入口：

```bash
pnpm dev:skin-lab
```

浏览器会打开 <http://localhost:6173/_dev/skin-lab>，可实时预览配色与外观参数。

## 添加 shadcn-vue 组件

组件按需引入，源码位于 `src/lib/shadcn-ui/src/ui`，配置见 `components.json`。新增组件可通过 shadcn MCP 或 CLI 拉取上游源码后再按本项目别名（`@panda-core/shadcn-ui`）接入，避免引入未使用的组件目录。

## 参与贡献

欢迎通过 [Issues](https://github.com/Frosty-Lunar/panda-admin/issues) 反馈问题或提出建议，也可以提交 Pull Request。提交前请阅读 [贡献指南](./.github/contributing.md)。

## License

[MIT License](./LICENSE)
