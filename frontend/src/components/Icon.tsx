// Keep interface symbols out of the system emoji font, including on iOS.
const paths = {
  upRight: 'M5 19 19 5M6 5h13v13',
  downRight: 'M5 5l14 14M6 19h13V6',
  downLeft: 'M19 5 5 19M18 19H5V6',
  left: 'M21 12H3m8-8-8 8 8 8',
  right: 'M3 12h18m-8-8 8 8-8 8',
  up: 'M12 21V3m-8 8 8-8 8 8',
  down: 'M12 3v18m-8-8 8 8 8-8',
  reply: 'M4 4v7a4 4 0 0 0 4 4h12m-5-5 5 5-5 5',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  burst: 'M12 2v20M2 12h20M5 5l14 14M19 5 5 19',
  sparkle: 'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      className="ui-icon"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'burst' || name === 'sparkle' ? 1.6 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  )
}
