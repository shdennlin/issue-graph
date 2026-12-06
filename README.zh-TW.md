[English](README.md) | **繁體中文**

# issue-graph

[![Ko-fi](https://img.shields.io/badge/Ko--fi-support-FF5E5B?logo=kofi&logoColor=white)](https://ko-fi.com/shdennlin) [![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-support-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/shdennlin)

自架的議題相依關係圖與工作流程追蹤工具。從 Linear 拉取資料，繪製議題、分組與 `blocks` 關係的互動式圖表，並透過可自訂的流程追蹤功能進度。支援選用的 Linear 寫入功能、Claude Code 整合與本地設計文件進度。

## 三個常用視圖

### Workstreams

把同一個功能的 Linear issues、跨 repo PR 與驗證筆記放進可自訂的 pipeline。工作流程的階段由 Workstream 記錄，議題卡片依 Linear 狀態顯示。

![Workstreams 的六階段 CSV 匯出流程](demo-repo/screenshots/01-workstreams.jpg)

### Dependency

查看哪些 issue 卡住驗證。開啟 **Sub-issues** 後，也能看到驗證拆成哪些子議題。

![大檔驗證的前置依賴與兩張子議題](demo-repo/screenshots/02-dependency.jpg)

### Milestone

按里程碑分組，查看跨里程碑的依賴。範例裡，Public launch 的大檔驗證需要 Internal beta 的下載功能。

![Internal beta 與 Public launch 之間的依賴](demo-repo/screenshots/03-milestone.jpg)

也可以用 **Project** 依專案分組、用 **Mix** 依標籤分組，或儲存常用的篩選條件。三張截圖都來自可重現的 [CSV 匯出範例](demo-repo/README.md)。

## 快速啟動

```bash
git clone https://github.com/shdennlin/issue-graph
cd issue-graph
mkdir -p data
docker compose up -d --build
```

開啟 [localhost:31415](http://localhost:31415)，在設定表單新增工作區並貼上 Linear 個人 API key。預設安裝可直接啟動。若需要調整環境變數，請參考 [`.env.example`](.env.example)。

> [!WARNING]
> Issue Graph 本身沒有登入驗證。Compose 預設只綁定本機。若要遠端存取，請透過具備存取控制的代理並使用 HTTPS。請勿直接對外開放整個服務。

選用的 Linear 寫入功能預設關閉。要啟用，設定 `LINEAR_OAUTH_CLIENT_ID`、在 Linear 登記每個使用網址的完整 redirect URI，再由各使用者到 **Settings → Write access → Connect Linear** 授權。

## 文件與整合

- [部署、更新、備份、深層連結與快捷鍵](docs/operations.zh-TW.md)
- [多個 Linear 工作區](docs/advanced-workspaces.zh-TW.md) · [標籤與圖示](docs/configuration.zh-TW.md) · [設計文件整合](docs/design-doc-integration.zh-TW.md)
- [Claude Code 外掛](integrations/claude-code/README.md) · [Raycast 擴充套件](integrations/raycast/README.md)
- [疑難排解](docs/troubleshooting.zh-TW.md) · [Roadmap](ROADMAP.zh-TW.md)

## 開發

```bash
bun install
bun run dev        # 後端 + 前端同時啟動（Vite 將 /api 代理到 :31415）
bun run typecheck
bun run lint
bun run test
bun run test:smoke  # control plane 檢查；需要 Bun（vitest 載不了 bun:sqlite）
bun run build      # 正式版建置 → dist/ + build/
```

## 授權

[MIT](LICENSE)
