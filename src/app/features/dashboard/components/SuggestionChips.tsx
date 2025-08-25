"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export default function SuggestionChips(props: {
  items: Array<{ label: string; patch: Record<string, string | number | null> }>;
  className?: string;
}) {
  const { items, className } = props;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const apply = (patch: Record<string, string | number | null>) => {
    const sp = new URLSearchParams(searchParams?.toString() ?? "");
    Object.entries(patch).forEach(([k, v]) => {
      if (v === null) sp.delete(k);
      else sp.set(k, String(v));
    });
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  };

  if (!items?.length) return null;

  return (
    <div className={["mt-2 flex flex-wrap gap-2", className].filter(Boolean).join(" ")}>
      {items.map((it, idx) => (
        <button
          key={`${it.label}-${idx}`}
          className="rounded-full border px-3 py-1 text-xs hover:bg-accent hover:text-accent-foreground"
          onClick={() => apply(it.patch)}
          type="button"
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
