import type { Root } from 'mdast'
import { findAndReplace } from 'mdast-util-find-and-replace'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { sourcePassage } from '../lib/source'
import type { RetrievedChunk } from '../types'

// Work on Markdown text nodes so code, links and the raw conversation history stay intact.
function remarkCitations() {
  return (tree: Root) => {
    findAndReplace(
      tree,
      [/\[S([1-9]\d*)\]/g, (label: string, number: string) => ({
        type: 'link',
        url: '#source-' + number,
        data: { hProperties: { dataCitation: number } },
        children: [{ type: 'text', value: label }],
      })],
      { ignore: ['link', 'linkReference'] },
    )
  }
}

export function AnswerText({ content, chunks, onCite }: {
  content: string
  chunks: RetrievedChunk[]
  onCite: (index: number) => void
}) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkCitations]}
      components={{
        a({ node, children, href, title }) {
          const citation = node?.properties.dataCitation
          if (!citation) return <a href={href} title={title}>{children}</a>
          const index = Number(citation) - 1
          const source = chunks[index]
          if (!source) return <>{children}</>
          const passage = sourcePassage(source)
          return (
            <button
              type="button"
              className="citation"
              title={passage.title}
              aria-label={`Read source ${index + 1}: ${passage.title}`}
              onClick={() => onCite(index)}
            >
              {index + 1}
            </button>
          )
        },
      }}
    >
      {content}
    </ReactMarkdown>
  )
}
