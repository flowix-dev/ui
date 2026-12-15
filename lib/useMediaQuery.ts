"use client";

import { useEffect, useState } from "react";

export const MOBILE_MEDIA_QUERY = "(max-width: 767.98px)";
export const DESKTOP_MEDIA_QUERY = "(min-width: 768px)";

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia(query);
    const update = (): void => {
      setMatches(mediaQuery.matches);
    };
    update();
    mediaQuery.addEventListener("change", update);
    return () => {
      mediaQuery.removeEventListener("change", update);
    };
  }, [query]);

  return matches;
}
