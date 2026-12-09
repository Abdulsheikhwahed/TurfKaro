import jwt from "jsonwebtoken";

const verifyOwnerToken = async (req, res, next) => {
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
    if(req.owner.role !=="owner"){
        return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    next();
  } catch (err) {
    // Distinguish auth failures from real server errors so clients can react correctly.
    if (err.name === "TokenExpiredError") {
      return res
        .status(401)
        .json({ message: "Session expired. Please log in again." });
    }
    if (err.name === "JsonWebTokenError" || err.name === "NotBeforeError") {
      return res.status(403).json({ success: false, message: "Forbidden: Invalid token" });
    }
    console.error("Error verifying owner token", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export default verifyOwnerToken;
