"use client";

import { useCallback, useEffect, useState } from "react";
import { getApiErrorStatus, getApiServerMessage } from "./apiError";

export type EntityLoadStatus = "loading" | "ready" | "notFound" | "error";

export interface EntityLoaderResult<T> {
  entity: T | null;
  status: EntityLoadStatus;
  error: string | null;
  retry: () => void;
}

interface LoadedEntity<T> {
  key: string;
  status: "ready" | "notFound" | "error";
  entity: T | null;
  error: string | null;
}

export function useEntityLoader<T>(
  entityId: string,
  load: (id: string) => Promise<T>,
): EntityLoaderResult<T> {
  const [reloadKey, setReloadKey] = useState(0);
  const [loaded, setLoaded] = useState<LoadedEntity<T> | null>(null);
  const requestKey = `${entityId}:${reloadKey}`;
  const current = loaded?.key === requestKey ? loaded : null;

  useEffect(() => {
    let cancelled = false;
    load(entityId)
      .then((entity) => {
        if (cancelled) {
          return;
        }
        setLoaded({ key: requestKey, status: "ready", entity, error: null });
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        if (getApiErrorStatus(err) === 404) {
          setLoaded({
            key: requestKey,
            status: "notFound",
            entity: null,
            error: null,
          });
          return;
        }
        setLoaded({
          key: requestKey,
          status: "error",
          entity: null,
          error: getApiServerMessage(err),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [entityId, load, requestKey]);

  const retry = useCallback((): void => {
    setReloadKey((key) => key + 1);
  }, []);

  return {
    entity: current?.entity ?? null,
    status: current?.status ?? "loading",
    error: current?.error ?? null,
    retry,
  };
}
