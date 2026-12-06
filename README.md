**English** | [繁體中文](README.zh-TW.md)

# issue-graph

[![Ko-fi](https://img.shields.io/badge/Ko--fi-support-FF5E5B?logo=kofi&logoColor=white)](https://ko-fi.com/shdennlin) [![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-support-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/shdennlin)

Self-hosted issue dependency graph and workstream tracker. Fetches from Linear, renders an interactive graph of issues, buckets, and `blocks` relationships, and tracks feature progress through configurable pipelines. Supports optional Linear write-back, Claude Code integration, and local design-doc progress.

## Three ways to look at the same feature

### Workstreams

Follow a feature through a configurable pipeline with its Linear issues, cross-repository PRs, and verification notes. The workstream has its own stage, and issue cards follow their Linear states.

![Six-stage Workstreams pipeline for CSV export](demo-repo/screenshots/01-workstreams.jpg)

### Dependency

See what's blocking verification. Turn on **Sub-issues** to see how the verification issue breaks down into smaller tasks.

![CSV export blockers and two verification sub-issues](demo-repo/screenshots/02-dependency.jpg)

### Milestone

Group issues by milestone and spot dependencies between milestones. In this example, Public launch verification depends on the download work in Internal beta.

![Dependencies between Internal beta and Public launch](demo-repo/screenshots/03-milestone.jpg)

Use **Project** to group by project, **Mix** to group by label, or save filters you use often. All three screenshots use the same [reproducible CSV export demo](demo-repo/README.md).

## Quick start

```bash
git clone https://github.com/shdennlin/issue-graph
cd issue-graph
mkdir -p data
docker compose up -d --build
```

Open [localhost:31415](http://localhost:31415), add a workspace, and enter a Linear personal API key. The default setup works without an environment file. See [`.env.example`](.env.example) for overrides.

> [!WARNING]
> Issue Graph has no built-in authentication. Compose binds to loopback by default. For remote access, keep that bind and put an access-controlled HTTPS proxy in front.

Linear write-back is off by default. To enable it, configure `LINEAR_OAUTH_CLIENT_ID`, register your redirect URLs in Linear, and connect each account under **Settings → Write access**. See the [OAuth setup](docs/operations.md#linear-write-back) for details.

## Guides and integrations

- [Deployment, updates, backups, deep links, and shortcuts](docs/operations.md)
- [Multiple Linear workspaces](docs/advanced-workspaces.md) · [Labels and icons](docs/configuration.md) · [Design-doc integration](docs/design-doc-integration.md)
- [Claude Code plugin](integrations/claude-code/README.md) · [Raycast extension](integrations/raycast/README.md)
- [Troubleshooting](docs/troubleshooting.md) · [Roadmap](ROADMAP.md)

## Development

```bash
bun install
bun run dev        # concurrent backend + frontend (Vite proxies /api → :31415)
bun run typecheck
bun run lint
bun run test
bun run test:smoke  # control-plane checks; needs Bun (vitest cannot load bun:sqlite)
bun run build      # production build → dist/ + build/
```

## License

[MIT](LICENSE)
