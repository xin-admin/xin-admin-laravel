# Ant Design

This application uses Ant Design v6 (`antd`), `@ant-design/icons`, and `antd-style`, wrapped in a root `<ConfigProvider locale={zhCN}>` and `<AntdApp>` in `resources/js/app.tsx`.

## Breaking Changes & Zero-Guessing Rule

- Ant Design v6 contains breaking changes. Component APIs, semantic DOM structures, and design tokens may differ from training data. Never guess props, tokens, or APIs from memory.
- Before writing or modifying Ant Design component code, always look up the exact API and deprecation warnings first.

## Tools & Documentation Priority

1. **Ant Design MCP Server (`antd`)**: Prefer the configured `antd` MCP tools (`antd_list`, `antd_info`, `antd_doc`, `antd_demo`, `antd_token`, `antd_design_md`, `antd_semantic`, `antd_changelog`) and prompts (`antd-expert`, `antd-page-generator`) when available.
2. **Offline CLI (`@ant-design/cli`)**: Fall back to `antd` CLI commands with `--format json` (e.g., `antd info <Component> --format json`, `antd demo`, `antd doc`, `antd token`, `antd semantic`, `antd design.md`, `antd lint resources/js --format json`, `antd doctor --format json`).
3. **Official LLM Docs**: Reference `https://ant.design/docs/react/for-agents.md`, `https://ant.design/design.md`, `https://ant.design/llms.txt`, or per-component docs at `https://ant.design/components/<name>.md` when needed.

## Skill Activation

- IMPORTANT: Activate the `antd` skill when writing or modifying Ant Design components, debugging antd issues, querying APIs/props/tokens/demos, migrating versions, or analyzing/linting antd usage.

## Conventions

- Use `App.useApp()` from `<AntdApp>` for `message`, `notification`, and `modal` instead of static methods so they inherit the active light/dark theme algorithm and `zhCN` locale.
- Customize styling via design tokens (`ConfigProvider` tokens / `antd-style`) and v6 semantic `classNames` / `styles` props (inspect with `antd_semantic` or `antd semantic <Component> --format json`) rather than overriding internal `.ant-*` CSS classes.
- After editing Ant Design component code in `resources/js`, run `antd lint <changed-path> --format json` (when `@ant-design/cli` is available) to catch deprecated APIs and best-practice issues.
