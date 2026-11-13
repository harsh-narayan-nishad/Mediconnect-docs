import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-24 pt-24 sm:px-6">
      <h1 className="font-display text-[40px] leading-[1.1] tracking-[-0.035em] text-ink sm:text-5xl">Page not found.</h1>
      <p className="mt-3 text-ink-muted">That document does not exist (or was renamed).</p>
      <Link href="/" className="mt-8 inline-block text-[#306fdb] underline-offset-4 hover:underline">Back to the docs</Link>
    </div>
  );
}
