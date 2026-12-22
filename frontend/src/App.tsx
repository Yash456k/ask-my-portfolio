import {
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { flushSync } from 'react-dom'
import { AnswerText } from './components/AnswerText'
import { ApiError, getConfig, streamChat } from './api'
import { AboutSection } from './components/AboutSection'
import { AllProjectsSection } from './components/AllProjectsSection'
import { OpenSourceSection } from './components/OpenSourceSection'
import { LandingSection } from './components/LandingSection'
import { SectionNavigator } from './components/SectionNavigator'
import { emotionColor } from './emotions'
import { ChatWelcome } from './components/ChatWelcome'
import { followUpFor } from './lib/prompts'
import { sourcePassage } from './lib/source'
import { useChatSize } from './lib/useChatSize'
import { WorkSection } from './components/WorkSection'
import { Icon } from './components/Icon'
import type {
  AssistantMessage,
  ConversationSignals,
  ChatMessage,
  EmbeddingConfirmation,
  HistoryItem,
  ModelOption,
  PlaygroundConfig,
  RetrievedChunk,
  StreamEvent,
} from './types'

const QUESTION_LIMIT = 500

type PortfolioRoute = 'home' | 'projects' | 'about' | 'open-source'

function routeFromPath(pathname: string): PortfolioRoute {
  if (pathname === '/projects' || pathname.startsWith('/projects/')) return 'projects'
  if (pathname === '/about' || pathname.startsWith('/about/')) return 'about'
  if (/^\/open-source\/?$/.test(pathname)) return 'open-source'
  return 'home'
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => unknown
}

function transitionInterface(update: () => void) {
  const transitionDocument = document as ViewTransitionDocument
  if (
    !transitionDocument.startViewTransition ||
    window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 850px), (pointer: coarse)').matches
  ) {
    update()
    return
  }
  transitionDocument.startViewTransition(() => flushSync(update))
}

