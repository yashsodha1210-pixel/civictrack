// Custom civic-tech line icons (24px grid).
const paths = {
  overview: "M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z",
  complaint: "M6 3h9l4 4v14H6zM15 3v4h4M9 11h7M9 14.5h7M9 18h4",
  vault: "M4 7h16v13H4zM8 7V4h8v3M12 11.5a2 2 0 100 4 2 2 0 000-4zM12 15.5V17",
  planner: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8.5 15l2.5 2 4.5-4",
  timeline: "M7 3v18M7 7.5h9M7 16.5h12M7 5.5a2 2 0 110 4 2 2 0 010-4zM7 14.5a2 2 0 110 4 2 2 0 010-4z",
  reports: "M4 20h16M7 20v-7M12 20V5M17 20v-10",
  guide: "M3 9l9-5 9 5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18",
  profile: "M12 4a4 4 0 110 8 4 4 0 010-8zM4 21c1-4.5 4-6 8-6s7 1.5 8 6",
  search: "M10.5 4a6.5 6.5 0 110 13 6.5 6.5 0 010-13zM15.5 15.5L20 20",
  bell: "M6 17v-6a6 6 0 1112 0v6l1.5 2h-15zM10 21.5h4",
  plus: "M12 5v14M5 12h14",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  alert: "M12 4l9 16H3zM12 10v4M12 17v.5",
  clock: "M12 3.5a8.5 8.5 0 110 17 8.5 8.5 0 010-17zM12 7.5V12l3 2",
  draft: "M5 19l1-4L16 5l3 3L9 18zM14 7l3 3",
  send: "M4 12l16-8-6 16-3-6z",
  upload: "M12 16V4M7 9l5-5 5 5M4 17v3h16v-3",
  download: "M12 4v12M7 11l5 5 5-5M4 17v3h16v-3",
  external: "M13 5h6v6M19 5l-8 8M11 6H5v13h13v-6",
  signout: "M10 4H5v16h5M14 8l4 4-4 4M8 12h10",
  chevronLeft: "M15 5l-7 7 7 7",
  chevronRight: "M9 5l7 7-7 7",
  chevronDown: "M5 9l7 7 7-7",
  team: "M8.5 6a3 3 0 110 6 3 3 0 010-6zM3 20c.5-3.5 2.5-5 5.500-5s5 1.500 5.500 5M16 7a2.500 2.500 0 110 5M16.500 15c2.500.3 4 1.800 4.500 5",
  shield: "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-4.500",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`shrink-0 ${className ?? ""}`}>
      <path d={paths[name]} />
    </svg>
  );
}
