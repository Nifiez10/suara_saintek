import { STATUS_META } from "@/config/campus";
import type { AspirationStatus } from "@/types/aspiration";

export function StatusBadge({ status }: { status: AspirationStatus }) {
  const meta = STATUS_META[status] || STATUS_META["Menunggu Verifikasi"];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-tight ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}
