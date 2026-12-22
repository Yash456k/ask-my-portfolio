import { afterEach, expect, it, vi } from 'vitest'
import { fetchMergedPrs, groupByRepo } from './mergedPrs'

afterEach(() => vi.unstubAllGlobals())
const pr = (repo: string, number: number, mergedAt: string) => ({ repo, number, title: 't', url: 'u', mergedAt })

it('puts the repository with the most merges first, then the most recent', () => {
  const groups = groupByRepo([pr('a/a', 1, '2025-01-01'), pr('b/b', 2, '2026-01-01'), pr('c/c', 3, '2024-01-01'), pr('c/c', 4, '2024-02-01')])
  expect(groups.map((group) => group.repo)).toEqual(['c/c', 'b/b', 'a/a'])
  expect(groups[0].prs.map((item) => item.number)).toEqual([4, 3])
})

it('rejects a partial GitHub answer so the saved list stays on screen', async () => {
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ incomplete_results: true, items: [] })))
  await expect(fetchMergedPrs(new AbortController().signal)).rejects.toThrow('partial')
})
