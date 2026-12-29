import Link from "next/link";

/**
 * The sentence every number on the lab page carries, in the orange that marks
 * anything not to be taken as fact about one person.
 */
export function StandingNote({ className = "" }: { className?: string }) {
  return (
    <p className={`border-l-2 border-[var(--signal)] pl-4 text-[var(--signal)] ${className}`}>
      This is a cohort statistic / illustrative demo, not a prediction about you.{" "}
      <Link href="/disclaimer" className="underline underline-offset-4">
        Read the disclaimer
      </Link>
      .
    </p>
  );
}
