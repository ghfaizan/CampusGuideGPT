import type { SVGProps } from "react"

export function LogoMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width={24} height={24} viewBox="0 0 512 512" aria-hidden {...props}>
      <g fill="var(--logo-bubble)" stroke="var(--logo-bubble)" strokeLinejoin="round" strokeWidth={16}>
        <circle cx="257" cy="255" r="178" stroke="none" />
        <path d="M110 350 88 425l78-26Z" />
      </g>
      <g fill="var(--logo-cap)">
        <path d="M257 145 312 166 257 187 202 166Z" />
        <path d="M228 177v19c0 8 13 14 29 14s29-6 29-14v-19l-29 11Z" />
        <circle cx="300" cy="192" r="4" />
        <path d="M298 194h4l3 12h-10Z" />
      </g>
      <path d="M300 167v24" stroke="var(--logo-cap)" strokeWidth={3} />
      <rect x="239" y="227" width="38" height="132" rx="19" fill="var(--logo-mark)" />
    </svg>
  )
}
