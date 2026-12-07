"use client";

// The shortlist as a React hook. It reads and writes only this browser's localStorage (see lib/shortlist.js for what is
// stored: listing ids and nothing else). Every button and the Saved page share it, so they stay in step, also across tabs.
// Before the page has loaded in the browser `ready` is false (the server has no shortlist), so nothing flickers wrongly.
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { SHORTLIST_KEY, parseShortlist, serializeShortlist, toggleShortlist } from "@/lib/shortlist";

const CHANGED = "openraiz:shortlist";

function readRaw() {
  try {
    return window.localStorage.getItem(SHORTLIST_KEY) ?? "";
  } catch {
    return ""; // storage blocked (private window, site data off): behave as an empty shortlist
  }
}

function write(ids) {
  try {
    window.localStorage.setItem(SHORTLIST_KEY, serializeShortlist(ids));
  } catch {
    // Nothing to do: the shortlist simply cannot be kept in this browser.
  }
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(onChange) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

export function useShortlist() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const ids = useMemo(() => parseShortlist(raw ?? ""), [raw]);

  const toggle = useCallback((id) => {
    const result = toggleShortlist(parseShortlist(readRaw()), id);
    if (!result.full) write(result.ids);
    return result;
  }, []);

  const remove = useCallback((id) => {
    write(parseShortlist(readRaw()).filter((x) => x !== id));
  }, []);

  const clear = useCallback(() => write([]), []);

  return { ready: raw !== null, ids, toggle, remove, clear };
}
