import { AlertTriangle, AlertCircle, ArrowRight } from 'lucide-react';
import type { BudgetAlert } from '../types';

interface BudgetAlertsBannerProps {
  alerts: BudgetAlert[];
  onManageBudgets: () => void;
}

export function BudgetAlertsBanner({ alerts, onManageBudgets }: BudgetAlertsBannerProps) {
  if (alerts.length === 0) return null;

  const hasExceeded = alerts.some((a) => a.severity === 'exceeded');
  const primaryAlerts = alerts.slice(0, 3);
  const extraCount = alerts.length - primaryAlerts.length;

  return (
    <section
      aria-label="การแจ้งเตือนงบประมาณ"
      className={`rounded-xl border p-4 sm:p-5 ${
        hasExceeded
          ? 'bg-[#FEF2F2] border-[#FECACA]'
          : 'bg-[#FFFBEB] border-[#FDE68A]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-3">
          {primaryAlerts.map((alert) => {
            const isExceeded = alert.severity === 'exceeded';
            const barWidth = Math.min(100, Math.max(0, alert.ratioPct));
            return (
              <div key={alert.id} className="flex items-start gap-3">
                {isExceeded ? (
                  <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                    <h3
                      className={`text-sm font-semibold ${
                        isExceeded ? 'text-[#991B1B]' : 'text-[#92400E]'
                      }`}
                    >
                      {alert.title}
                    </h3>
                    <span
                      className={`text-xs font-mono tabular-nums font-medium ${
                        isExceeded ? 'text-[#B91C1C]' : 'text-[#B45309]'
                      }`}
                    >
                      {alert.ratioPct.toFixed(1)}%
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-0.5 ${
                      isExceeded ? 'text-[#7F1D1D]' : 'text-[#78350F]'
                    }`}
                  >
                    {alert.description}
                  </p>
                  <div
                    className={`mt-2 h-1.5 w-full rounded-full overflow-hidden ${
                      isExceeded ? 'bg-[#FEE2E2]' : 'bg-[#FEF3C7]'
                    }`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isExceeded ? 'bg-[#B91C1C]' : 'bg-[#D97706]'
                      }`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}

          {extraCount > 0 && (
            <p className="text-xs text-[#526057] pl-7">
              และอีก {extraCount} หมวดหมู่ที่ใกล้เต็มหรือเกินงบประมาณ
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onManageBudgets}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 self-start ${
            hasExceeded
              ? 'bg-white border-[#FCA5A5] text-[#991B1B] hover:bg-[#FEE2E2]'
              : 'bg-white border-[#FCD34D] text-[#92400E] hover:bg-[#FEF3C7]'
          }`}
        >
          ปรับงบประมาณ
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}
