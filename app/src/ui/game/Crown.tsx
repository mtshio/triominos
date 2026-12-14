import { pl } from '../../i18n/pl'

export function Crown() {
  return (
    <svg
      className="crown"
      viewBox="0 0 44 36"
      role="img"
      aria-label={pl.game.leading}
    >
      <path
        d="M4 12l9 8 9-16 9 16 9-8-3 20H7z"
        fill="#ffc531"
        stroke="#fff"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="4" r="3.5" fill="#fff" />
    </svg>
  )
}
