import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { format } from "date-fns";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock3,
  Image as ImageIcon,
  IndianRupee,
  Keyboard,
  Loader2,
  MapPin,
  ScanLine,
  ShieldCheck,
  X,
} from "lucide-react";
import axiosInstance from "@hooks/useAxiosInstance";
import Avatar from "@components/common/Avatar";
import { inr } from "@components/command/DashboardUI";
import { toIntendedSlotDate } from "@utils/slotTime";

const formatSlotDate = (value) => {
  const date = toIntendedSlotDate(value);
  return date ? format(date, "EEE, d MMM yyyy") : "—";
};

const formatSlotTime = (value) => {
  const date = toIntendedSlotDate(value);
  return date ? format(date, "h:mm aa") : "—";
};

const formatVerifiedAt = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return format(date, "dd MMM, h:mm aa");
};

const ScanPassModal = ({ open = false, onClose, onVerified }) => {
  const [result, setResult] = useState(null);
  const [cameraState, setCameraState] = useState("idle");
  const [cameraError, setCameraError] = useState("");
  const [scanError, setScanError] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [decoding, setDecoding] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const frameRef = useRef(null);
  const scanningRef = useRef(false);
  const requestRef = useRef(false);
  const openRef = useRef(open);
  const onCloseRef = useRef(onClose);
  const onVerifiedRef = useRef(onVerified);
  const verifyCodeRef = useRef(null);
  const tickRef = useRef(null);

  openRef.current = open;
  onCloseRef.current = onClose;
  onVerifiedRef.current = onVerified;

  const stopCamera = useCallback(() => {
    scanningRef.current = false;
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const verifyCode = useCallback(
    async (rawCode) => {
      const code = String(rawCode || "").trim();
      if (!code) {
        setScanError("Scan a QR code or enter a pass ID first.");
        return;
      }
      if (requestRef.current) return;

      requestRef.current = true;
      stopCamera();
      setCameraState("idle");
      setScanError("");
      setSubmitting(true);

      try {
        const { data } = await axiosInstance.post("/api/owner/bookings/scan", {
          code,
        });
        setResult(data);
        onVerifiedRef.current?.(data);
      } catch (error) {
        setScanError(
          error.response?.data?.message ||
            "Could not verify this pass. Please try again."
        );
      } finally {
        requestRef.current = false;
        setSubmitting(false);
      }
    },
    [stopCamera]
  );

  verifyCodeRef.current = verifyCode;

  tickRef.current = () => {
    if (!scanningRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (
      video &&
      canvas &&
      video.readyState >= 2 &&
      video.videoWidth > 0 &&
      video.videoHeight > 0
    ) {
      const maxDim = 720;
      const scale = Math.min(
        1,
        maxDim / Math.max(video.videoWidth, video.videoHeight)
      );
      const width = Math.max(1, Math.round(video.videoWidth * scale));
      const height = Math.max(1, Math.round(video.videoHeight * scale));

      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const decoded = jsQR(imageData.data, width, height, {
          inversionAttempts: "dontInvert",
        });

        if (decoded?.data) {
          scanningRef.current = false;
          stopCamera();
          setCameraState("idle");
          verifyCodeRef.current?.(decoded.data);
          return;
        }
      }
    }

    frameRef.current = requestAnimationFrame(tickRef.current);
  };

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError("");
    setScanError("");
    setCameraState("starting");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera access isn't supported in this browser. Upload a QR image or type the pass ID below."
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (!openRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setCameraState("error");
        setCameraError(
          "Camera preview isn't available right now. Tap Start Camera to try again, or upload a QR image."
        );
        return;
      }

      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        // Autoplay can reject briefly; the scan loop waits for real frames.
      }

      if (!openRef.current || streamRef.current !== stream) return;

      setCameraState("active");
      scanningRef.current = true;
      frameRef.current = requestAnimationFrame(tickRef.current);
    } catch (error) {
      const name = error?.name;
      let message = error?.message || "Could not start the camera.";
      if (name === "NotAllowedError" || name === "SecurityError") {
        message =
          "Camera permission was blocked. Allow camera access in your browser, or upload a QR photo / enter the pass ID below.";
      } else if (name === "NotFoundError" || name === "OverconstrainedError") {
        message =
          "No usable camera was found. Upload a photo of the QR code or enter the pass ID below.";
      }
      setCameraError(message);
      setCameraState("error");
    }
  }, [stopCamera]);

  // Start fresh whenever the modal opens and release the camera on close.
  useEffect(() => {
    if (!open) return undefined;

    setResult(null);
    setScanError("");
    setCameraError("");
    setManualCode("");
    setSubmitting(false);
    setDecoding(false);
    setCameraState("idle");
    startCamera();

    return () => {
      stopCamera();
    };
  }, [open, startCamera, stopCamera]);

  // Close on Escape and lock page scroll while open.
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape" && !requestRef.current) {
        onCloseRef.current?.();
      }
    };
    document.addEventListener("keydown", handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Always stop the camera track if the component unmounts.
  useEffect(() => () => stopCamera(), [stopCamera]);

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setScanError("Please choose an image file that contains a QR code.");
      return;
    }

    stopCamera();
    setCameraState("idle");
    setCameraError("");
    setScanError("");
    setDecoding(true);

    const objectUrl = URL.createObjectURL(file);
    try {
      const image = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () =>
          reject(new Error("Could not read that image file."));
        img.src = objectUrl;
      });

      const maxDim = 1400;
      const scale = Math.min(
        1,
        maxDim / Math.max(image.naturalWidth, image.naturalHeight)
      );
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(image, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);

      const decoded =
        jsQR(imageData.data, width, height, {
          inversionAttempts: "attemptBoth",
        }) || jsQR(imageData.data, width, height);

      if (!decoded?.data) {
        setScanError(
          "No QR code was found in that image. Try a clearer, closer photo or enter the pass ID below."
        );
        setDecoding(false);
        return;
      }

      setDecoding(false);
      await verifyCode(decoded.data);
    } catch (error) {
      setDecoding(false);
      setScanError(
        error?.message || "Could not read that image. Please try another file."
      );
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };

  const handleManualSubmit = (event) => {
    event.preventDefault();
    verifyCode(manualCode);
  };

  const handleScanNext = () => {
    setResult(null);
    setScanError("");
    setCameraError("");
    setCameraState("idle");
    requestAnimationFrame(() => {
      startCamera();
    });
  };

  if (!open) return null;

  const busy = submitting || decoding;
  const booking = result?.booking;
  const isAlreadyCheckedIn = Boolean(result?.alreadyCheckedIn);
  const isPaid = booking?.paymentStatus === "paid";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scan-pass-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !requestRef.current) {
          onCloseRef.current?.();
        }
      }}
    >
      <div className="my-auto w-full max-w-md overflow-hidden rounded-md border border-base-content/10 bg-base-100 text-base-content shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-base-content/10 p-5">
          <div>
            <h2
              id="scan-pass-title"
              className="flex items-center gap-2 text-lg font-semibold"
            >
              <ScanLine size={18} className="text-primary" />
              Scan Match Pass
            </h2>
            <p className="mt-1 text-xs text-base-content/60">
              Scan the player&apos;s QR pass to confirm payment and check them in
              at the gate.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCloseRef.current?.()}
            disabled={requestRef.current}
            aria-label="Close scanner"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-base-content/15 text-base-content/80 transition hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {result ? (
          <div className="space-y-5 p-5">
            <div
              className={`flex flex-col items-center gap-2 rounded-md border px-4 py-5 text-center ${
                isAlreadyCheckedIn
                  ? "border-warning/30 bg-warning/10"
                  : "border-success/30 bg-success/10"
              }`}
            >
              <span
                className={`inline-flex h-12 w-12 items-center justify-center rounded-full ${
                  isAlreadyCheckedIn
                    ? "bg-warning/20 text-warning"
                    : "bg-success/20 text-success"
                }`}
              >
                {isAlreadyCheckedIn ? (
                  <Clock3 size={24} />
                ) : (
                  <CheckCircle2 size={24} />
                )}
              </span>
              <h3 className="text-lg font-semibold">
                {isAlreadyCheckedIn
                  ? "Pass already verified"
                  : "Pass verified — payment confirmed"}
              </h3>
              <p className="text-sm text-base-content/70">{result?.message}</p>
            </div>

            {booking && (
              <div className="space-y-3 rounded-md border border-base-content/10 bg-base-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="tk-mono text-xs font-semibold text-primary">
                    #
                    {booking.passCode ||
                      String(booking.id || "").slice(-6).toUpperCase()}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="badge badge-success badge-sm gap-1 font-semibold">
                      <IndianRupee size={11} />
                      {isPaid ? "Paid" : booking.paymentStatus || "Pending"}
                    </span>
                    <span className="badge badge-primary badge-sm gap-1 font-semibold">
                      <ShieldCheck size={11} />
                      Checked in
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 border-y border-base-content/10 py-3">
                  <Avatar
                    src={booking.userAvatar}
                    name={booking.userName || "Unknown player"}
                    className="h-9 w-9"
                    textClassName="text-xs"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {booking.userName || "Unknown player"}
                    </p>
                    <p className="truncate text-xs text-base-content/60">
                      {booking.userPhone || booking.userEmail || "—"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="tk-mono text-sm font-semibold tabular-nums">
                      {inr(booking.totalPrice)}
                    </p>
                    <p className="text-[11px] text-base-content/55">
                      {booking.paymentMethod === "offline"
                        ? "Collected at venue"
                        : "Paid online"}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 gap-1.5 text-xs text-base-content/75 sm:grid-cols-2">
                  <div className="flex items-center gap-1.5">
                    <MapPin size={13} className="shrink-0 text-base-content/50" />
                    <span className="truncate">
                      {booking.turfName || "Unknown turf"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono tabular-nums">
                    <Clock3 size={13} className="shrink-0 text-base-content/50" />
                    <span>
                      {formatSlotDate(booking.startTime)} •{" "}
                      {formatSlotTime(booking.startTime)} –{" "}
                      {formatSlotTime(booking.endTime)}
                    </span>
                  </div>
                </dl>

                {booking.checkedInAt && (
                  <p className="border-t border-base-content/10 pt-2 text-[11px] text-base-content/55">
                    Verified at {formatVerifiedAt(booking.checkedInAt)}
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleScanNext}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded bg-primary px-4 py-2.5 text-sm font-semibold text-primary-content transition hover:brightness-95"
              >
                <ScanLine size={16} />
                Scan Next Pass
              </button>
              <button
                type="button"
                onClick={() => onCloseRef.current?.()}
                className="rounded border border-base-content/15 px-4 py-2.5 text-sm font-semibold text-base-content transition hover:border-primary"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 p-5">
            <div className="relative aspect-square w-full overflow-hidden rounded-md border border-base-content/10 bg-black">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-cover transition-opacity ${
                  cameraState === "active" ? "opacity-100" : "opacity-0"
                }`}
              />
              <canvas ref={canvasRef} className="hidden" />

              {busy ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/75 text-white">
                  <Loader2 size={26} className="animate-spin" />
                  <span className="text-xs font-medium">
                    {decoding ? "Reading QR image…" : "Verifying pass…"}
                  </span>
                </div>
              ) : cameraState === "starting" ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-base-300/70 text-base-content/80">
                  <Loader2 size={24} className="animate-spin" />
                  <span className="text-xs font-medium">Starting camera…</span>
                </div>
              ) : cameraState === "active" ? (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute left-1/2 top-1/2 h-52 w-52 max-h-[68%] max-w-[68%] -translate-x-1/2 -translate-y-1/2">
                    <span className="absolute left-0 top-0 h-7 w-7 rounded-tl border-l-2 border-t-2 border-primary" />
                    <span className="absolute right-0 top-0 h-7 w-7 rounded-tr border-r-2 border-t-2 border-primary" />
                    <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl border-b-2 border-l-2 border-primary" />
                    <span className="absolute bottom-0 right-0 h-7 w-7 rounded-br border-b-2 border-r-2 border-primary" />
                    <span className="absolute inset-x-1 top-1/2 h-0.5 -translate-y-1/2 animate-pulse bg-primary/90" />
                  </div>
                  <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-white backdrop-blur">
                    Align the QR inside the frame
                  </span>
                </div>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-base-300/60 px-6 text-center text-base-content/70">
                  <Camera size={26} />
                  <p className="text-xs leading-relaxed">
                    {cameraState === "error"
                      ? cameraError
                      : "Camera is paused. Start the camera to scan another pass."}
                  </p>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="mt-1 inline-flex items-center gap-1.5 rounded border border-base-content/15 bg-base-100 px-3 py-1.5 text-xs font-semibold text-base-content transition hover:border-primary hover:text-primary"
                  >
                    <Camera size={14} />
                    Start Camera
                  </button>
                </div>
              )}
            </div>

            {scanError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-error/30 bg-error/10 px-3 py-2.5 text-sm text-error"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <p className="min-w-0 flex-1">{scanError}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={startCamera}
                disabled={busy || cameraState === "starting"}
                className="inline-flex items-center gap-1.5 rounded border border-base-content/15 px-3 py-2 text-xs font-semibold text-base-content transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Camera size={15} />
                {cameraState === "active" ? "Restart Camera" : "Start Camera"}
              </button>

              <label
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded border border-base-content/15 px-3 py-2 text-xs font-semibold text-base-content transition hover:border-primary hover:text-primary ${
                  busy ? "pointer-events-none opacity-50" : ""
                }`}
              >
                <ImageIcon size={15} />
                Upload QR Image
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                  disabled={busy}
                />
              </label>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-2 border-t border-base-content/10 pt-4">
              <label
                htmlFor="owner-manual-pass"
                className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-base-content/60"
              >
                <Keyboard size={13} />
                Or enter pass ID manually
              </label>
              <div className="flex gap-2">
                <input
                  id="owner-manual-pass"
                  value={manualCode}
                  onChange={(event) => setManualCode(event.target.value)}
                  placeholder="TK-XXXXXXXX"
                  autoComplete="off"
                  spellCheck={false}
                  className="input input-bordered input-sm h-10 min-w-0 flex-1 font-mono uppercase"
                />
                <button
                  type="submit"
                  disabled={busy || !manualCode.trim()}
                  className="inline-flex h-10 items-center gap-1.5 rounded bg-primary px-4 text-sm font-semibold text-primary-content transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <ShieldCheck size={15} />
                  )}
                  Verify
                </button>
              </div>
              <p className="text-[11px] text-base-content/50">
                You can also paste the text decoded from the player&apos;s QR
                code.
              </p>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default ScanPassModal;
