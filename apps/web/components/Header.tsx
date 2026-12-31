"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

type NavLink = { href: string; label: string };
type NavGroup = { label: string; items: NavLink[] };

const NAV: (NavLink | NavGroup)[] = [
  {
    label: "Learn",
    items: [
      { href: "/understand", label: "Understand" },
      { href: "/eating", label: "Eating" },
    ],
  },
  { href: "/treatments", label: "Treatments" },
  {
    label: "Tools",
    items: [
      { href: "/simulator", label: "Simulator" },
      { href: "/tools/tracker", label: "Tracker" },
      { href: "/journal", label: "Journal" },
      { href: "/data", label: "Data" },
      { href: "/lab", label: "Model lab" },
      { href: "/lab/subspecies", label: "Strain-level lab" },
    ],
  },
  { href: "/research", label: "Research" },
  { href: "/about", label: "About" },
  { href: "/search", label: "Search" },
];

const isGroup = (item: NavLink | NavGroup): item is NavGroup => "items" in item;

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

const linkClass = (active: boolean) =>
  `slug border-b py-1 transition-colors max-[374px]:py-1.5 max-[374px]:text-[0.75rem] ${
    active
      ? "border-[var(--source)] text-[var(--source)]"
      : "border-transparent text-[var(--ink-soft)] hover:text-[var(--ink)]"
  }`;

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 10 6"
      className="h-1.5 w-2.5 shrink-0 transition-transform max-md:hidden md:group-hover:rotate-180 md:group-focus-within:rotate-180"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path d="M1 1l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Until mounted, match the server: React would not correct a label that differed on hydration.
  const next = mounted && resolvedTheme === "light" ? "dark" : "light";
  return (
    <button
      type="button"
      className="slug inline-flex items-center py-1 text-[var(--ink-soft)] transition-colors hover:text-[var(--ink)] max-[374px]:py-1.5 max-[374px]:text-[0.75rem]"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} theme`}
    >
      {mounted ? (next === "light" ? "Light" : "Dark") : " "}
    </button>
  );
}

export function Header() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--rule)] bg-[color-mix(in_srgb,var(--paper)_85%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-4 max-[374px]:px-3 lg:px-10">
        <Link href="/" className="display text-lg hover:text-[var(--source)]">
          Ulcerative Colitis
        </Link>
        <nav aria-label="Main" className="order-3 w-full md:order-none md:w-auto">
          <ul className="flex flex-wrap items-center justify-between gap-0.5 md:justify-start md:gap-8">
            {NAV.map((item) => {
              if (!isGroup(item)) {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={pathname === item.href ? "page" : undefined}
                      className={linkClass(active)}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              }
              // The group opens on hover and on keyboard focus alone, so no JS state —
              // and no aria-expanded, which would otherwise claim a state nothing toggles.
              const active = item.items.some((child) => isActive(pathname, child.href));
              return (
                <li key={item.label} className="group max-md:max-w-full md:relative">
                  {/* Below md the children render flat, so the label is plain text —
                      a tappable button there would be a dead control. */}
                  <span className={`${linkClass(false)} max-md:inline-flex md:hidden`}>
                    {item.label}
                  </span>
                  <button
                    type="button"
                    aria-haspopup="true"
                    className={`${linkClass(active)} hidden items-center gap-1 md:inline-flex`}
                  >
                    {item.label}
                    <Chevron />
                  </button>
                  <div className="max-md:inline max-md:max-w-full md:absolute md:left-0 md:top-full md:z-50 md:hidden md:w-max md:pt-2 md:group-hover:block md:group-focus-within:block">
                    <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 max-md:inline-flex md:min-w-[11rem] md:flex-col md:items-stretch md:gap-0.5 md:rounded-md md:border md:border-[var(--rule)] md:bg-[var(--paper-deep)] md:p-3 md:shadow-[0_10px_30px_rgba(0,0,0,0.18)]">
                      {item.items.map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            aria-current={pathname === child.href ? "page" : undefined}
                            className={`${linkClass(isActive(pathname, child.href))} whitespace-nowrap`}
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