const STORAGE_KEYS = {
  embedder: 'rag-playground:embedder',
  model: 'rag-playground:model',
  topK: 'rag-playground:v2:top-k',
  history: 'rag-playground:history-aware',
}

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`
}

function optionLabel(options: ModelOption[], id: string | null | undefined): string | undefined {
  if (!id) return undefined
  return options.find((option) => option.id === id)?.label
}

function storedChoice(key: string, options: ModelOption[], fallback: string): string {
  const stored = window.localStorage.getItem(key)
  return stored && options.some((option) => option.id === stored) ? stored : fallback
}

function updateAssistant(
  messages: ChatMessage[],
  messageId: string,
  update: (message: AssistantMessage) => AssistantMessage,
): ChatMessage[] {
  return messages.map((message) =>
    message.id === messageId && message.role === 'assistant' ? update(message) : message,
  )
}

function LoadingScreen({ error, onRetry }: { error?: string; onRetry: () => void }) {
  return (
    <div className="app-shell">
      <div className="background-art" aria-hidden="true">
        <span className="shape shape-one" />
        <span className="shape shape-two" />
        <span className="shape shape-three" />
      </div>
      <main className="load-state">
        <div className="load-orbit" aria-hidden="true">
          <span />
        </div>
        <p className="eyebrow">CONFIGURING RETRIEVAL GRAPH</p>
        <h1>{error ? 'The pipeline did not answer.' : 'Loading the model ladder…'}</h1>
        <p>{error ?? 'Fetching the live embedders and generation models from the API.'}</p>
        {error && (
          <button className="retry-button" type="button" onClick={onRetry}>
            Retry connection
          </button>
        )}
      </main>
    </div>
  )
}

type ModelControlsProps = {
  config: PlaygroundConfig
  embedderId: string
  modelId: string
  topK: number
  historyAware: boolean
  disabled: boolean
  compact?: boolean
  onEmbedderChange: (id: string) => void
  onModelChange: (id: string) => void
  onTopKChange: (value: number) => void
  onHistoryAwareChange: (value: boolean) => void
}

type ThemeSelectProps = {
  label: string
  options: ModelOption[]
  value: string
  disabled: boolean
  onChange: (id: string) => void
}

function ThemeSelect({ label, options, value, disabled, onChange }: ThemeSelectProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const selected = options.find((option) => option.id === value) ?? options[0]

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div className={`theme-select ${open ? 'is-open' : ''}`} ref={rootRef}>
      <span className="control-label">{label}:</span>
      <button
        className="select-trigger"
        type="button"
        aria-label={`${label}: ${selected?.label ?? value}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{selected?.label}</span>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="m2.5 4.5 3.5 3 3.5-3" />
        </svg>
      </button>
      {open && (
        <div className="select-menu" role="listbox" aria-label={label}>
          {options.map((option) => (
            <button
              type="button"
              role="option"
              aria-selected={option.id === value}
              key={option.id}
              onClick={() => {
                onChange(option.id)
                setOpen(false)
              }}
            >
              <span>{option.label}</span>
              <small>{option.description}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function ModelControls({
  config,
  embedderId,
  modelId,
  topK,
  historyAware,
  disabled,
  compact = false,
  onEmbedderChange,
  onModelChange,
  onTopKChange,
  onHistoryAwareChange,
}: ModelControlsProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const advancedRef = useRef<HTMLDetailsElement>(null)
  const embedder = config.embedders.find((item) => item.id === embedderId)
  const panelTitleId = compact ? 'model-panel-title-compact' : 'model-panel-title'

  useEffect(() => {
    if (!advancedOpen) return

    const closeOutside = (event: PointerEvent) => {
      if (!advancedRef.current?.contains(event.target as Node)) setAdvancedOpen(false)
    }
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setAdvancedOpen(false)
    }

    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [advancedOpen])

  return (
    <section className={`model-panel ${compact ? 'is-compact' : ''}`} aria-labelledby={panelTitleId}>
      <h2 className="visually-hidden" id={panelTitleId}>
        Choose the route
      </h2>
      <div className="model-grid">
        <ThemeSelect
          label="Embedding"
          options={config.embedders}
          value={embedderId}
          disabled={disabled}
          onChange={onEmbedderChange}
        />
        <ThemeSelect
          label="LLM"
          options={config.llms}
          value={modelId}
          disabled={disabled}
          onChange={onModelChange}
        />
      </div>
      {compact && (
        <details className="route-advanced" open={advancedOpen} ref={advancedRef}>
          <summary
            aria-label="Settings"
            aria-expanded={advancedOpen}
            onClick={(event) => {
              event.preventDefault()
              setAdvancedOpen((current) => !current)
            }}
          >
            <svg className="route-settings-icon" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 4h10M3 12h10M5.5 2.5v3M10.5 10.5v3" />
            </svg>
            <span>Settings</span>
          </summary>
          <div className="advanced-content">
            <label>
              Context
              <select
                value={topK}
                onChange={(event) => onTopKChange(Number(event.target.value))}
                disabled={disabled}
              >
                {config.retrieval.selectableTopK.map((value) => (
                  <option key={value} value={value}>
                    Top {value}
                  </option>
                ))}
              </select>
            </label>
            <label className="advanced-toggle">
              <input
                type="checkbox"
                checked={historyAware}
                onChange={(event) => onHistoryAwareChange(event.target.checked)}
                disabled={disabled}
              />
              Use recent questions for follow-ups
            </label>
            {embedder && (
              <span className="optimization-readout">
                {embedder.optimization.portfolioTuned ? 'Fine-tuned' : 'Baseline'} ·{' '}
                {embedder.optimization.queryTransform} · threshold {embedder.optimization.minimumScore.toFixed(2)}
              </span>
            )}
          </div>
        </details>
      )}
    </section>
  )
}

type SourceSelection = { answerId: string; index?: number }
type ShowSources = (id: string, index?: number) => void

function SourceCard({ chunk, index, expanded, onToggle }: {
  chunk: RetrievedChunk
  index: number
  expanded: boolean
  onToggle: () => void
}) {
  const { title, body } = sourcePassage(chunk)
  const preview = body
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^[ \t]*[-*+][ \t]+/gm, '• ')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)]\([^)]+\)/g, '$1')
    .replace(/\|/g, ' · ')
    .replace(/[ \t]+/g, ' ')
    .trim()

  return (
    <article className={`source-card${expanded ? ' is-selected' : ''}`}>
      <button className="source-title" type="button" aria-expanded={expanded} onClick={onToggle}>
        <span className="source-number">{index + 1}</span>
        <strong>{title}</strong>
        <span aria-hidden="true">{expanded ? '−' : '+'}</span>
      </button>
      <span className="source-file">{chunk.source}</span>
      <p>{preview}</p>
      <footer className="source-meta">
        <span>Source {index + 1}</span>
        <strong aria-label={`Similarity score ${chunk.score.toFixed(2)}`}>Score: {chunk.score.toFixed(2)}</strong>
      </footer>
    </article>
  )
}

