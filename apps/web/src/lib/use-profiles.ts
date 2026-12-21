"use client";

import { useCallback, useEffect, useState } from "react";
import type { SearchProfile } from "@rentlens/shared";
import { ApiError, api } from "./api";

export function notifyProfilesChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("rentlens:profiles-changed"));
}

export function useProfiles() {
  const [profiles, setProfiles] = useState<SearchProfile[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const data = await api.listProfiles();
      setProfiles(data);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load your search profiles.");
      setProfiles((current) => current ?? []);
    }
  }, []);

  useEffect(() => {
    void reload();
    const onChange = () => void reload();
    window.addEventListener("rentlens:profiles-changed", onChange);
    return () => window.removeEventListener("rentlens:profiles-changed", onChange);
  }, [reload]);

  return { profiles, loading: profiles === null && !error, error, reload };
}
