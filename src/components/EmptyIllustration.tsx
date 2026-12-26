import React from "react";

export function EmptyLibraryIllustration() {
  return (
    <svg
      width="120"
      height="96"
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto mb-3 opacity-90"
    >
      <rect
        x="18"
        y="16"
        width="64"
        height="72"
        rx="12"
        fill="var(--panel)"
        stroke="var(--line-strong)"
        strokeWidth="2"
      />
      <rect
        x="38"
        y="8"
        width="64"
        height="72"
        rx="12"
        fill="var(--panel2)"
        stroke="var(--accent)"
        strokeWidth="2"
      />
      <path
        d="M50 28H90M50 40H82M50 52H74"
        stroke="var(--muted)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="92" cy="68" r="14" fill="var(--accent)" />
      <path
        d="M92 62V74M86 68H98"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function EmptyPdfIllustration() {
  return (
    <svg
      width="96"
      height="96"
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto mb-4 opacity-90"
    >
      <rect
        x="20"
        y="12"
        width="56"
        height="72"
        rx="10"
        fill="var(--panel2)"
        stroke="var(--line-strong)"
        strokeWidth="2"
      />
      <path
        d="M32 34H64M32 46H58M32 58H48"
        stroke="var(--muted)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <rect
        x="48"
        y="52"
        width="32"
        height="20"
        rx="6"
        fill="var(--accent)"
      />
      <text
        x="64"
        y="65.5"
        textAnchor="middle"
        fill="white"
        fontSize="10"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        PDF
      </text>
    </svg>
  );
}
