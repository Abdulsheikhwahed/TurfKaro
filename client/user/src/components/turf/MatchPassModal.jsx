import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Clock3,
  IndianRupee,
  Loader2,
  MapPin,
  QrCode,
  ShieldCheck,
  X,
} from "lucide-react";

const PASS_PAYLOAD_FALLBACK = (passCode) =>
  JSON.stringify({ type: "turfkaro-pass", version: 1, passCode });

const formatCheckedInTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });
};

const MatchPassModal = ({ booking, onClose }) => {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrError, setQrError] = useState("");
  const [generating, setGenerating] = useState(true);

  const passCode = booking?.passCode || "";
  const passPayload =
    booking?.passPayload || (passCode ? PASS_PAYLOAD_FALLBACK(passCode) : "");

  // Close on Escape and lock background scroll while the pass is open.
  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  // Render the real, scannable QR for this booking's pass code.
  useEffect(() => {
    let cancelled = false;

    if (!passPayload) {
      setQrDataUrl("");
      setQrError("This booking doesn't have a match pass code yet.");
      setGenerating(false);
      return undefined;
    }

    setGenerating(true);
    setQrError("");

    QRCode.toDataURL(passPayload, {
      width: 480,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#0B0F14FF", light: "#FFFFFFFF" },
    })
      .then((url) => {
        if (cancelled) return;
        setQrDataUrl(url);
      })
      .catch(() => {
        if (cancelled) return;
        setQrError("Could not generate the QR code. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setGenerating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [passPayload]);

  if (!booking) return null;

  const turf = booking.turf || {};
  const displayCode = passCode
    ? passCode.replace(/^TK-/i, "TK-")
    : String(booking._id || "").slice(-6).toUpperCase();
  const isCheckedIn = Boolean(booking.checkedInAt);
  const isCancelled = booking.status === "cancelled" || booking.status === "refunded";
  const isPaid = booking.paymentStatus === "paid";
  const paymentMethod = booking.paymentMethod || "online";
  const amount = Number(booking.totalPrice || 0).toLocaleString("en-IN");
  const sports = turf.sportTypes?.length
    ? turf.sportTypes.join(" • ")
    : "Multi-Sport Arena";

  let paymentLabel = "Paid";
  if (!isPaid) {
    paymentLabel =
      paymentMethod === "offline"
        ? `Pay ₹${amount} at the turf`
        : "Payment pending";
  } else if (paymentMethod === "offline") {
    paymentLabel = "Paid at venue";
  } else {
    paymentLabel = "Paid online";
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-pass-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className="my-auto w-full max-w-md overflow-hidden rounded-2xl border border-tk-border bg-tk-surface text-tk-text shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-tk-border p-5">
          <div className="min-w-0">
            <span className="font-mono text-[13px] font-semibold tracking-wide text-tk-accent">
              #{displayCode}
            </span>
            <h3
              id="match-pass-title"
              className="mt-0.5 font-display text-xl font-semibold leading-snug text-tk-text"
            >
              {turf.name || "Turf Arena"}
            </h3>
            <p className="mt-1 flex items-center gap-1 text-xs text-tk-muted">
              <MapPin size={12} className="shrink-0" />
              <span className="truncate">{turf.location || "—"}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close match pass"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-tk-border text-tk-text transition hover:border-tk-accent hover:text-tk-accent"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col items-center gap-5 px-6 py-7 text-center">
          <div className="relative rounded-2xl border border-tk-border bg-white p-4 shadow-sm">
            {generating ? (
              <div className="flex h-44 w-44 flex-col items-center justify-center gap-2 text-slate-500">
                <Loader2 size={26} className="animate-spin" />
                <span className="text-xs font-medium">Generating pass…</span>
              </div>
            ) : qrError ? (
              <div className="flex h-44 w-44 flex-col items-center justify-center gap-2 px-4 text-red-600">
                <QrCode size={26} />
                <span className="text-xs font-medium">{qrError}</span>
              </div>
            ) : (
              <img
                src={qrDataUrl}
                alt={`Gate check-in QR code for booking ${displayCode}`}
                className="h-44 w-44"
              />
            )}
          </div>

          {passCode && (
            <p className="font-mono text-[13px] font-semibold tracking-[0.18em] text-tk-muted">
              {passCode}
            </p>
          )}

          <div className="space-y-1">
            <p className="font-mono text-[13px] font-semibold tabular-nums text-tk-text">
              {booking.timeSlot?.dayLabel || "Date unavailable"} •{" "}
              {booking.timeSlot?.slotLabel || "Time unavailable"}
            </p>
            <p className="text-sm text-tk-muted">{sports}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isPaid
                  ? "bg-tk-accent-15 text-tk-accent"
                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
              }`}
            >
              {isPaid ? (
                <CheckCircle2 size={13} />
              ) : (
                <Clock3 size={13} />
              )}
              {paymentLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-tk-border px-3 py-1 text-xs font-semibold text-tk-text">
              <IndianRupee size={12} />
              {amount}
            </span>
            {isCheckedIn && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <ShieldCheck size={13} />
                Checked in
              </span>
            )}
            {isCancelled && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-error/10 px-3 py-1 text-xs font-semibold text-error">
                Cancelled
              </span>
            )}
          </div>

          {isCheckedIn ? (
            <div className="w-full rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
              Verified at the venue
              {formatCheckedInTime(booking.checkedInAt)
                ? ` at ${formatCheckedInTime(booking.checkedInAt)}`
                : ""}
              . Payment is marked as paid.
            </div>
          ) : isCancelled ? (
            <p className="text-sm text-tk-muted">
              This booking was cancelled, so this pass is no longer valid for
              entry.
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-tk-muted">
              Show this pass at the arena counter 10 minutes before kick-off.
              {!isPaid
                ? ` Pay ₹${amount} at the counter — scanning this pass confirms your payment and check-in.`
                : " The owner will scan this QR to verify your entry."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default MatchPassModal;
