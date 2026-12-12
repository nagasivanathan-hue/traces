import { buildFeeScheduleRows } from "@/config/pricing";

/**
 * Static tiered price table rendered strictly inside the FAQ fee answer (L1 / P2).
 */
export function FeeScheduleTable() {
  const rows = buildFeeScheduleRows();

  return (
    <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-alt)]">
      <table
        data-testid="faq-fee-table"
        className="w-full border-collapse text-left text-xs sm:text-sm"
      >
        <caption className="sr-only">TRACES &apos;27 registration fee tiers</caption>
        <thead>
          <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
            <th scope="col" className="px-4 py-2.5 font-bold uppercase tracking-wider">
              Events Selected
            </th>
            <th scope="col" className="px-4 py-2.5 text-right font-bold uppercase tracking-wider">
              Total Fee
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)]">
          {rows.map((row) => (
            <tr key={row.count}>
              <td className="px-4 py-2 font-semibold text-[var(--text)]">{row.label}</td>
              <td className="px-4 py-2 text-right font-[family-name:var(--font-mono)] font-bold text-[var(--blue-text)]">
                {row.totalFormatted}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