function RetrievedRail({
  chunks,
  selection,
  onShowSources,
  embedding,
  pendingEmbedding,
  retrievalMs,
  emotions,
  onToggle,
}: {
  chunks: RetrievedChunk[]
  selection: SourceSelection
  onShowSources: ShowSources
  embedding?: EmbeddingConfirmation
  pendingEmbedding?: string
  retrievalMs?: number
  emotions?: ConversationSignals['emotions']
  onToggle?: () => void
}) {
  const listRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const card = list.querySelector<HTMLElement>('.is-selected')
    if (card) {
      list.scrollTop += card.getBoundingClientRect().top - list.getBoundingClientRect().top
      card.querySelector('button')?.focus({ preventScroll: true })
    }
  }, [selection])

  const retrievalLabel = retrievalMs === undefined ? undefined : `${Math.round(retrievalMs)} ms retrieval`
  const confirmationLabel = embedding
    ? embedding.kind === 'jev'
      ? 'Retrieval confirmed'
      : embedding.fallbackFrom
        ? 'Jev unavailable · fallback'
        : 'Embedding confirmed'
    : pendingEmbedding
      ? 'Request received'
      : 'Sources found'
  const confirmationValue = embedding
    ? embedding.kind === 'jev'
      ? `${embedding.label} · read ${embedding.chunksRead ?? 0} chunks`
      : `${embedding.label} · ${embedding.vectorDimensions}D`
    : pendingEmbedding
      ? `${pendingEmbedding} · embedding queued`
      : 'Referenced passages'

  const toggleOnPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    onToggle?.()
  }

  const toggleFromKeyboard = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    if (event.detail === 0) onToggle?.()
  }

  return (
    <aside className={`source-rail ${onToggle ? 'is-expanded' : ''}`} aria-label="Retrieved chunks">
      <div className={`embedding-confirmation ${embedding ? 'is-confirmed' : ''}`} role="status">
        <span aria-hidden="true" />
        <div>
          <small>{confirmationLabel}</small>
          <strong>{confirmationValue}</strong>
        </div>
      </div>
      {emotions && emotions.length > 0 && (
        <div className="emotion-reading" role="status">
          <small>Visitor emotion</small>
          <EmotionTags emotions={emotions} />
        </div>
      )}
      <header className="rail-heading">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3.5 5.5c3-.8 5.8-.2 8.5 1.7v12c-2.7-1.9-5.5-2.5-8.5-1.7zM20.5 5.5c-3-.8-5.8-.2-8.5 1.7v12c2.7-1.9 5.5-2.5 8.5-1.7z" />
        </svg>
        <h2>Sources</h2>
        {retrievalLabel && <span className="retrieval-time">{retrievalLabel}</span>}
        {onToggle && (
          <button
            className="evidence-close"
            type="button"
            onPointerDown={toggleOnPointerDown}
            onClick={toggleFromKeyboard}
            aria-label="Close sources"
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="m8 2.5-3.5 3.5L8 9.5" />
            </svg>
          </button>
        )}
      </header>
      <div className="source-list" ref={listRef}>
        {chunks.map((chunk, index) => (
          <SourceCard
            key={`${chunk.id ?? chunk.source}-${index}`}
            chunk={chunk}
            index={index}
            expanded={selection.index === index}
            onToggle={() => onShowSources(selection.answerId, selection.index === index ? undefined : index)}
          />
        ))}
        {chunks.length === 0 && (
          <p className="source-empty">Evidence will appear when retrieval completes.</p>
        )}
      </div>
    </aside>
  )
}

const INTENT_LABELS: Record<ConversationSignals['intent'], string> = {
  facts: 'Factual',
  judgment: 'Evaluative',
  challenge: 'Challenging',
  contact: 'Contact',
  small_talk: 'Small talk',
  off_topic: 'Off-topic',
  manipulation: 'Manipulation',
}
const COVERAGE_LABELS: Record<ConversationSignals['coverage'], string> = {
  direct: 'In portfolio',
  partial: 'Partly in portfolio',
  none: 'Not in portfolio',
}

const confidence = (value: number) => `Jev · ${Math.round(value * 100)}% confident`

// Jev reads each visitor message on its own request: what they want, how they sound,
// whether the portfolio covers it, and how the conversation is going so far.
function AnswerSignals({ signals }: { signals: ConversationSignals }) {
  const mood = signals.mood < 0.35 ? 'low' : signals.mood < 0.65 ? 'mid' : 'high'
  const moodLabel = mood === 'low' ? 'going badly' : mood === 'mid' ? 'neutral' : 'going well'
  return (
    <span className="answer-signals" aria-label="Conversation signals from Jev">
      <span className="signal-chip" title={confidence(signals.intentConfidence)}>
        {INTENT_LABELS[signals.intent]}
      </span>
      <span
        className={`signal-chip coverage-${signals.coverage}`}
        title={`Jev · ${Math.round(signals.noneProbability * 100)}% not covered`}
      >
        {COVERAGE_LABELS[signals.coverage]}
      </span>
      <span
        className={`signal-mood mood-${mood}`}
        title={`Chat mood: ${moodLabel}`}
        aria-label={`Chat mood: ${moodLabel}`}
      >
        Mood
        <i aria-hidden="true">
          <b style={{ width: `${Math.max(6, signals.mood * 100)}%` }} />
        </i>
      </span>
    </span>
  )
}

