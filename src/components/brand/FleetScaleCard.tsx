import type { CurrencyCode } from "@/types/workspace";
import { CURRENCY_META } from "@/lib/money";

interface FleetScaleCardProps {
  moneyInMinor: number;
  runningCostsMinor: number;
  currency: CurrencyCode;
  caption?: string;
}

function shortScaleLabel(minor: number): string {
  const major = Math.abs(minor) / 100;
  if (major >= 1_000_000) return `${(major / 1_000_000).toFixed(1)}M`;
  if (major >= 1_000) return `${Math.round(major / 1_000)}K`;
  return `${Math.round(major)}`;
}

/**
 * Signature KODE Fleets dynamic weighing-scale visual.
 * The brass beam physically tilts based on Money In (green pan) vs Running Costs (red pan).
 */
export function FleetScaleCard({
  moneyInMinor,
  runningCostsMinor,
  currency,
  caption = "THE FLEET, WEIGHED",
}: FleetScaleCardProps) {
  const total = moneyInMinor + runningCostsMinor;
  // Negative angle tilts left pan (Money In) down when income > costs
  const ratio = total > 0 ? (runningCostsMinor - moneyInMinor) / total : 0;
  const angleDeg = Math.max(-13, Math.min(13, ratio * 15));
  const rad = (angleDeg * Math.PI) / 180;

  const cx = 160;
  const cy = 62;
  const halfBeam = 84;

  const leftX = cx - Math.cos(rad) * halfBeam;
  const leftY = cy - Math.sin(rad) * halfBeam;
  const rightX = cx + Math.cos(rad) * halfBeam;
  const rightY = cy + Math.sin(rad) * halfBeam;

  const hang = 34;
  const leftPanY = leftY + hang;
  const rightPanY = rightY + hang;

  const symbol = CURRENCY_META[currency].symbol;

  return (
    <div className="rounded-2xl bg-surface-white border border-border-ivory px-4 py-6 sm:py-7 flex flex-col items-center justify-center shadow-[0_1px_2px_rgba(11,27,43,0.04)]">
      <svg
        viewBox="0 0 320 184"
        className="w-full max-w-[320px] h-auto overflow-visible"
        role="img"
        aria-label={`Balance scale comparing ${symbol} money in versus running costs`}
      >
        {/* Central Pillar */}
        <rect
          x={cx - 4}
          y={cy}
          width="8"
          height="94"
          rx="4"
          fill="#C9C1AD"
        />

        {/* Pedestal Base */}
        <path
          d={`M ${cx - 48} 158 L ${cx - 38} 148 L ${cx + 38} 148 L ${cx + 48} 158 Z`}
          fill="#0B1B2B"
        />
        <rect
          x={cx - 52}
          y="156"
          width="104"
          height="7"
          rx="3.5"
          fill="#102A43"
        />

        {/* Tilting Brass Beam */}
        <line
          x1={leftX}
          y1={leftY}
          x2={rightX}
          y2={rightY}
          stroke="#B18B32"
          strokeWidth="6.5"
          strokeLinecap="round"
        />

        {/* Left Chain & Green Money-In Pan */}
        <line
          x1={leftX}
          y1={leftY + 2}
          x2={leftX}
          y2={leftPanY}
          stroke="#C9C1AD"
          strokeWidth="2.5"
        />
        <path
          d={`M ${leftX - 24} ${leftPanY} L ${leftX + 24} ${leftPanY} L ${leftX + 18} ${leftPanY + 12} L ${leftX - 18} ${leftPanY + 12} Z`}
          fill="#216B4D"
        />
        <text
          x={leftX}
          y={leftPanY + 28}
          textAnchor="middle"
          fill="#0B1B2B"
          fontSize="13.5"
          fontWeight="700"
          className="tabular-nums"
        >
          {shortScaleLabel(moneyInMinor)}
        </text>

        {/* Right Chain & Red Costs Pan */}
        <line
          x1={rightX}
          y1={rightY + 2}
          x2={rightX}
          y2={rightPanY}
          stroke="#C9C1AD"
          strokeWidth="2.5"
        />
        <path
          d={`M ${rightX - 24} ${rightPanY} L ${rightX + 24} ${rightPanY} L ${rightX + 18} ${rightPanY + 12} L ${rightX - 18} ${rightPanY + 12} Z`}
          fill="#A13C3C"
        />
        <text
          x={rightX}
          y={rightPanY + 28}
          textAnchor="middle"
          fill="#0B1B2B"
          fontSize="13.5"
          fontWeight="700"
          className="tabular-nums"
        >
          {shortScaleLabel(runningCostsMinor)}
        </text>

        {/* Center Pivot Pin */}
        <circle cx={cx} cy={cy} r="9" fill="#0B1B2B" />
        <circle cx={cx} cy={cy} r="4.2" fill="#B18B32" />
      </svg>

      <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.22em] text-muted-grey">
        {caption}
      </p>
    </div>
  );
}
