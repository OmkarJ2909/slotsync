"use client";

import { useMemo, useSyncExternalStore } from "react";

const subscribe = () => () => {};

let cachedZones: string[] | null = null;
function getZones() {
  cachedZones ??= Intl.supportedValuesOf("timeZone");
  return cachedZones;
}

/**
 * The visitor's time zone from the browser, e.g. "America/New_York".
 * Returns `fallback` during server rendering so the HTML matches on hydration.
 */
export function useBrowserTimeZone(fallback: string) {
  return useSyncExternalStore(
    subscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => fallback,
  );
}

/** All IANA time zones the browser knows about (just the selected one on the server). */
export function useTimeZoneList(selected: string) {
  const serverList = useMemo(() => [selected], [selected]);
  const zones = useSyncExternalStore(subscribe, getZones, () => serverList);
  // Some browsers leave "UTC" out of the list; make sure the selected zone is always an option
  return useMemo(() => (zones.includes(selected) ? zones : [selected, ...zones]), [zones, selected]);
}
