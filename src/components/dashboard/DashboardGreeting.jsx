"use client";

import { useCallback, useSyncExternalStore } from "react";
import { getDashboardGreeting } from "@/lib/dashboard.mjs";

const greetingVariation = Math.random();

function subscribeToLocalTime(onChange) {
  const intervalId = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(intervalId);
}

export default function DashboardGreeting({ displayName }) {
  const name = displayName?.trim() ?? "";
  const serverGreeting = name ? `Welcome back, ${name}.` : "Welcome back.";
  const getSnapshot = useCallback(
    () => getDashboardGreeting(new Date().getHours(), name, greetingVariation),
    [name],
  );
  const getServerSnapshot = useCallback(() => serverGreeting, [serverGreeting]);
  const greeting = useSyncExternalStore(
    subscribeToLocalTime,
    getSnapshot,
    getServerSnapshot,
  );

  return <h1>{greeting}</h1>;
}
