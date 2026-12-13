import type { RetrievedChunk } from '../types'

// Manually curated chunks start with the topic added by the ingestion pipeline.
export function sourcePassage(chunk: RetrievedChunk) {
  const prefix = /^Topic: (.+)\r?\n\r?\n/.exec(chunk.content)
  return {
    title: prefix?.[1] ?? chunk.title,
    body: prefix ? chunk.content.slice(prefix[0].length) : chunk.content,
  }
}
