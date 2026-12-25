/**
 * One uniform async view state per data surface: loading | ready | empty | error.
 * Every request receives an AbortSignal so stale responses never overwrite newer ones.
 */

import { useCallback, useEffect, useState } from "react";
import { normalizeApiError } from "../core/api/errors";

export type ViewState<T> =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: T; error: null }
  | { status: "empty"; data: null; error: null }
  | { status: "error"; data: null; error: ReturnType<typeof normalizeApiError> };

function isEmptyData(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object" && "content" in value) {
    const content = (value as { content?: unknown }).content;
    return Array.isArray(content) && content.length === 0;
  }
  return false;
}

export function useAsyncData<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[],
) {
  const [state, setState] = useState<ViewState<T>>({
    status: "loading",
    data: null,
    error: null,
  });
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading", data: null, error: null });
    loader(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState(
          isEmptyData(data)
            ? { status: "empty", data: null, error: null }
            : { status: "ready", data, error: null },
        );
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          data: null,
          error: normalizeApiError(0, err, "Unable to load this section."),
        });
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  return { ...state, reload };
}

export function useAction() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    setIsPending(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (err: unknown) {
      setError(
        typeof err === "object" && err !== null && "message" in err
          ? String((err as { message: unknown }).message)
          : "Action failed. Please try again.",
      );
      return false;
    } finally {
      setIsPending(false);
    }
  }, []);

  return { isPending, error, run, clearError: () => setError(null) };
}
