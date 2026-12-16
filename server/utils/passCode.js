import crypto from "crypto";

// Human-friendly alphabet without ambiguous characters (0/O, 1/I).
const PASS_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const PASS_CODE_PATTERN = /^TK-[A-Z0-9]{4,16}$/;

export const generatePassCode = () => {
  let code = "";
  for (let i = 0; i < 8; i += 1) {
    code += PASS_ALPHABET[crypto.randomInt(0, PASS_ALPHABET.length)];
  }
  return `TK-${code}`;
};

// The exact string encoded inside the match-pass QR code.
export const buildPassPayload = (passCode) =>
  JSON.stringify({
    type: "turfkaro-pass",
    version: 1,
    passCode: String(passCode || "").toUpperCase(),
  });

const normalizePassCode = (value) => {
  const code = String(value || "").trim().toUpperCase();
  return PASS_CODE_PATTERN.test(code) ? code : null;
};

// Accepts a QR payload (JSON or prefixed text), a bare pass code, or a value
// copied from the pass card. Returns the normalized pass code or null.
export const parsePassPayload = (raw) => {
  if (raw == null) return null;
  let text = String(raw).trim();
  if (!text) return null;

  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    text = text.slice(1, -1).trim();
  }

  if (text.startsWith("{")) {
    try {
      const data = JSON.parse(text);
      const candidate = data?.passCode || data?.code || data?.pass;
      if (data?.type === "turfkaro-pass" && candidate) {
        return normalizePassCode(candidate);
      }
    } catch {
      // Fall through to the other formats.
    }
  }

  const prefixed = text.match(/^TURFKARO-PASS:(.+)$/i);
  if (prefixed) return normalizePassCode(prefixed[1]);

  return normalizePassCode(text);
};

// Older bookings were created before pass codes existed. Lazily allocate one
// the first time the booking is read so every player sees a scannable pass.
export const ensurePassCode = async (booking) => {
  if (!booking) return null;
  if (booking.passCode) return booking.passCode;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generatePassCode();
    const existing = await booking.constructor.exists({ passCode: code });
    if (existing) continue;
    booking.passCode = code;
    try {
      await booking.save();
      return code;
    } catch (error) {
      if (error?.code !== 11000) throw error;
      booking.passCode = undefined;
    }
  }

  throw new Error("Could not allocate a match pass code");
};
