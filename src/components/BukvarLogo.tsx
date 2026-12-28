import { GAME_TITLE } from '../constants/strings'

export const BukvarLogo = ({ winter }: { winter: boolean }) => (
  <h1 className="relative ml-2.5 flex grow items-center gap-[0.3em] text-[1.4375rem] font-[750] leading-[1.2] tracking-[-0.04em] text-[#132042] dark:text-[#f8fafc]">
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      width="1.13em"
      height="1.13em"
      className="shrink-0"
    >
      <path
        className="fill-[#1d4ed8] dark:fill-[#8fbaff]"
        d="M4 20Q27 14 47 29v58Q28 73 4 79ZM96 49V79Q72 73 53 87V29Q62 22 69 21Z"
      />
      <path
        className="fill-[#e9a408] dark:fill-[#ffd44e]"
        d="M74 18Q84 16 96 20V42Z"
      />
      <g className="fill-white dark:fill-[#132c5c]">
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            transform={`translate(${16 + 10 * i} ${34 + 12 * i}) scale(.84)`}
            d="m0-7 2 4.5 5 .4-3.8 3.4 1.1 5L0 3.7l-4.3 2.6 1.1-5L-7-2.1l5-.4Z"
          />
        ))}
      </g>
    </svg>
    {winter && (
      <svg
        aria-hidden="true"
        className="absolute pointer-events-none -top-[0.42em] -left-[0.08em]"
        width="0.85em"
        height="0.85em"
        viewBox="0 0 24 24"
        fill="none"
      >
        <path
          d="M4,18 Q2,18 2,16 L6,8 Q12,4 18,10 L16,16 Q16,18 14,18 Z"
          fill="#e53935"
        />
        <ellipse cx="18" cy="8" rx="3" ry="3" fill="white" />
        <path
          d="M2,16 Q2,19 5,19 L13,19 Q16,19 16,16"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    )}
    {GAME_TITLE}
  </h1>
)
