import QRCode from "qrcode";
import cloudinary from "./cloudinary.js";

// Generates a QR code for the given content (the match-pass payload) as a data
// URL, uploads it to Cloudinary and returns the secure URL. The uploaded image
// is used in confirmation emails; the player app renders the same payload live.
async function generateQRCode(content) {
  try {
    if (!content || typeof content !== "string") {
      throw new Error("QR content is required");
    }

    const qrCodeDataURL = await QRCode.toDataURL(content, {
      width: 600,
      margin: 2,
      errorCorrectionLevel: "M",
    });

    const uploadResponse = await cloudinary.uploader.upload(qrCodeDataURL, {
      folder: "TurfKaro/qrcode",
    });

    console.log("QR code has been generated and uploaded successfully!");
    return uploadResponse.secure_url;
  } catch (error) {
    console.error("Error generating or uploading QR code:", error);
    throw error;
  }
}

export default generateQRCode;
