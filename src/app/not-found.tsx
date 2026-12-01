import Link from "next/link";
import { Navbar } from "@/components/Navbar";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-6 py-24">
        <div
          className="max-w-md w-full border border-[var(--hairline)] bg-[var(--canvas-soft)] text-center"
          style={{ borderRadius: "var(--r-md)", padding: "var(--sp-2xl)" }}
        >
          <p className="font-mono-code text-[13px] text-[var(--mute)] mb-3">
            404
          </p>
          <h1 className="text-[var(--ink)] text-[24px] font-medium leading-[32px] tracking-[-0.4px] mb-2">
            Write-up not found
          </h1>
          <p className="text-[var(--body)] text-[15px] leading-[22px] mb-6">
            The requested PDF write-up does not exist or has been removed.
          </p>
          <Link
            href="/"
            className="inline-flex items-center bg-[var(--primary)] text-[var(--on-primary)] text-[14px] font-medium leading-[20px] no-underline hover:opacity-90 transition-opacity"
            style={{
              padding: "var(--sp-sm) var(--sp-lg)",
              borderRadius: "var(--r-sm)",
            }}
          >
            Back to Archive
          </Link>
        </div>
      </main>
    </div>
  );
}
