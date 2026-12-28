
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getPool } from "../db.js";
import { authenticate } from "../middleware/auth.middleware.js";
const router = Router();

router.get("/me", authenticate, (request, response) => {
  response.status(200).json({
    message: "Authenticated successfully.",
    data: {
      user: {
        id: request.auth.userId,
        name: request.auth.fullName,
        email: request.auth.email,
        role: request.auth.role,
      },
      mart: {
        name: request.auth.martName,
        code: request.auth.martCode,
      },
    },
  });
});

router.post("/login", async (request, response) => {
  const body = request.body ?? {};

  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";

  const password =
    typeof body.password === "string"
      ? body.password
      : "";

  // 1. Validate input.
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254 ||
    password.length === 0 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return response.status(400).json({
      error: {
        code: "INVALID_INPUT",
        message: "Please provide a valid email and password.",
      },
    });
  }

  // 2. Check JWT configuration.
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret || Buffer.byteLength(jwtSecret, "utf8") < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes.");
  }

  // 3. Find the owner and their mart.
  const result = await getPool().query(
    `SELECT
       u.id,
       u.mart_id,
       u.full_name,
       u.email,
       u.password_hash,
       u.role,
       u.is_active,
       m.name AS mart_name,
       m.mart_code
     FROM users u
     JOIN marts m ON m.id = u.mart_id
     WHERE lower(u.email) = $1
       AND u.role = 'owner'
     LIMIT 1`,
    [email],
  );

  const owner = result.rows[0];

  // Use the same response for an unknown, inactive or incorrect account.
  if (!owner || !owner.is_active) {
    return response.status(401).json({
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password.",
      },
    });
  }

  // 4. Compare the supplied password with its stored hash.
  const passwordMatches = await bcrypt.compare(
    password,
    owner.password_hash,
  );

  if (!passwordMatches) {
    return response.status(401).json({
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password.",
      },
    });
  }

  // 5. Generate JWT.
  const accessToken = jwt.sign(
    {
      martId: owner.mart_id,
      role: owner.role,
    },
    jwtSecret,
    {
      subject: owner.id,
      algorithm: "HS256",
      expiresIn: "1h",
      issuer: "check-out-api",
      audience: "check-out-client",
    },
  );

  // 6. Return authenticated owner details.
  return response.status(200).json({
    message: "Login successful.",
    data: {
      mart: {
        id: owner.mart_id,
        name: owner.mart_name,
        code: owner.mart_code,
      },
      owner: {
        id: owner.id,
        name: owner.full_name,
        email: owner.email,
        role: owner.role,
      },
      accessToken,
      tokenType: "Bearer",
      expiresIn: 3600,
    },
  });
});


router.post("/register", async (request, response) => {
  const body = request.body ?? {};

  const martName =
    typeof body.martName === "string" ? body.martName.trim() : "";

  const ownerName =
    typeof body.ownerName === "string" ? body.ownerName.trim() : "";

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  const password =
    typeof body.password === "string" ? body.password : "";

  const address =
    typeof body.address === "string" ? body.address.trim() : null;

  // 1. Validate the request.
  if (
    martName.length < 2 ||
    martName.length > 120 ||
    ownerName.length < 2 ||
    ownerName.length > 120 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72 ||
    (body.address != null && typeof body.address !== "string")
  ) {
    return response.status(400).json({
      error: {
        code: "INVALID_INPUT",
        message: "Please provide valid registration details. Passwords must be 12–72 bytes.",
      },
    });
  }

  // 2. Check JWT configuration.
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret || Buffer.byteLength(jwtSecret, "utf8") < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes.");
  }

  // 3. Hash the password before saving it.
  const passwordHash = await bcrypt.hash(password, 12);

  const pool = getPool();
  const client = await pool.connect();

  try {
    // 4. Start a database transaction.
    await client.query("BEGIN");

    // 5. Create the mart.
    const martResult = await client.query(
      `INSERT INTO marts (name, address, contact_email)
       VALUES ($1, $2, $3)
       RETURNING id, name, mart_code`,
      [martName, address || null, email],
    );

    const mart = martResult.rows[0];

    // 6. Create its owner.
    const userResult = await client.query(
      `INSERT INTO users (
         mart_id,
         full_name,
         email,
         password_hash,
         role
       )
       VALUES ($1, $2, $3, $4, 'owner')
       RETURNING id, mart_id, full_name, email, role`,
      [mart.id, ownerName, email, passwordHash],
    );

    const owner = userResult.rows[0];

    // 7. Issue an authentication token.
    const accessToken = jwt.sign(
      {
        martId: owner.mart_id,
        role: owner.role,
      },
      jwtSecret,
      {
        subject: owner.id,
        algorithm: "HS256",
        expiresIn: "1h",
        issuer: "check-out-api",
        audience: "check-out-client",
      },
    );

    // 8. Commit both records together.
    await client.query("COMMIT");

    return response.status(201).json({
      message: "Mart registered successfully.",
      data: {
        mart: {
          id: mart.id,
          name: mart.name,
          code: mart.mart_code,
        },
        owner: {
          id: owner.id,
          name: owner.full_name,
          email: owner.email,
          role: owner.role,
        },
        accessToken,
        tokenType: "Bearer",
        expiresIn: 3600,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    // Duplicate owner email.
    if (
      error.code === "23505" &&
      error.constraint === "users_email_lower_unique"
    ) {
      return response.status(409).json({
        error: {
          code: "EMAIL_ALREADY_REGISTERED",
          message: "An account with this email already exists.",
        },
      });
    }

    throw error;
  } finally {
    client.release();
  }
});

export default router;
