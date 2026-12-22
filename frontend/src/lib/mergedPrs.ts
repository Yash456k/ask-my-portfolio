import snapshot from '../data/merged-prs.json'

export type MergedPr = { repo: string; number: number; title: string; url: string; mergedAt: string }
export type RepoGroup = { repo: string; prs: MergedPr[] }

// Pull requests merged into other people's public repositories. Own accounts and two small docs fixes are left out.
const QUERY = [
  'is:pr is:public is:merged author:Yash456k -user:Yash456k -user:yashopenclaw',
  '-repo:recodehive/recode-website -repo:subhashchy/The-Accidental-CTO',
].join(' ')
export const GITHUB_LIST = `https://github.com/search?type=pullrequests&q=${encodeURIComponent(QUERY)}`

export const savedPrs: readonly MergedPr[] = snapshot

type SearchItem = {
  repository_url: string
  number: number
  title: string
  html_url: string
  pull_request?: { merged_at?: string | null }
}

export async function fetchMergedPrs(signal: AbortSignal): Promise<MergedPr[]> {
  const response = await fetch(
    `https://api.github.com/search/issues?per_page=100&q=${encodeURIComponent(QUERY)}`,
    { signal, headers: { Accept: 'application/vnd.github+json' } },
  )
  if (!response.ok) throw new Error(`GitHub returned ${response.status}`)
  const body = (await response.json()) as { incomplete_results: boolean; items: SearchItem[] }
  if (body.incomplete_results || body.items.length === 0) throw new Error('GitHub returned a partial list')
  return body.items.flatMap((item) => {
    const mergedAt = item.pull_request?.merged_at
    const repo = item.repository_url.split('/repos/')[1]
    return mergedAt && repo ? [{ repo, number: item.number, title: item.title, url: item.html_url, mergedAt }] : []
  })
}

/** Most merged first, then most recent. */
export function groupByRepo(prs: readonly MergedPr[]): RepoGroup[] {
  const groups = new Map<string, MergedPr[]>()
  for (const pr of [...prs].sort((a, b) => b.mergedAt.localeCompare(a.mergedAt))) {
    groups.set(pr.repo, [...(groups.get(pr.repo) ?? []), pr])
  }
  return [...groups]
    .map(([repo, list]) => ({ repo, prs: list }))
    .sort((a, b) => b.prs.length - a.prs.length || b.prs[0].mergedAt.localeCompare(a.prs[0].mergedAt))
}
