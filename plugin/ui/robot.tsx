import * as React from "react";

/** Canvas Pilot mascot: a friendly robot head. `mood` changes the eyes (online, offline, busy). */
export function Robot({ size = 40, mood = "online" }: { size?: number; mood?: "online" | "offline" | "busy" }) {
  const eye = mood === "offline" ? "#B6BCC8" : "#1F2937";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
      {/* antenna */}
      <line x1="24" y1="6.5" x2="24" y2="11.5" stroke="#9AA3B2" strokeWidth="2" strokeLinecap="round" />
      <circle cx="24" cy="5.5" r="3" fill={mood === "offline" ? "#C7CDD8" : "#FF6A2B"} />
      {/* ears */}
      <rect x="4.5" y="21" width="5" height="11" rx="2.5" fill="#C9D3E3" />
      <rect x="38.5" y="21" width="5" height="11" rx="2.5" fill="#C9D3E3" />
      {/* head */}
      <rect x="8" y="11.5" width="32" height="29" rx="10" fill="#FFFFFF" stroke="#D9E0EB" strokeWidth="1.5" />
      {/* face screen */}
      <rect x="12.5" y="17" width="23" height="15" rx="7" fill="#EAF2FF" />
      {mood === "busy" ? (
        <>
          <path d="M16.8 24.6c1.2-1.6 3.2-1.6 4.4 0M26.8 24.6c1.2-1.6 3.2-1.6 4.4 0" stroke={eye} strokeWidth="2" strokeLinecap="round" />
        </>
      ) : mood === "offline" ? (
        <>
          <path d="M16.5 24.5h5M26.5 24.5h5" stroke={eye} strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="19" cy="24" r="2.6" fill={eye} />
          <circle cx="29" cy="24" r="2.6" fill={eye} />
          <circle cx="19.9" cy="23.1" r=".8" fill="#fff" />
          <circle cx="29.9" cy="23.1" r=".8" fill="#fff" />
        </>
      )}
      {/* mouth + cheeks */}
      <path d="M20.5 35.3c2.1 1.5 4.9 1.5 7 0" stroke="#9AA3B2" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="14.5" cy="35" r="1.6" fill="#FFC9B5" />
      <circle cx="33.5" cy="35" r="1.6" fill="#FFC9B5" />
    </svg>
  );
}
