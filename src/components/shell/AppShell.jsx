"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  House,
  ListOrdered,
  Repeat2,
  Target,
  UserRound,
} from "lucide-react";
import SignOutButton from "./SignOutButton";
import styles from "./app-shell.module.css";

const navigation = [
  { href: "/dashboard", label: "Overview", Icon: House },
  { href: "/daily", label: "Daily plan", Icon: CalendarDays },
  { href: "/habits", label: "Habits", Icon: Repeat2 },
  { href: "/routines", label: "Routines", Icon: ListOrdered },
  { href: "/goals", label: "Goals", Icon: Target },
  { href: "/profile", label: "My profile", Icon: UserRound },
];

export default function AppShell({ children, email }) {
  const pathname = usePathname();

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <Link
          className={styles.brand}
          href="/dashboard"
          aria-label="LIFE OS overview"
        >
          LIFE <span>OS</span>
        </Link>

        <p className={styles.navHeading}>Your space</p>
        <nav className={styles.navigation} aria-label="Main navigation">
          {navigation.map(({ href, label, Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                className={`${styles.navLink} ${active ? styles.active : ""}`}
                href={href}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.sidebarBottom}>
          <p className={styles.email} title={email}>
            {email}
          </p>
          <SignOutButton />
        </div>
      </aside>

      <div className={styles.contentColumn}>
        <header className={styles.mobileHeader}>
          <Link className={styles.brand} href="/dashboard">
            LIFE <span>OS</span>
          </Link>
          <SignOutButton compact />
        </header>

        <main className={styles.main}>{children}</main>

        <nav className={styles.mobileNavigation} aria-label="Main navigation">
          {navigation.map(({ href, label, Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                className={`${styles.mobileLink} ${
                  active ? styles.mobileActive : ""
                }`}
                href={href}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
