"use client";

import { useEffect, useState } from "react";

/** Read a query-string value without pulling in useSearchParams (keeps pages statically renderable). */
export function useQueryParam(name: string): string | null {
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setValue(params.get(name));
  }, [name]);
  return value;
}
