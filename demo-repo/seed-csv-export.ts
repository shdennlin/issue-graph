import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { NormalizedIssue, NormalizedPullRequest } from '../src/shared/types.js'

const directory = mkdtempSync(join(tmpdir(), 'issue-graph-csv-demo-'))
process.env.SQLITE_PATH = join(directory, 'graph.db')
const control = await import('../src/backend/controlDb.js')
const env = await import('../src/backend/lib/env.js')
const { getDb } = await import('../src/backend/db.js')
const cache = await import('../src/backend/cache.js')

control.upsertWorkspace({ id: 'csv-demo', name: 'CSV Export Demo', apiKey: 'synthetic-demo-placeholder' })
env.setRosterSource({ rows: control.readWorkspaceRows, readActive: () => null, clearActive: () => {} })

const now = Date.now()
const timestamp = new Date(now).toISOString()
const project = { id: 'reporting', name: 'Reporting', color: '#5b75cb' }
const beta = { id: 'beta', name: 'Internal beta', targetDate: null, sortOrder: 0 }
const launch = { id: 'launch', name: 'Public launch', targetDate: null, sortOrder: 1 }

function pullRequest(repo: string, number: number, status: 'open' | 'merged'): NormalizedPullRequest {
  return {
    url: `https://example.com/${repo}/pull/${number}`,
    repo, number, status, targetBranch: 'main', hasConflicts: false,
    linkKind: 'closes', mergedAt: status === 'merged' ? timestamp : null,
  }
}

const issues = [
  {
    identifier: 'CSV-101', title: 'Stream CSV rows from the API',
    state: { name: 'Done', type: 'completed' }, projectMilestone: beta,
    relations: [{ type: 'blocks', targetIdentifier: 'CSV-103' }],
    pullRequests: [pullRequest('reporting-api', 41, 'merged')],
  },
  {
    identifier: 'CSV-102', title: 'Add CSV download to Reports',
    state: { name: 'In Review', type: 'started' }, projectMilestone: beta,
    relations: [{ type: 'blocks', targetIdentifier: 'CSV-103' }],
    pullRequests: [pullRequest('reporting-web', 18, 'open')],
  },
  {
    identifier: 'CSV-103', title: 'Verify export with 1 million rows',
    state: { name: 'Todo', type: 'unstarted' }, projectMilestone: launch,
    relations: [], pullRequests: [], children: ['CSV-104', 'CSV-105'],
  },
  {
    identifier: 'CSV-104', title: 'Check exported row count',
    state: { name: 'Todo', type: 'unstarted' }, projectMilestone: launch,
    relations: [], pullRequests: [], parent: 'CSV-103',
  },
  {
    identifier: 'CSV-105', title: 'Measure peak memory',
    state: { name: 'Todo', type: 'unstarted' }, projectMilestone: launch,
    relations: [], pullRequests: [], parent: 'CSV-103',
  },
] satisfies (Pick<NormalizedIssue, 'identifier' | 'title' | 'state' | 'projectMilestone' | 'relations' | 'pullRequests'> & Partial<Pick<NormalizedIssue, 'parent' | 'children'>>)[]

const db = getDb()
db.transaction(() => {
  cache.writeIssueCache(issues.map((issue) => ({
    id: issue.identifier, url: `https://example.com/issues/${issue.identifier}`,
    priority: 0, assignee: null, labels: [], parent: null, children: [],
    ...issue,
    project, createdAt: timestamp, updatedAt: timestamp,
    completedAt: issue.state.type === 'completed' ? timestamp : null,
  })))
  cache.writeLastSyncMs(now)
  cache.writeIssueTextBackfilled()
  cache.writeWorkflowStatesCached([...new Map(issues.map(({ state }) => [state.name, { id: state.name, ...state }])).values()])

  const stages = [
    ['plan', 'Plan', [], ['note']],
    ['implement', 'Implement', ['Done'], ['issue']],
    ['review', 'Code Review', ['In Review'], ['issue', 'pr']],
    ['verify', 'Verify', ['Todo'], ['issue', 'note']],
    ['release', 'Release', [], []],
    ['follow-up', 'Follow-up', [], []],
  ] as const
  for (const [order, [key, name, states, fields]] of stages.entries()) {
    db.run('INSERT INTO lifecycle_stage (key, name, sort_order, states, fields, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [key, name, order, JSON.stringify(states), JSON.stringify(fields), now, now])
  }
  db.run('INSERT INTO batch (id, name, stage_key, stage_entered_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [1, 'CSV export for Reports', 'review', now, now, now])
  for (const issue of issues.slice(0, 3)) {
    db.run('INSERT INTO batch_member (batch_id, identifier) VALUES (?, ?)', [1, issue.identifier])
  }
  db.run('INSERT INTO workstream_stage_note (batch_id, stage_key, body, updated_at) VALUES (?, ?, ?, ?)',
    [1, 'plan', 'Add CSV downloads to Reports using a streaming export.', now])
  db.run('INSERT INTO workstream_stage_note (batch_id, stage_key, body, updated_at) VALUES (?, ?, ?, ?)',
    [1, 'verify', 'Pending. Export 1 million rows after the download PR merges. Check row count and peak memory.', now])
})()
console.log(process.env.SQLITE_PATH)
