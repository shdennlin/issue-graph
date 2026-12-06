# 操作指南

### 即時更新（選用）

預設情況下快取依 TTL 更新，所以在 Linear 改了議題要等下一次同步才看得到。設定
webhook 之後幾秒內就會出現。

1. **設定共用密鑰。** 設定 → Webhook，填一組夠長的隨機字串後儲存。這一步必須在
   新增工作區之後 —— 密鑰是存在工作區那一列上的，不是全域設定。
2. **只公開 webhook 這一條路徑。** 它是唯一設計成可以從外部連到的路由，其他全部
   都必須留在 loopback 後面。在 Tailscale 主機上：

   ```bash
   tailscale funnel --bg --set-path=/linear-hook \
     http://localhost:31415/api/webhooks/linear
   ```

3. **在 Linear 註冊。** Settings → API → Webhooks → 新增，URL 填
   `https://<你的主機>.ts.net/linear-hook?w=<工作區代號>`，密鑰貼上同一組。`?w=`
   決定這次推播要送到哪個工作區，所以一個 funnel 掛載就能服務全部工作區。

推播會做 HMAC 驗證、時間戳過期就拒絕、有流量上限，而且一連串事件會收斂成一次同步。
設定 → Webhook 會顯示接受／拒絕的次數 —— 更新突然不來的時候值得看一眼，因為 webhook
默默停掉的樣子跟「圖沒更新」長得一模一樣。

另外，密鑰跟著工作區那一列走，所以移除再重新加入工作區之後要重設一次。

### 安裝為桌面應用程式（選用）

`issue-graph` 隨附 web app manifest 與 service worker，啟動後可以裝成獨立視窗：

- **Chrome / Edge：** 點擊網址列的 **install** 圖示（或 `⋮` → *Install Issue Graph*）。
- **Safari (macOS)：** *File* → *Add to Dock*。

Service worker 只會預先快取 app shell（HTML / CSS / JS / icons）。Linear 資料與 SSE 事件
串流都只走網路，所以工作區資料永遠不會被舊快取覆蓋。解除安裝會反向清除兩者 — 不會
在磁碟上留下殘餘。

## 部署到伺服器

上面那段就是完整的安裝流程 —— 伺服器也是同樣三個指令。差別在於連線方式、時區，
以及**不該帶過去的東西**。

```bash
git clone https://github.com/shdennlin/issue-graph
cd issue-graph && mkdir -p data
docker compose up -d --build
```

**不要把筆電上的 `.env` 複製過去。** 全新伺服器根本不需要它，而裡面過期的
`REPO_PATH` 會讓 Compose 在主機上建出一個空目錄 —— 設計文件掃描器接著就會對著
空的掃。除非有明確理由，直接不要放 `.env`。

**設定時區。** `docker-compose.yml` 釘的是 `TZ: Asia/Taipei`，請改成你的。容器
預設 UTC，而每日快照是照本地時間觸發，時區設錯就只是快照在奇怪的時間跑。

**決定怎麼連進去。** 這個應用程式沒有身份驗證，所以 Compose 只綁 `127.0.0.1`，
前面必須有一層帶驗證的入口。在 Tailscale 主機上就一行：

```bash
tailscale serve --bg 31415
```

它連得到 loopback 綁定，同時提供 HTTPS —— 而你本來就需要 HTTPS：這個 PWA 會註冊
service worker，而 service worker 需要 secure context，直接用
`http://<tailnet-ip>:31415` 會靜默失去離線支援。Cloudflare Access 或加了驗證的
nginx 也一樣可行。**不要**為了省事把綁定放寬成 `0.0.0.0` —— 那等於把所有工作區的
議題資料、以及會接收 API 金鑰的那些路由，公開給任何連得到這台主機的人。

**設計文件功能會是關閉的**，因為 repo 沒有 checkout 在那台機器上。對伺服器來說這
正是預期狀態；需要的話請見[工作區](advanced-workspaces.zh-TW.md)。

接著開啟網址，用設定表單加入工作區，跟本機完全一樣。**沒有任何設定需要透過 SSH。**

### 更新

```bash
git pull && docker compose up -d --build
```

`data/` 是 bind mount，會保留下來。schema migration 會在啟動時自動執行。名冊、
金鑰、快取的議題更新後都還在。

### 搬移執行個體

複製 `data/workspaces.db` —— 名冊和憑證都在裡面。`data/workspaces/<id>/` 是快取，
想保留快照歷史就一起帶，不然留著讓第一次同步從 Linear 重新填也可以。

## 備份策略

這裡幾乎沒有東西需要備份。`issue-graph` 是 Linear 的一個 view：刪掉快取，下一次
同步就會重建。

唯一的例外是 **`data/workspaces.db`** —— 幾 KB，存放工作區名冊、API 金鑰與 webhook
secret。它無法重建，不過「重建」也不過就是把每個工作區重新輸入一次。
`data/workspaces/<id>/` 底下全部都是快取；只有快照歷史和註解救不回來，而這兩者本來
就不被當成需要長期保存的資料。

本專案沒有備份腳本。真要備份的話 `rsync` 整個 `data/` 目錄即可 —— 但要注意那會一併
複製你的 API 金鑰，目的地請比照辦理。

## URL 深層連結

當前作用的工作區、檢視、所有篩選、聚焦的節點與主題都會編碼進 URL：

```
http://localhost:31415/?w=team_a&view=project&proj=p1&priority=1,2&recent=7d&neg=priority&q=auth&focus=PROJ-123
```

把連結貼到聊天室 — 隊友看到的就是同一個檢視。`view=` 的合法值有
`dependency`、`mix`、`project`、`milestone`、`designdoc`、`workstream`。`w=` 參數依 id 選擇工作區設定檔，
`neg=` 列出哪些維度的選取被反轉，`q=` 帶的是搜尋框的內容。

## 鍵盤

在應用程式中按 `?` 看完整快速鍵清單。重點：

- `Cmd/Ctrl + F` — 在畫布上搜尋；`Enter` 跳到下一個結果並把鍵盤焦點還給畫布
- `Cmd/Ctrl + Shift + F` — 聚焦工具列篩選搜尋框
- `Cmd/Ctrl + 1..9` — 切換到分頁列中的第 N 個分頁（每個分頁有自己的篩選 / 檢視 / 視窗位置）
- `c` / `Shift + C` — 對聚焦議題啟用鏈隔離（保留位置 / 自動排版）
- `r` — 切換「相關」連線顯示
- `h` — 切換子議題階層連線顯示（紫色連線；同時會把 1 層的上層／子議題帶進鏈隔離）
- `Shift + R` — 重新排版（重跑 dagre，置中於聚焦議題）
- `Esc` — 逐層關閉：搜尋 → 右鍵選單 → 聚焦議題 → 鏈隔離
- `Cmd/Ctrl + click` 節點 — 多選
- `Cmd/Ctrl + Shift + S` — 將目前畫布存成 PNG 截圖
- 在節點上按右鍵 — 開啟右鍵選單
- 在節點上雙擊 — 在 Linear 中開啟

> [!NOTE]
> **以桌面為先。** Hover 高亮與上述鍵盤快速鍵都假設你有實體鍵盤與指標裝置。在觸控
> 裝置上基本功能仍可用（點擊聚焦／釘選、捏合縮放、拖曳平移、工具列／詳情面板），
> 但快速 hover 掃視的流程無法轉移。
