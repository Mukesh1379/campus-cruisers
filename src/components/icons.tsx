import type { SVGProps } from "react";

export const Logo = (props: SVGProps<SVGSVGElement>) => (
  <svg
    {...props}
    viewBox="0 0 100 100"
    xmlns="http://www.w3.org/2000/svg"
  >
    <g transform="translate(0, 5)">
      <path d="M 15,75 C 5,75 5,65 15,65 L 85,65 C 95,65 95,75 85,75 Z" fill="currentColor" />
      <path d="M 20,65 L 30,40 L 70,40 L 80,65 Z" fill="hsl(var(--primary))" />
      <rect x="20" y="40" width="60" height="25" fill="currentColor"/>
      <circle cx="30" cy="75" r="8" fill="hsl(var(--background))" stroke="currentColor" strokeWidth="3" />
      <circle cx="70" cy="75" r="8" fill="hsl(var(--background))" stroke="currentColor" strokeWidth="3" />
      <path d="M 50,0 a 15,15 0 0,0 -15,15 c 0,15 15,30 15,30 s 15,-15 15,-30 a 15,15 0 0,0 -15,-15 z" fill="hsl(var(--accent))" stroke="currentColor" strokeWidth="3" />
      <circle cx="50" cy="15" r="5" fill="hsl(var(--accent-foreground))" />
    </g>
  </svg>
);
