
import jwt from "jsonwebtoken";
import { getPool } from "../db.js";

export async function authenticate(request, response, next) {
  // 1. Read the Authorization header.
  const authHeader = request.get("authorization");
  const match = authHeader?.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return response.status(401).json({
      error: {
        code: "AUTHENTICATION_REQUIRED",
        message: "Please provide an authentication token.",
      },
    });
  }

  const token = match[1].trim();
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not configured.");
  }

  // 2. Verify the token's signature and claims.
  let decoded;

  try {
    decoded = jwt.verify(token, jwtSecret, {
      algorithms: ["HS256"],
      issuer: "check-out-api",
      audience: "check-out-client",
    });
  } catch {
    return response.status(401).json({
      error: {
        code: "INVALID_TOKEN",
        message: "Your token is invalid or expired.",
      },
    });
  }

  // 3. Validate the expected token payload.
  if (
    typeof decoded !== "object" ||
    typeof decoded.sub !== "string" ||
    typeof decoded.martId !== "string" ||
    !["owner", "employee"].includes(decoded.role)
  ) {
    return response.status(401).json({
      error: {
        code: "INVALID_TOKEN",
        message: "Invalid authentication token.",
      },
    });
  }

  // 4. Fetch the user from PostgreSQL.
  const result = await getPool().query(
    `SELECT
       u.id,
       u.mart_id,
       u.employee_id,
       u.full_name,
       u.email,
       u.role,
       u.is_active,
       m.name AS mart_name,
       m.mart_code
     FROM users u
     JOIN marts m ON m.id = u.mart_id
     WHERE u.id = $1`,
    [decoded.sub],
  );

  const user = result.rows[0];

  // 5. Ensure the account is still active and claims are current.
  if (
    !user ||
    !user.is_active ||
    user.mart_id !== decoded.martId ||
    user.role !== decoded.role
  ) {
    return response.status(401).json({
      error: {
        code: "INVALID_TOKEN",
        message: "Your session is no longer valid.",
      },
    });
  }

  // 6. Attach trusted user information to the request.
  request.auth = {
    userId: user.id,
    martId: user.mart_id,
    employeeId: user.employee_id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
    martName: user.mart_name,
    martCode: user.mart_code,
  };

  next();
}

// Middleware for role-based authorization.
export function requireRole(...allowedRoles) {
  return (request, response, next) => {
    if (!request.auth) {
      return response.status(401).json({
        error: {
          code: "AUTHENTICATION_REQUIRED",
          message: "Please log in first.",
        },
      });
    }

    if (!allowedRoles.includes(request.auth.role)) {
      return response.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: "You do not have permission to perform this action.",
        },
      });
    }

    next();
  };
}