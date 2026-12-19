const STYLES: Record<string, string> = {
  pending: "border-[#B89B62]/50 bg-[#B89B62]/15 text-[#7A612E]",
  confirmed: "border-[#173D32]/30 bg-[#173D32]/10 text-[#173D32]",
  preparing: "border-[#9C662D]/40 bg-[#C78D4E]/20 text-[#7A4A18]",
  ready: "border-[#1E6B52]/40 bg-[#1E6B52]/15 text-[#14503C]",
  completed: "border-[#5E6258]/30 bg-[#EAE4D8] text-[#242722]",
  seated: "border-[#1E6B52]/40 bg-[#1E6B52]/15 text-[#14503C]",
  cancelled: "border-[#8b3a3a]/30 bg-[#8b3a3a]/10 text-[#7A3535]",
  demo_paid: "border-[#1E6B52]/40 bg-[#1E6B52]/15 text-[#14503C]",
  refunded: "border-[#8b3a3a]/30 bg-[#8b3a3a]/10 text-[#7A3535]",
};

const LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  seated: "Seated",
  cancelled: "Cancelled",
  demo_paid: "Demo Paid",
  refunded: "Refunded",
};

export function StatusBadge({ status }: { status: string }) {
  const cls = STYLES[status] ?? "border-[#D9D0BE] bg-[#EAE4D8] text-[#242722]";
  const label = LABELS[status] ?? status;
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${cls}`}
    >
      {label}
    </span>
  );
}
