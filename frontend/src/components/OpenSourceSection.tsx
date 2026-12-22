import { useEffect, useState } from 'react'
import { fetchMergedPrs, GITHUB_LIST, groupByRepo, savedPrs } from '../lib/mergedPrs'
import { Icon } from './Icon'

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

type OpenSourceSectionProps = {
  onNavigate: (path: string) => void
}

export function OpenSourceSection({ onNavigate }: OpenSourceSectionProps) {
  const [prs, setPrs] = useState(savedPrs)
  const groups = groupByRepo(prs)

  // The saved list paints first. GitHub's own answer replaces it when it arrives.
  useEffect(() => {
    const controller = new AbortController()
    fetchMergedPrs(controller.signal).then(setPrs, () => {})
    return () => controller.abort()
  }, [])

  const home = (event: { preventDefault: () => void }) => {
    event.preventDefault()
    onNavigate('/')
  }

  return (
    <section className="portfolio-section all-projects-section open-source-section" id="open-source" aria-labelledby="open-source-title">
      <header className="section-header all-projects-header">
        <p>Open source</p>
        <a className="route-header-home" href="/" onClick={home}>
          <span aria-hidden="true"><Icon name="left" /></span> Home
        </a>
      </header>

      <div className="all-projects-layout">
        <div className="all-projects-intro">
          <h2 id="open-source-title">Merged into<br /><em>other people’s code.</em></h2>
          <p>
            {prs.length} pull requests across {groups.length} projects. The list comes from GitHub, so it updates when something new is merged.
          </p>
          <a className="open-source-all" href={GITHUB_LIST} target="_blank" rel="noreferrer">
            Check it on GitHub <span aria-hidden="true"><Icon name="upRight" /></span>
          </a>
        </div>

        <div className="open-source-list">
          {groups.map((group) => (
            <article key={group.repo}>
              <header>
                <h3><a href={`https://github.com/${group.repo}`} target="_blank" rel="noreferrer">{group.repo.split('/')[0]}/<wbr />{group.repo.split('/')[1]}</a></h3>
                <span>{group.prs.length} merged</span>
              </header>
              <ul>
                {group.prs.map((pr) => (
                  <li key={pr.url}>
                    <a href={pr.url} target="_blank" rel="noreferrer">{pr.title}</a>
                    <time dateTime={pr.mergedAt}>{day.format(new Date(pr.mergedAt))}</time>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
