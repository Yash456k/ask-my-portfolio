const suggestions = [
  ['What does Yash do at AIVID?', 'M3 7h18v13H3zM8 7V4h8v3M3 12q9 5 18 0M12 13v3'],
  ['How does HiveNote work?', 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10'],
  ['How does NSK avoid double bookings?', 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6'],
  ['How does this chat find its sources?', 'M3 4q6-1 9 2 3-3 9-2v15q-6-1-9 2-3-3-9-2zM12 6v15'],
]

export function ChatWelcome({ onChoose }: { onChoose: (prompt: string) => void }) {
  return (
    <div className="chat-welcome">
      <svg className="chat-sunrise" viewBox="0 0 400 72" aria-hidden="true">
        <g transform="translate(200 29)" stroke="currentColor" strokeWidth="3">
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d="M0 -21V21" transform={`rotate(${i * 22.5})`} />
          ))}
        </g>
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            fill="none"
            stroke="currentColor"
            opacity={0.9 - i * 0.085}
            d={`M0 68 Q45 ${68 - i} 90 ${43 + i * 2} T200 ${53 + i * 1.6} T310 ${43 + i * 2} Q355 66 400 68`}
          />
        ))}
      </svg>
      <h2>
        Ask <em>my portfolio.</em>
      </h2>
      <p>Explore my work with answers drawn from my résumé and project notes.</p>
      <div className="prompt-grid">
        {suggestions.map(([prompt, icon]) => (
          <button type="button" key={prompt} onClick={() => onChoose(prompt)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon} />
            </svg>
            {prompt}
            <span aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
    </div>
  )
}