// The emotions Jev read in the visitor's latest message.
function EmotionTags({ emotions }: { emotions: ConversationSignals['emotions'] }) {
  return (
    <span className="emotion-tags" aria-label={`Jev read: ${emotions.map((e) => e.name).join(' and ')}`}>
      {emotions.map((emotion) => (
        <span
          className="emotion-tag"
          key={emotion.name}
          style={{ '--emotion': emotionColor(emotion.name) } as CSSProperties}
          title={`Jev · ${Math.round(emotion.probability * 100)}%`}
        >
          <i aria-hidden="true" />
          {emotion.name[0].toUpperCase() + emotion.name.slice(1)}
        </span>
      ))}
    </span>
  )
}

const AssistantAnswer = memo(function AssistantAnswer({
  message,
  onShowSources,
}: {
  message: AssistantMessage
  onShowSources: ShowSources
}) {
  const isWorking = message.status === 'retrieving' || message.status === 'streaming'
  const servedLabel =
    message.servedModelLabel ??
    (message.status === 'complete' && !message.servedModelId ? 'Local corpus guard' : 'Awaiting provider')

  return (
    <article className={`message assistant-message is-${message.status}`} aria-label="RAG answer">
      <div className="assistant-orb" aria-hidden="true">
        <Icon name="sparkle" />
      </div>
      <div className="assistant-content">
        <div className="answer-copy" aria-live="polite" aria-busy={isWorking}>
          {message.content ? (
            <>
              <AnswerText
                content={message.content}
                chunks={message.chunks}
                onCite={(index) => onShowSources(message.id, index)}
              />
              {isWorking && <span className="stream-cursor" aria-hidden="true" />}
            </>
          ) : message.status === 'error' ? null : (
            <div className="thinking-line">
              <span />
              <span />
              <span />
              <em>Looking through Yash&apos;s notes…</em>
            </div>
          )}
          {message.error && (
            <div className="answer-error" role="alert">
              <strong>Request stopped</strong>
              <span>{message.error}</span>
            </div>
          )}
        </div>
        <div className="answer-tools">
          {message.chunks.length > 0 && (
            <button className="answer-sources" type="button" onClick={() => onShowSources(message.id)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3.5 5.5c3-.8 5.8-.2 8.5 1.7v12c-2.7-1.9-5.5-2.5-8.5-1.7zM20.5 5.5c-3-.8-5.8-.2-8.5 1.7v12c2.7-1.9 5.5-2.5 8.5-1.7z" />
              </svg>
              {message.chunks.length} {message.chunks.length === 1 ? 'source' : 'sources'}
            </button>
          )}
          {!isWorking && (
            <details className="answer-details">
              <summary>Answer details</summary>
              <div className="message-meta">
                <span>{servedLabel}{message.fallbackUsed ? ' · fallback' : ''}</span>
                {message.latencies.totalMs !== undefined && <span>{Math.round(message.latencies.totalMs)} ms</span>}
              </div>
              {message.signals && <AnswerSignals signals={message.signals} />}
            </details>
          )}
        </div>
      </div>
    </article>
  )
})

function ChatTranscript({
  messages,
  onShowSources,
}: {
  messages: ChatMessage[]
  onShowSources: ShowSources
}) {
  return (
    <div className="transcript">
      {messages.map((message) =>
        message.role === 'user' ? (
          <article className="message user-message" key={message.id} aria-label="Your question">
            <p>{message.content}</p>
          </article>
        ) : (
          <AssistantAnswer key={message.id} message={message} onShowSources={onShowSources} />
        ),
      )}
    </div>
  )
}

type ComposerProps = {
  value: string
  disabled: boolean
  expanded: boolean
  onChange: (value: string) => void
  onSubmit: () => void
  onEngage: () => void
  inputRef: React.RefObject<HTMLTextAreaElement | null>
}

function Composer({ value, disabled, expanded, onChange, onSubmit, onEngage, inputRef }: ComposerProps) {
  const canSubmit = value.trim().length >= 2 && !disabled

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (canSubmit) onSubmit()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      if (canSubmit) onSubmit()
    }
  }

  return (
    <form className="composer" onSubmit={submit} aria-label="Ask Yash's portfolio">
      <label className="visually-hidden" htmlFor="question-input">
        Ask about Yash
      </label>
      <div className="composer-input">
        <textarea
          id="question-input"
          ref={inputRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={onEngage}
          placeholder="Ask about my work…"
          rows={1}
          maxLength={QUESTION_LIMIT}
          disabled={disabled}
          aria-describedby={
            expanded ? 'composer-help composer-count composer-notice' : 'composer-help composer-count'
          }
        />
        <button type="submit" disabled={!canSubmit} aria-label="Send question">
          <span className="visually-hidden">{disabled ? 'Working' : 'Send'}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 3 10.5 13.5M21 3l-6.8 18-3.7-7.5L3 9.8 21 3Z" />
          </svg>
        </button>
      </div>
      {expanded && (
        <p id="composer-notice" className="composer-notice">
          Questions and answers are saved to improve this portfolio.
        </p>
      )}
      <div className="composer-meta">
        <span id="composer-help">Enter to send · Shift + Enter for a new line</span>
        <span id="composer-count" className={value.length > QUESTION_LIMIT * 0.9 ? 'near-limit' : ''}>
          {value.length}/{QUESTION_LIMIT}
        </span>
      </div>
    </form>
  )
}

