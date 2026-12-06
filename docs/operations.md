# Operations guide

## Linear write-back

1. Register an OAuth app in Linear under **Settings → API → Applications**.
2. Register each redirect URI exactly as it is used, including the trailing slash. Use `http://localhost:31415/` for Docker, `http://localhost:31414/` for local development, and your HTTPS URL for remote access.
3. Set `LINEAR_OAUTH_CLIENT_ID`, restart the server, and have each user select **Settings → Write access → Connect Linear**.

Writes use the connected user's Linear account. Workspace reads continue to use the workspace API key.

## Realtime updates (optional)

By default the cache refreshes on a TTL, so an issue edited in Linear shows up
on the next sync. A webhook makes it appear within a couple of seconds.

1. **Set a shared secret.** Settings → Webhook, pick any long random string,
   save. This has to come after you have added a workspace — the secret is
   stored on the workspace row, not globally.
2. **Publish just the webhook path.** It is the only route designed to be
   reachable from outside; everything else must stay behind your loopback bind.
   On a Tailscale host:

   ```bash
   tailscale funnel --bg --set-path=/linear-hook \
     http://localhost:31415/api/webhooks/linear
   ```

3. **Register it in Linear.** Settings → API → Webhooks → new webhook, URL
   `https://<your-host>.ts.net/linear-hook?w=<workspace-id>`, and paste the same
   secret. The `?w=` is what routes a delivery to the right workspace, so one
   funnel mount serves all of them.

Deliveries are HMAC-verified, rejected if the timestamp is stale, rate-limited,
and a burst is collapsed into a single sync. Settings → Webhook shows accepted
and rejected counts — worth a look if updates stop arriving, since a webhook
that silently stops just looks like a stale graph.

Note that the secret lives on the workspace row, so removing and re-adding a
workspace means setting it again.

### Install as a desktop app (optional)

`issue-graph` ships a web app manifest and service worker, so once it's running you can install it as a standalone window:

- **Chrome / Edge:** click the **install** icon in the URL bar (or `⋮` → *Install Issue Graph*).
- **Safari (macOS):** *File* → *Add to Dock*.

The service worker pre-caches only the app shell (HTML / CSS / JS / icons). Linear data and the SSE event stream stay network-only, so workspace data is never served stale. Uninstalling reverses both — no leftover state on disk.

## Running on a server

The [README quick start](../README.md#quick-start) is the whole install — a server is the same three commands.
What differs is access, timezone, and what you must *not* bring with you.

```bash
git clone https://github.com/shdennlin/issue-graph
cd issue-graph && mkdir -p data
docker compose up -d --build
```

**Do not copy your laptop's `.env` across.** A fresh server does not need one,
and a stale `REPO_PATH` in it makes Compose create that directory empty on the
host — the design-doc scanner then happily scans nothing. Leave `.env` out
entirely unless you have a reason.

**Set the timezone.** `docker-compose.yml` pins `TZ: Asia/Taipei`; change it to
yours. Containers default to UTC, and the daily snapshot fires on local time, so
the wrong `TZ` just means snapshots at a surprising hour.

**Decide how you will reach it.** The app has no authentication, so Compose
publishes on `127.0.0.1` only and something with auth has to sit in front. On a
Tailscale host that is one command:

```bash
tailscale serve --bg 31415
```

That reaches the loopback bind and terminates HTTPS, which you want regardless:
the PWA installs a service worker, and service workers need a secure context, so
a plain `http://<tailnet-ip>:31415` silently loses offline support. Cloudflare
Access or an authenticating nginx work equally well. Do not widen the bind to
`0.0.0.0` and call it done — that publishes every workspace's issue data, and
the routes that accept API keys, to anything that can route to the host.

**Design docs will be off**, since the repo is not checked out there. That is
the intended state for a server; see [Workspaces](advanced-workspaces.md)
if you need them.

Then open the URL and add your workspaces through the setup form, exactly as
you would locally. Nothing is configured over SSH.

### Updating

```bash
git pull && docker compose up -d --build
```

`data/` is a bind mount, so it survives. Schema migrations run at startup.
Your roster, keys and cached issues are all still there afterwards.

### Moving an instance

Copy `data/workspaces.db` — that is the roster and the credentials. The
`data/workspaces/<id>/` directories are caches; bring them if you want the
snapshot history, or leave them and let the first sync refill from Linear.

## Backup posture

Almost nothing here is worth backing up. `issue-graph` is a view over Linear:
delete a cache and the next sync rebuilds it.

The one exception is **`data/workspaces.db`** — a few KB holding the workspace
roster, API keys and webhook secrets. It cannot be rebuilt, though recreating it
means little more than re-entering each workspace by hand. Everything under
`data/workspaces/<id>/` is a cache; only its snapshot history and any
annotations are unrecoverable, and neither is treated as durable data.

There is no backup script. If you want one, `rsync` the `data/` directory —
and note that doing so copies your API keys, so treat the destination
accordingly.

## URL deep linking

The active workspace, view, every filter, the focused node, and the theme are encoded in the URL:

```
http://localhost:31415/?w=team_a&view=project&proj=p1&priority=1,2&recent=7d&neg=priority&q=auth&focus=PROJ-123
```

Share a link in chat — your teammate sees the same view. Valid `view=`
values are `dependency`, `mix`, `project`, `milestone`, `designdoc`, `workstream`. The `w=`
parameter selects a workspace profile by id, `neg=` lists the dimensions whose
selection is inverted, and `q=` carries the search box.

## Keyboard

Press `?` in the app for the full cheat sheet. Highlights:

- `Cmd/Ctrl + F` — find on canvas; `Enter` jumps to next match and returns keyboard focus to the canvas
- `Cmd/Ctrl + Shift + F` — focus the toolbar filter search
- `Cmd/Ctrl + 1..9` — switch to the Nth tab in the tab bar (each tab keeps its own filters / view / viewport)
- `c` / `Shift + C` — isolate chain on focused issue (preserve / auto-layout)
- `r` — toggle Related-edges overlay
- `h` — toggle sub-issue hierarchy overlay (violet edges; also pulls 1-hop parent/children into chain isolation)
- `f` — center the camera on the focused issue (pan only; no re-layout, no zoom change)
- `Shift + R` — re-layout (re-run dagre, recenters on focused issue)
- `Esc` — peel one layer: Find → context menu → focused issue → chain isolation
- `Cmd/Ctrl + click` on a node — multi-select
- `Cmd/Ctrl + Shift + S` — screenshot the current canvas as PNG
- Right-click on a node — context menu
- Double-click a node — open in Linear

> [!NOTE]
> **Desktop-first.** Hover-highlight and the keyboard shortcuts above assume a real keyboard + pointer. On touch devices the basics still work (click to focus / pin, pinch to zoom, drag to pan, the toolbar / detail panel) but the fast hover-to-scan flow doesn't translate.
