import { Star } from "lucide-react";

const TONE_TEXT = {
  primary: "text-primary",
  warning: "text-warning",
  error: "text-error",
};

const StarMeter = ({ value = 0, size = 16, tone = "primary" }) => {
  const rating = Math.max(0, Math.min(5, Number(value) || 0));
  return (
    <div
      className="flex items-center gap-0.5"
      role="img"
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
    >
      {[0, 1, 2, 3, 4].map((index) => {
        const fill = Math.max(0, Math.min(1, rating - index));
        return (
          <span
            key={index}
            className="relative inline-flex shrink-0"
            style={{ width: size, height: size }}
          >
            <Star
              size={size}
              strokeWidth={0}
              fill="currentColor"
              className="absolute inset-0 text-base-content/20"
            />
            {fill > 0 && (
              <span
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <Star
                  size={size}
                  strokeWidth={0}
                  fill="currentColor"
                  className={`shrink-0 ${TONE_TEXT[tone] || TONE_TEXT.primary}`}
                />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
};

export default StarMeter;
