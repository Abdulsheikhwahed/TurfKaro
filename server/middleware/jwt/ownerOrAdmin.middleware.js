import jwt from "jsonwebtoken";

// Accepts either an owner or an admin token. Used by the shared profile
// endpoints so both roles can manage their own account.
const verifyOwnerOrAdminToken = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header)
      return res.status(401).json({ message: "Invalid authorization" });
    const token = header.split(" ")[1];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "No token , authorization denied" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded) {
      return res
        .status(403)
        .json({
          success: false,
          message: "Invalid token , authorization denied",
        });
    }
    req.owner = decoded;
    if (req.owner.role !== "owner" && req.owner.role !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res
        .status(401)
        .json({ message: "Session expired. Please log in again." });
    }
    if (err.name === "JsonWebTokenError" || err.name === "NotBeforeError") {
      return res
        .status(403)
        .json({ success: false, message: "Forbidden: Invalid token" });
    }
    console.error("Error verifying owner/admin token", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export default verifyOwnerOrAdminToken;
