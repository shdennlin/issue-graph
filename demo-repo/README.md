# demo-repo

Sample design-doc proposals used to populate `issue-graph`'s **design-doc view**
in screenshots and demos. Not real product specs.

Each subdirectory under `openspec/changes/` is a [Spectra](https://spectra.5xcamp.us/) / [OpenSpec](https://openspec.dev/) -style proposal
with a `proposal.md` and a `tasks.md` (checkbox list). The adapter links each
proposal to one or more Linear issues via three strategies — this directory
demonstrates all three:

| Folder | Strategy | Notes |
|---|---|---|
| `openspec/changes/auth-rewrite/` | **Frontmatter** — `linear: [TEAM-15, TEAM-21]` in `proposal.md` | Recommended. Survives folder renames. |
| `openspec/changes/TEAM-16-tasks-crud-streaming/` | **Folder name** — directory contains `TEAM-16` | Visible at filesystem level. |
| `openspec/changes/webhook-system/` | **Regex line** — any line in `proposal.md` mentioning "linear" | Legacy / informal. |
| `openspec/changes/archive/csv-export-streaming/` | Frontmatter (archived) | Folders under `archive/` are treated as historical. |

To use this in your own checkout, set in `.env`:

```bash
REPO_PATH=/absolute/path/to/issue-graph/demo-repo
```

Restart the dev server, hit `POST /api/sync`, and the design-doc view will
populate.

## CSV export screenshot demo

From the repository root, build the frontend and start an instance using a
fresh temporary SQLite database:

```bash
bun run build:web
demo_db=$(LOG_LEVEL=error bun --no-env-file demo-repo/seed-csv-export.ts)
SQLITE_PATH="$demo_db" PORT=31440 bun --no-env-file src/backend/index.ts
```

The seed contains three synthetic issues, two verification sub-issues, two sample PRs,
one six-stage workstream, and two milestones. The API-key value is a placeholder for the cached demo.
Open the views without refreshing from Linear:

- [Workstreams](http://localhost:31440/?w=csv-demo&view=workstream&stream=1&state=completed,started,unstarted)
- [Dependency](http://localhost:31440/?w=csv-demo&view=dependency&chain=CSV-103&hier=1&state=completed,started,unstarted)
- [Milestone](http://localhost:31440/?w=csv-demo&view=milestone&state=completed,started,unstarted)
