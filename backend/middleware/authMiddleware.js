
const crypto = require("crypto");

const SECRET = process.env.AUTH_TOKEN_SECRET;

function createToken(user) {
  if (!SECRET) {
    throw new Error("AUTH_TOKEN_SECRET is missing.");
  }

  const payload = {
    id: user.id,
    employeeId: user.employee_id,
    email: user.email,
    role: user.account_role,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24
  };

  const encodedPayload = Buffer
    .from(JSON.stringify(payload))
    .toString("base64url");

  const signature = crypto
    .createHmac("sha256", SECRET)
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Please log in to continue."
      });
    }

    const token = authHeader.split(" ")[1];
    const parts = token.split(".");

    if (parts.length !== 2) {
      return res.status(401).json({
        message: "Invalid authentication token."
      });
    }

    const [encodedPayload, receivedSignature] = parts;

    const expectedSignature = crypto
      .createHmac("sha256", SECRET)
      .update(encodedPayload)
      .digest();

    const actualSignature = Buffer.from(
      receivedSignature,
      "base64url"
    );

    if (
      actualSignature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(actualSignature, expectedSignature)
    ) {
      return res.status(401).json({
        message: "Invalid authentication token."
      });
    }

    const user = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString()
    );

    if (!user.exp || user.exp < Math.floor(Date.now() / 1000)) {
      return res.status(401).json({
        message: "Session expired. Please log in again."
      });
    }

    req.user = user;
    next();

  } catch (error) {
    return res.status(401).json({
      message: "Authentication failed."
    });
  }
}

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You don't have permission to access this resource."
      });
    }

    next();
  };
}

module.exports = {
  createToken,
  authenticateToken,
  allowRoles
};
