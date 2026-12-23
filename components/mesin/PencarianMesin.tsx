"use client";

import { IconSearch } from "@/components/ui/icons";

export function PencarianMesin({
  nilai, onUbah, placeholder = "Cari nama / kode…",
}: {
  nilai: string;
  onUbah: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="relative flex min-w-0 flex-1 items-center sm:min-w-56">
      <IconSearch className="pointer-events-none absolute left-3 text-[16px] text-subtle" />
      <input
        type="search"
        value={nilai}
        onChange={(e) => onUbah(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="input h-10 pl-9"
      />
    </label>
  );
}
