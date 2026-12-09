import jwt from "jsonwebtoken";

const verifyAdminToken = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header) {
      return res.status(401).json({ message: "Invalid authorization" });
    }
    const token = header.split(" ")[1];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "No token , authorization denied" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded) {
      return res.status(403).json({
        success: false,
        message: "Invalid token , authorization denied",
      });
    }
    req.admin = decoded;
    if (req.admin.role !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    next();
  } catch (error) {
    // Distinguish auth failures from real server errors so clients can react correctly.
    if (error.name === "TokenExpiredError") {
      return res
        .status(401)
        .json({ message: "Session expired. Please log in again." });
    }
    if (error.name === "JsonWebTokenError" || error.name === "NotBeforeError") {
      return res.status(403).json({ success: false, message: "Forbidden: Invalid token" });
    }
    console.error("Error verifying admin token", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export default verifyAdminToken;
