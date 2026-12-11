export function isOnline(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine !== false : true;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface RetryOptions {
  retries?: number;
  baseDelayMs?: number;
  timeoutMs?: number;
}

export async function fetchWithRetry(
  url: string,
  fetchOptions: RequestInit = {},
  retryOptions: RetryOptions = {}
): Promise<Response> {
  const maxRetries = typeof retryOptions.retries === "number" ? retryOptions.retries : 1;
  const baseDelayMs =
    typeof retryOptions.baseDelayMs === "number" ? retryOptions.baseDelayMs : 400;
  const timeoutMs =
    typeof retryOptions.timeoutMs === "number" ? retryOptions.timeoutMs : 5500;

  let attempt = 0;

  while (true) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let timedOut = false;
    const reqOpts: RequestInit = { ...fetchOptions };

    if (controller && !reqOpts.signal) {
      reqOpts.signal = controller.signal;
      timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);
    }

    try {
      const res = await fetch(url, reqOpts);
      if (timer) clearTimeout(timer);
      if (res.ok) return res;

      const shouldRetry = res.status === 429 || res.status >= 500;
      if (shouldRetry && attempt < maxRetries) {
        attempt += 1;
        await sleep(baseDelayMs * Math.pow(2, attempt - 1));
        continue;
      }

      const err = new Error(`HTTP request failed (${res.status})`) as Error & {
        status?: number;
      };
      err.status = res.status;
      throw err;
    } catch (err) {
      if (timer) clearTimeout(timer);
      // Do not loop through multiple full timeouts if the network is blackholed
      if (timedOut) {
        throw new Error("Request timed out. The API may be unreachable on this network.");
      }
      if (attempt < maxRetries) {
        attempt += 1;
        await sleep(baseDelayMs * Math.pow(2, attempt - 1));
        continue;
      }
      throw err;
    }
  }
}

export function onStatusChange(callback: (online: boolean) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onOnline = () => callback(true);
  const onOffline = () => callback(false);
  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
  return () => {
    window.removeEventListener("online", onOnline);
    window.removeEventListener("offline", onOffline);
  };
}