// Typing and streamed replies do not change the graph or either project slider.
const PortfolioSections = memo(function PortfolioSections({ navigate }: { navigate: (path: string) => void }) {
  return (
    <>
      <SectionNavigator />
      <LandingSection onNavigate={navigate} />
      <WorkSection onNavigate={navigate} />
    </>
  )
})

function App() {
  const [route, setRoute] = useState<PortfolioRoute>(() => routeFromPath(window.location.pathname))
  const [config, setConfig] = useState<PlaygroundConfig | null>(null)
  const [configError, setConfigError] = useState<string>()
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [embedderId, setEmbedderId] = useState('')
  const [modelId, setModelId] = useState('')
  const [topK, setTopK] = useState(3)
  const [historyAware, setHistoryAware] = useState(true)
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const { expanded: workspaceOpen, resize, cardRef } = useChatSize()
  const followAnswer = useRef(true)
  const sourceTrigger = useRef<HTMLElement | null>(null)
  const [selection, setSelection] = useState<SourceSelection | null>(null)
  const evidenceOpen = workspaceOpen && selection !== null
  const chatScrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const activeRequest = useRef<AbortController | null>(null)

  const navigate = useCallback((path: string) => {
    const destination = new URL(path, window.location.origin)
    const nextRoute = routeFromPath(destination.pathname)

    transitionInterface(() => {
      window.history.pushState({}, '', `${destination.pathname}${destination.search}${destination.hash}`)
      setRoute(nextRoute)
    })
  }, [])

  useEffect(() => {
    const syncRoute = () => setRoute(routeFromPath(window.location.pathname))
    window.addEventListener('popstate', syncRoute)
    return () => window.removeEventListener('popstate', syncRoute)
  }, [])

  useEffect(() => {
    document.title =
      route === 'projects'
        ? 'Projects · Yash Khambhatta'
        : route === 'about'
          ? 'About · Yash Khambhatta'
          : route === 'open-source'
            ? 'Open source · Yash Khambhatta'
            : 'Yash Khambhatta · Portfolio'
  }, [route])

  // Position a newly mounted route before paint. Same-page links use native anchors.
  useLayoutEffect(() => {
    if (route !== 'home') {
      document.querySelector<HTMLElement>('.route-page-shell')?.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    const hash = window.location.hash.slice(1)
    if (hash) document.getElementById(hash)?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [route])

  useEffect(() => {
    const controller = new AbortController()

    void getConfig(controller.signal)
      .then((nextConfig) => {
        const nextEmbedder = storedChoice(
          STORAGE_KEYS.embedder,
          nextConfig.embedders,
          nextConfig.defaults.embedder,
        )
        const nextModel = storedChoice(STORAGE_KEYS.model, nextConfig.llms, nextConfig.defaults.llm)
        setConfig(nextConfig)
        setEmbedderId(nextEmbedder)
        setModelId(nextModel)
        const savedTopK = Number(window.localStorage.getItem(STORAGE_KEYS.topK))
        setTopK(nextConfig.retrieval.selectableTopK.includes(savedTopK) ? savedTopK : nextConfig.retrieval.topK)
        setHistoryAware(window.localStorage.getItem(STORAGE_KEYS.history) !== 'false')
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setConfigError(error instanceof Error ? error.message : 'The model configuration could not be loaded.')
      })

    return () => controller.abort()
  }, [loadAttempt])

  useLayoutEffect(() => {
    const chat = chatScrollRef.current
    if (chat && messages.length && followAnswer.current) chat.scrollTop = chat.scrollHeight
  }, [messages, workspaceOpen, evidenceOpen])

  useEffect(
    () => () => {
      activeRequest.current?.abort()
    },
    [],
  )

  const selectedEmbedder = useMemo(
    () => config?.embedders.find((item) => item.id === embedderId),
    [config, embedderId],
  )
  const selectedModel = useMemo(() => config?.llms.find((item) => item.id === modelId), [config, modelId])
  const latestAssistant = useMemo(
    () =>
      messages.reduce<AssistantMessage | undefined>(
        (latest, message) => (message.role === 'assistant' ? message : latest),
        undefined,
      ),
    [messages],
  )
  const hasConversation = messages.length > 0
  const sourceAnswer =
    messages.find(
      (message): message is AssistantMessage => message.role === 'assistant' && message.id === selection?.answerId,
    ) ?? latestAssistant
  const railChunks = sourceAnswer?.chunks ?? []

  const openWorkspace = useCallback(() => resize(true), [resize])

  const choosePrompt = (prompt: string) => {
    setQuestion(prompt)
    openWorkspace()
    inputRef.current?.focus({ preventScroll: true })
  }
  const lastQuestion = messages.at(-2)
  const followUp =
    workspaceOpen &&
    !question &&
    lastQuestion?.role === 'user' &&
    latestAssistant?.status === 'complete' &&
    latestAssistant.servedModelId &&
    latestAssistant.chunks.length > 0
      ? followUpFor(lastQuestion.content)
      : undefined

  const minimize = useCallback(() => {
    inputRef.current?.blur()
    sourceTrigger.current = null
    setSelection(null)
    resize(false)
  }, [resize])

  const showSources = useCallback(
    (answerId: string, index?: number) => {
      const trigger = document.activeElement
      if (trigger instanceof HTMLElement && trigger.closest('.answer-tools, .answer-copy')) {
        sourceTrigger.current = trigger
      }
      openWorkspace()
      setSelection({ answerId, index })
    },
    [openWorkspace],
  )

  useEffect(() => {
    if (!workspaceOpen || question.trim() || messages.length > 0 || isStreaming) return

    const collapseEmptyWorkspace = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest('.portfolio-card')) return
      minimize()
    }

    document.addEventListener('pointerdown', collapseEmptyWorkspace)
    return () => document.removeEventListener('pointerdown', collapseEmptyWorkspace)
  }, [isStreaming, messages.length, minimize, question, workspaceOpen])

  const clearChat = useCallback(() => {
    activeRequest.current?.abort()
    activeRequest.current = null
    inputRef.current?.blur()
    if (chatScrollRef.current) chatScrollRef.current.scrollTop = 0
    setMessages([])
    setQuestion('')
    setIsStreaming(false)
    minimize()
  }, [minimize])

  const toggleEvidence = () => {
    if (evidenceOpen) {
      setSelection(null)
      sourceTrigger.current?.focus({ preventScroll: true })
      sourceTrigger.current = null
    } else if (latestAssistant) {
      sourceTrigger.current = cardRef.current?.querySelector('.show-sources') ?? null
      setSelection({ answerId: latestAssistant.id })
    }
  }

  const chooseEmbedder = useCallback((id: string) => {
    setEmbedderId(id)
    window.localStorage.setItem(STORAGE_KEYS.embedder, id)
  }, [])

  const chooseModel = useCallback((id: string) => {
    setModelId(id)
    window.localStorage.setItem(STORAGE_KEYS.model, id)
  }, [])

  const chooseTopK = useCallback((value: number) => {
    setTopK(value)
    window.localStorage.setItem(STORAGE_KEYS.topK, String(value))
  }, [])

  const chooseHistoryAware = useCallback((value: boolean) => {
    setHistoryAware(value)
    window.localStorage.setItem(STORAGE_KEYS.history, String(value))
  }, [])

  const submitQuestion = useCallback(async () => {
    const cleanQuestion = question.trim().replace(/\s+/g, ' ')
    if (!config || !selectedEmbedder || !selectedModel || cleanQuestion.length < 2 || isStreaming) {
      return
    }

    const history: HistoryItem[] = messages
      .filter((message) => message.content.trim())
      .slice(-6)
      .map((message) => ({ role: message.role, content: message.content.slice(0, 700) }))
    const userMessage: ChatMessage = {
      id: newId('user'),
      role: 'user',
      content: cleanQuestion,
    }
    const answerId = newId('answer')
    const assistantMessage: AssistantMessage = {
      id: answerId,
      role: 'assistant',
      content: '',
      status: 'retrieving',
      embedderId,
      embedderLabel: selectedEmbedder.label,
      topK,
      historyAware,
      requestedModelId: modelId,
      requestedModelLabel: selectedModel.label,
      fallbackUsed: false,
      attempts: [],
      chunks: [],
      latencies: {},
    }
    const controller = new AbortController()
    activeRequest.current = controller
    followAnswer.current = true
    sourceTrigger.current = null
    openWorkspace()
    setSelection(null)
    setQuestion('')
    setIsStreaming(true)
    setMessages((current) => [...current, userMessage, assistantMessage])
    let terminalEventSeen = false
    let tokenBuffer = ''
    let frame: number | undefined
    // Each batch triggers one Markdown render, even when several tokens arrive together.
    const flushTokens = () => {
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      const text = tokenBuffer
      tokenBuffer = ''
      if (!text || controller.signal.aborted) return
      setMessages((current) =>
        updateAssistant(current, answerId, (answer) => ({
          ...answer,
          status: 'streaming',
          content: answer.content + text,
        })),
      )
    }

    const handleEvent = (event: StreamEvent) => {
      if (controller.signal.aborted) return
      if (event.type === 'token') {
        tokenBuffer += event.token
        frame ??= requestAnimationFrame(flushTokens)
        return
      }
      flushTokens()
      if (event.type === 'done' || event.type === 'error') terminalEventSeen = true
      setMessages((current) =>
        updateAssistant(current, answerId, (answer) => {
          switch (event.type) {
            case 'meta':
              return { ...answer, requestId: event.requestId }
            case 'embedding':
              return {
                ...answer,
                embedding: {
                  embedder: event.embedder,
                  label: event.label,
                  kind: event.kind,
                  dimensions: event.dimensions,
                  vectorDimensions: event.vectorDimensions,
                  embeddingMs: event.embeddingMs,
                  chunksRead: event.chunksRead,
                  fallbackFrom: event.fallbackFrom,
                },
                latencies: { ...answer.latencies, embeddingMs: event.embeddingMs },
              }
            case 'sources':
              return { ...answer, chunks: event.chunks, latencies: event.latencies }
            case 'model':
              return {
                ...answer,
                status: 'streaming',
                servedModelId: event.servedModel,
                servedModelLabel: optionLabel(config.llms, event.servedModel) ?? event.servedModel,
                fallbackUsed: event.fallbackUsed,
                attempts: event.attempts,
              }
            case 'signals':
              return {
                ...answer,
                signals: {
                  intent: event.intent,
                  intentConfidence: event.intentConfidence,
                  emotions: event.emotions,
                  mood: event.mood,
                  coverage: event.coverage,
                  noneProbability: event.noneProbability,
                },
              }
            case 'done':
              return {
                ...answer,
                status: 'complete',
                requestId: event.requestId,
                servedModelId: event.servedModel,
                servedModelLabel:
                  optionLabel(config.llms, event.servedModel) ?? event.servedModel ?? answer.servedModelLabel,
                fallbackUsed: event.fallbackUsed,
                attempts: event.attempts,
                latencies: event.latencies,
              }
            case 'error':
              return { ...answer, status: 'error', error: event.message }
            case 'usage':
              return answer
            default:
              // Newer servers may add event types; an unknown one must never drop the answer.
              return answer
          }
        }),
      )
    }

    try {
      await streamChat(
        {
          question: cleanQuestion,
          embedder: embedderId,
          model: modelId,
          history,
          topK,
          useHistory: historyAware,
        },
        handleEvent,
        controller.signal,
      )
      flushTokens()
      if (!terminalEventSeen) {
        setMessages((current) =>
          updateAssistant(current, answerId, (answer) => ({
            ...answer,
            status: 'error',
            error: 'The answer stream ended before the pipeline sent its completion signal.',
          })),
        )
      }
    } catch (error) {
      flushTokens()
      if (error instanceof DOMException && error.name === 'AbortError') return
      const message =
        error instanceof ApiError || error instanceof Error ? error.message : 'The request could not be completed.'
      setMessages((current) =>
        updateAssistant(current, answerId, (answer) => ({ ...answer, status: 'error', error: message })),
      )
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null
        setIsStreaming(false)
        requestAnimationFrame(() => {
          const input = inputRef.current
          if (!input || controller.signal.aborted || !input.closest('.portfolio-card.is-active')) return
          const bounds = input.getBoundingClientRect()
          if (bounds.top >= 0 && bounds.bottom <= window.innerHeight && document.activeElement === document.body) {
            input.focus({ preventScroll: true })
          }
        })
      }
    }
  }, [
    config,
    embedderId,
    historyAware,
    isStreaming,
    messages,
    modelId,
    openWorkspace,
    question,
    selectedEmbedder,
    selectedModel,
    topK,
  ])

  if (route === 'projects') {
    return (
      <div className="route-page-shell">
        <AllProjectsSection onNavigate={navigate} />
      </div>
    )
  }

  if (route === 'open-source') {
    return (
      <div className="route-page-shell">
        <OpenSourceSection onNavigate={navigate} />
      </div>
    )
  }

  if (route === 'about') {
    return (
      <div className="route-page-shell">
        <AboutSection onNavigate={navigate} />
      </div>
    )
  }

  return (
    <div className="portfolio-site">
      <PortfolioSections navigate={navigate} />
      <section className="portfolio-section rag-section" id="playground" aria-label="Interactive RAG playground">
        {config ? (
          <div className={`app-shell ${workspaceOpen ? 'is-active' : ''}`}>
            <main
              ref={cardRef}
              onClick={(event) => {
                if (workspaceOpen || (event.target as Element).closest('button, a, textarea, summary, select'))
                  return
                openWorkspace()
                inputRef.current?.focus({ preventScroll: true })
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Escape' || !workspaceOpen) return
                if (event.currentTarget.querySelector('.route-advanced[open], .select-menu')) return
                if (evidenceOpen) toggleEvidence()
                else minimize()
              }}
              className={`portfolio-card ${workspaceOpen ? 'is-active' : ''} ${evidenceOpen ? 'evidence-open' : ''}`}
            >
              <section
                className={`chat-column ${workspaceOpen ? 'is-active' : ''}`}
                aria-labelledby="page-title-chat"
              >
                <div className="header-stage">
                  <header className="portfolio-chat-bar">
                    <h2 id="page-title-chat">
                      <span aria-hidden="true"><Icon name="burst" /></span> Portfolio AI
                    </h2>
                    {workspaceOpen && (
                      <ModelControls
                        compact
                        config={config}
                        embedderId={embedderId}
                        modelId={modelId}
                        topK={topK}
                        historyAware={historyAware}
                        disabled={isStreaming}
                        onEmbedderChange={chooseEmbedder}
                        onModelChange={chooseModel}
                        onTopKChange={chooseTopK}
                        onHistoryAwareChange={chooseHistoryAware}
                      />
                    )}
                    <div className="chat-tools">
                      {workspaceOpen && railChunks.length > 0 && (
                        <button
                          type="button"
                          className="show-sources"
                          onClick={toggleEvidence}
                          aria-expanded={evidenceOpen}
                        >
                          Sources <span>{railChunks.length}</span>
                        </button>
                      )}
                      <button
                        className="clear-chat is-active"
                        type="button"
                        aria-label="Clear chat"
                        onClick={clearChat}
                        disabled={messages.length === 0 && !question}
                      >
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="M3 8a5 5 0 1 0 1.45-3.53M3 3.5v3h3" />
                        </svg>
                        <span>Clear chat</span>
                      </button>
                      <button
                        type="button"
                        className="chat-resize"
                        aria-expanded={workspaceOpen}
                        aria-label={workspaceOpen ? 'Minimize chat' : 'Expand chat'}
                        title={workspaceOpen ? 'Minimize chat' : 'Expand chat'}
                        onClick={() => {
                          if (workspaceOpen) minimize()
                          else {
                            openWorkspace()
                            inputRef.current?.focus({ preventScroll: true })
                          }
                        }}
                      >
                        <svg
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path
                            d={
                              workspaceOpen
                                ? 'M17 3l-6 6m0-5v5h5M3 17l6-6m0 5v-5H4'
                                : 'M11 9l6-6m-5 0h5v5M9 11l-6 6m5 0H3v-5'
                            }
                          />
                        </svg>
                        {!workspaceOpen && <span>Expand</span>}
                      </button>
                    </div>
                  </header>
                </div>
                <div
                  className="chat-scroll"
                  ref={chatScrollRef}
                  onScroll={({ currentTarget: chat }) => {
                    followAnswer.current = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 48
                  }}
                >
                  {hasConversation ? (
                    <>
                      <ChatTranscript messages={messages} onShowSources={showSources} />
                      {followUp && (
                        <div className="follow-up">
                          <button type="button" onClick={() => choosePrompt(followUp)}>
                            <span aria-hidden="true"><Icon name="reply" /></span> {followUp}
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <ChatWelcome onChoose={choosePrompt} />
                  )}
                </div>
                <Composer
                  value={question}
                  disabled={isStreaming}
                  expanded={workspaceOpen}
                  onChange={setQuestion}
                  onSubmit={() => void submitQuestion()}
                  onEngage={openWorkspace}
                  inputRef={inputRef}
                />
              </section>
              {evidenceOpen && (
                <RetrievedRail
                  key={selection.answerId}
                  chunks={railChunks}
                  selection={selection}
                  onShowSources={showSources}
                  embedding={sourceAnswer?.embedding}
                  pendingEmbedding={
                    isStreaming && sourceAnswer && !sourceAnswer.embedding ? sourceAnswer.embedderLabel : undefined
                  }
                  retrievalMs={sourceAnswer?.latencies.retrievalMs}
                  emotions={sourceAnswer?.signals?.emotions}
                  onToggle={toggleEvidence}
                />
              )}
            </main>
          </div>
        ) : (
          <LoadingScreen
            error={configError}
            onRetry={() => {
              setConfigError(undefined)
              setLoadAttempt((attempt) => attempt + 1)
            }}
          />
        )}
      </section>
    </div>
  )
}

export default App
