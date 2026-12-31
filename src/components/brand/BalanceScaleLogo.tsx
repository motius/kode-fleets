interface BalanceScaleLogoProps {
  variant?: "light" | "dark";
  compact?: boolean;
}

export function BalanceScaleLogo({
  variant = "light",
  compact = false,
}: BalanceScaleLogoProps) {
  const stroke = variant === "light" ? "#B18B32" : "#102A43";
  const textPrimary = variant === "light" ? "text-white" : "text-imperial-deep";
  const textSecondary =
    variant === "light" ? "text-white/65" : "text-muted-grey";

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        width={compact ? 28 : 34}
        height={compact ? 28 : 34}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="8"
          stroke={stroke}
          strokeOpacity={variant === "light" ? "0.45" : "0.25"}
          strokeWidth="1.25"
        />
        <line
          x1="20"
          y1="8"
          x2="20"
          y2="30"
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <line
          x1="10"
          y1="13"
          x2="30"
          y2="13"
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M10 13L7 21H13L10 13Z"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M30 13L27 21H33L30 13Z"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <line
          x1="14"
          y1="30"
          x2="26"
          y2="30"
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle cx="20" cy="13" r="1.75" fill={stroke} />
      </svg>

      {!compact && (
        <div className="leading-none">
          <p
            className={`font-serif text-[17px] font-semibold tracking-[0.08em] ${textPrimary}`}
          >
            KODE FLEETS
          </p>
          <p
            className={`mt-1 text-[10px] font-medium uppercase tracking-[0.2em] ${textSecondary}`}
          >
            By MOTIUS
          </p>
        </div>
      )}
    </div>
  );
}
