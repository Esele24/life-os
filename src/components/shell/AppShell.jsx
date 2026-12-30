"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BookHeart,
  BookOpenCheck,
  CalendarDays,
  CalendarRange,
  ChartNoAxesCombined,
  ClipboardList,
  CircleDot,
  Flag,
  House,
  ListOrdered,
  Menu,
  Repeat2,
  Target,
  UserRound,
  X,
} from "lucide-react";
import SignOutButton from "./SignOutButton";
import styles from "./app-shell.module.css";

const navigation = [
  { href: "/dashboard", label: "Overview", Icon: House },
  { href: "/daily", label: "Daily plan", Icon: CalendarDays },
  { href: "/habits", label: "Habits", Icon: Repeat2 },
  { href: "/routines", label: "Routines", Icon: ListOrdered },
  { href: "/wheel", label: "Wheel of Life", Icon: CircleDot },
  { href: "/goals", label: "Goals", Icon: Target },
  { href: "/quarters", label: "Quarter plan", Icon: CalendarRange },
  { href: "/life-admin", label: "Life admin", Icon: ClipboardList },
  { href: "/reviews", label: "Reset room", Icon: BookOpenCheck },
  { href: "/promises", label: "Promise ledger", Icon: BookHeart },
  { href: "/analytics", label: "Analytics", Icon: ChartNoAxesCombined },
  { href: "/challenges", label: "Challenges", Icon: Flag },
  { href: "/profile", label: "My profile", Icon: UserRound },
];

function NavigationLinks({ pathname, onNavigate }) {
  return navigation.map(({ href, label, Icon }) => {
    const active = pathname === href;
    return (
      <Link
        key={href}
        className={`${styles.navLink} ${active ? styles.active : ""}`}
        href={href}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
      >
        <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
        <span>{label}</span>
      </Link>
    );
  });
}

export default function AppShell({ children, email }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileDrawerRef = useRef(null);

  useEffect(() => {
    const drawer = mobileDrawerRef.current;
    if (!drawer) return;

    if (mobileMenuOpen && !drawer.open) {
      drawer.showModal();
    } else if (!mobileMenuOpen && drawer.open) {
      drawer.close();
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (mobileDrawerRef.current?.open) {
      mobileDrawerRef.current.close();
    }
  }, [pathname]);

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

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
          <NavigationLinks pathname={pathname} />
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
          <button
            className={styles.menuButton}
            type="button"
            aria-controls="mobile-navigation-drawer"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={19} strokeWidth={1.9} aria-hidden="true" />
            <span>Menu</span>
          </button>
        </header>

        <dialog
          ref={mobileDrawerRef}
          id="mobile-navigation-drawer"
          className={styles.mobileDrawer}
          aria-labelledby="mobile-navigation-title"
          onCancel={(event) => {
            event.preventDefault();
            closeMobileMenu();
          }}
          onClose={closeMobileMenu}
        >
          <aside className={styles.drawerPanel}>
            <div className={styles.drawerHeader}>
              <Link className={styles.brand} href="/dashboard" onClick={closeMobileMenu}>
                LIFE <span>OS</span>
              </Link>
              <button
                className={styles.drawerClose}
                type="button"
                aria-label="Close menu"
                onClick={closeMobileMenu}
              >
                <X size={20} strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>
            <p className={styles.drawerHeading} id="mobile-navigation-title">
              Your space
            </p>
            <nav className={styles.drawerNavigation} aria-label="Main navigation">
              <NavigationLinks
                pathname={pathname}
                onNavigate={closeMobileMenu}
              />
            </nav>
            <div className={styles.sidebarBottom}>
              <p className={styles.email} title={email}>
                {email}
              </p>
              <SignOutButton />
            </div>
          </aside>
          <button
            className={styles.drawerBackdrop}
            type="button"
            aria-label="Close menu"
            onClick={closeMobileMenu}
          />
        </dialog>

        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
