"use client";

interface ChatLiveRegionProps {
  text: string;
}

export default function ChatLiveRegion({ text }: ChatLiveRegionProps) {
  return (
    <div
      className="sr-only"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {text}
    </div>
  );
}
