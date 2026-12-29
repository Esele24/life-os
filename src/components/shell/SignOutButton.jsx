"use client";

import { LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import styles from "./app-shell.module.css";

export default function SignOutButton({ compact = false }) {
  return (
    <form action={signOut}>
      <button
        className={`${styles.signOut} ${
          compact ? styles.signOutCompact : ""
        }`}
        type="submit"
      >
        <LogOut size={17} strokeWidth={1.8} aria-hidden="true" />
        <span>Sign out</span>
      </button>
    </form>
  );
}
