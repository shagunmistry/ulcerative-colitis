import Link from "next/link";

const DEMOS = [
  { href: "/lab", label: "Model lab", current: "model" },
  { href: "/lab/subspecies", label: "Strain-level lab", current: "subspecies" },
] as const;

/** The tabs shared by the lab demos, so each route names the other. */
export function LabNav({ current }: { current: "model" | "subspecies" }) {
  return (
    <nav aria-label="Lab demos" className="border-y border-[var(--rule)]">
      <ul className="flex flex-wrap gap-x-6">
        {DEMOS.map((demo) => {
          const active = demo.current === current;
          return (
            <li key={demo.href}>
              <Link
                href={demo.href}
                aria-current={active ? "page" : undefined}
                className={`slug inline-block border-b-2 py-3 transition-colors ${
                  active
                    ? "border-[var(--source)] text-[var(--source)]"
                    : "border-transparent text-[var(--ink-soft)] hover:text-[var(--ink)]"
                }`}
              >
                {demo.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
