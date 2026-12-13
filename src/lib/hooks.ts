"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useCurrentYear(fallbackYear = 2026): number {
  const [year, setYear] = useState(fallbackYear);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setYear(new Date().getFullYear());
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return year;
}

export function useDebouncedValue<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

interface UseVoiceSearchOptions {
  onTranscript: (text: string) => void;
  onStatus?: (message: string) => void;
}

interface VoiceSession {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rec?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  lunaReq?: any;
  silenceTimer?: ReturnType<typeof setTimeout> | null;
  maxTimer?: ReturnType<typeof setTimeout> | null;
  latestText: string;
}

export function useVoiceSearch({ onTranscript, onStatus }: UseVoiceSearchOptions) {
  const [listening, setListening] = useState(false);
  const sessionRef = useRef<VoiceSession | null>(null);

  const onTranscriptRef = useRef(onTranscript);
  const onStatusRef = useRef(onStatus);
  useEffect(() => {
    onTranscriptRef.current = onTranscript;
    onStatusRef.current = onStatus;
  }, [onTranscript, onStatus]);

  const stop = useCallback((commit: boolean) => {
    const s = sessionRef.current;
    if (!s) return;
    sessionRef.current = null;
    if (s.silenceTimer) clearTimeout(s.silenceTimer);
    if (s.maxTimer) clearTimeout(s.maxTimer);
    setListening(false);

    try {
      if (s.rec) {
        s.rec.onresult = null;
        s.rec.onerror = null;
        s.rec.onend = null;
        s.rec.stop();
      }
    } catch {
      try {
        s.rec?.abort?.();
      } catch {
        // ignore
      }
    }

    try {
      s.lunaReq?.cancel?.();
    } catch {
      // ignore
    }

    const finalText = s.latestText.trim();
    if (commit) {
      if (finalText) {
        onTranscriptRef.current(finalText);
        onStatusRef.current?.(`Heard: "${finalText}"`);
      } else {
        onStatusRef.current?.("Didn't catch anything. Try again.");
      }
    }
  }, []);

  useEffect(() => () => stop(false), [stop]);

  const toggle = useCallback(() => {
    if (sessionRef.current) {
      stop(Boolean(sessionRef.current.latestText.trim()));
      return;
    }

    const win = window as unknown as {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      SpeechRecognition?: any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      webkitSpeechRecognition?: any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      webOS?: any;
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.lang = navigator.language || "en-US";
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 1;

      const session: VoiceSession = {
        rec,
        latestText: "",
      };
      sessionRef.current = session;
      setListening(true);
      onStatusRef.current?.("Listening… Speak now");

      session.maxTimer = setTimeout(() => {
        if (sessionRef.current === session) stop(true);
      }, 10000);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rec.onresult = (event: any) => {
        if (sessionRef.current !== session || !event?.results) return;
        const finals: string[] = [];
        const interims: string[] = [];
        let allFinal = true;

        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          const txt = res?.[0]?.transcript || "";
          if (!txt) continue;
          if (res.isFinal) {
            finals.push(txt.trim());
          } else {
            allFinal = false;
            interims.push(txt.trim());
          }
        }

        const combined = [...finals, ...interims].join(" ").replace(/\s+/g, " ").trim();
        if (combined) {
          session.latestText = combined;
          onTranscriptRef.current(combined);
        }

        if (session.silenceTimer) clearTimeout(session.silenceTimer);
        session.silenceTimer = setTimeout(
          () => {
            if (sessionRef.current === session) stop(true);
          },
          allFinal && combined ? 900 : 1700
        );
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rec.onerror = (event: any) => {
        if (sessionRef.current !== session) return;
        const err = event?.error || "";
        if (session.latestText.trim() && (err === "no-speech" || err === "aborted")) {
          stop(true);
          return;
        }
        stop(false);
        if (err === "not-allowed" || err === "service-not-allowed") {
          onStatusRef.current?.("Microphone permission denied.");
        } else if (err === "no-speech") {
          onStatusRef.current?.("Didn't catch anything. Try again.");
        } else if (err !== "aborted") {
          onStatusRef.current?.("Voice search failed. Try again.");
        }
      };

      rec.onend = () => {
        if (sessionRef.current === session) stop(true);
      };

      try {
        rec.start();
      } catch {
        stop(false);
        onStatusRef.current?.("Could not start voice search.");
      }
      return;
    }

    if (win.webOS?.service?.request) {
      const session: VoiceSession = { latestText: "" };
      sessionRef.current = session;
      setListening(true);
      onStatusRef.current?.("Listening… Speak into TV remote");

      session.maxTimer = setTimeout(() => {
        if (sessionRef.current === session) stop(true);
      }, 10000);

      session.lunaReq = win.webOS.service.request("luna://com.webos.service.speech", {
        method: "startVoiceRecognition",
        parameters: { subscribe: true },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onSuccess: (res: any) => {
          if (sessionRef.current !== session) return;
          const text = String(res?.text || res?.transcript || res?.result || "").trim();
          if (text) {
            session.latestText = text;
            onTranscriptRef.current(text);
          }
          if (res?.isFinal === false) {
            if (session.silenceTimer) clearTimeout(session.silenceTimer);
            session.silenceTimer = setTimeout(() => {
              if (sessionRef.current === session) stop(true);
            }, 1600);
          } else if (session.latestText) {
            stop(true);
          }
        },
        onFailure: () => {
          if (sessionRef.current !== session) return;
          if (session.latestText) stop(true);
          else {
            stop(false);
            onStatusRef.current?.("Voice service unavailable on this device.");
          }
        },
      });
      return;
    }

    onStatusRef.current?.("Voice search is not supported on this browser/TV.");
  }, [stop]);

  return { listening, toggle };
}
