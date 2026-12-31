"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiClientError, fetchFilterOptions } from "@/lib/api-client";
import type { FilterOptionsResponse, MediaType } from "@/types/media";

export type AsyncState<T> =
  | { status: "loading" }
  | { status: "error"; error: ApiClientError }
  | { status: "ready"; data: T };

/** Lädt Genres und Streaming-Dienste eines Modus (serverseitig gecacht). */
export function useFilterOptions(mediaType: MediaType) {
  const [state, setState] = useState<AsyncState<FilterOptionsResponse>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchFilterOptions(mediaType, controller.signal)
      .then((data) => setState({ status: "ready", data }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          error:
            err instanceof ApiClientError
              ? err
              : new ApiClientError("unknown", "Unerwarteter Fehler beim Laden der Filter."),
        });
      });
    return () => controller.abort();
  }, [mediaType, attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  return { state, retry };
}
