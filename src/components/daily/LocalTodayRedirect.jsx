"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getLocalIsoDate } from "@/lib/dates.mjs";
import styles from "./daily-controls.module.css";

export default function LocalTodayRedirect({ path = "/daily", label = "plan" }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`${path}?date=${getLocalIsoDate()}`);
  }, [path, router]);

  return (
    <main className={styles.redirectState}>
      <p role="status">Opening today’s {label}…</p>
    </main>
  );
}
