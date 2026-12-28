
import { Router } from "express";
import bcrypt from "bcryptjs";
import { getPool } from "../db.js";
import {
  authenticate,
  requireRole,
} from "../middleware/auth.middleware.js";

const router = Router();

router.get(
  "/",
  authenticate,
  requireRole("owner"),
  async (request, response) => {
    const limit =
      request.query.limit === undefined
        ? 50
        : Number(request.query.limit);

    const offset =
      request.query.offset === undefined
        ? 0
        : Number(request.query.offset);

    // Validate pagination.
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100 ||
      !Number.isInteger(offset) ||
      offset < 0
    ) {
      return response.status(400).json({
        error: {
          code: "INVALID_PAGINATION",
          message: "Limit must be 1–100 and offset must be zero or greater.",
        },
      });
    }

    const pool = getPool();

    // Fetch employees and total count for this owner's mart.
    const [employeesResult, countResult] = await Promise.all([
      pool.query(
        `SELECT
           id,
           employee_id,
           full_name,
           role,
           is_active,
           created_at
         FROM users
         WHERE mart_id = $1
           AND role = 'employee'
         ORDER BY created_at DESC, full_name ASC
         LIMIT $2 OFFSET $3`,
        [request.auth.martId, limit, offset],
      ),

      pool.query(
        `SELECT COUNT(*)::int AS total
         FROM users
         WHERE mart_id = $1
           AND role = 'employee'`,
        [request.auth.martId],
      ),
    ]);

    return response.status(200).json({
      message: "Employees retrieved successfully.",
      data: {
        employees: employeesResult.rows.map((employee) => ({
          id: employee.id,
          employeeId: employee.employee_id,
          fullName: employee.full_name,
          role: employee.role,
          isActive: employee.is_active,
          createdAt: employee.created_at,
        })),
        pagination: {
          total: countResult.rows[0].total,
          limit,
          offset,
        },
      },
    });
  },
);

router.post(
  "/",
  authenticate,
  requireRole("owner"),
  async (request, response) => {
    const body = request.body ?? {};

    const employeeId =
      typeof body.employeeId === "string"
        ? body.employeeId.trim().toUpperCase()
        : "";

    const fullName =
      typeof body.fullName === "string"
        ? body.fullName.trim()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    // 1. Validate employee details.
    if (
      !/^[A-Z0-9_-]{1,50}$/.test(employeeId) ||
      fullName.length < 2 ||
      fullName.length > 120 ||
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return response.status(400).json({
        error: {
          code: "INVALID_INPUT",
          message:
            "Provide a valid employee ID, name and password (12–72 bytes).",
        },
      });
    }

    // 2. Hash the employee password.
    const passwordHash = await bcrypt.hash(password, 12);

    const client = await getPool().connect();

    try {
      await client.query("BEGIN");

      // 3. Create employee inside the owner's mart.
      const employeeResult = await client.query(
        `INSERT INTO users (
           mart_id,
           employee_id,
           full_name,
           password_hash,
           role
         )
         VALUES ($1, $2, $3, $4, 'employee')
         RETURNING
           id,
           employee_id,
           full_name,
           role,
           is_active,
           created_at`,
        [
          request.auth.martId,
          employeeId,
          fullName,
          passwordHash,
        ],
      );

      const employee = employeeResult.rows[0];

      // 4. Record who created this employee.
      await client.query(
        `INSERT INTO audit_logs (
           mart_id,
           actor_user_id,
           action,
           entity_type,
           entity_id,
           metadata
         )
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
        [
          request.auth.martId,
          request.auth.userId,
          "employee.created",
          "user",
          employee.id,
          JSON.stringify({
            employeeId: employee.employee_id,
            fullName: employee.full_name,
          }),
        ],
      );

      // 5. Commit both operations.
      await client.query("COMMIT");

      return response.status(201).json({
        message: "Employee created successfully.",
        data: {
          employee: {
            id: employee.id,
            employeeId: employee.employee_id,
            fullName: employee.full_name,
            role: employee.role,
            isActive: employee.is_active,
            createdAt: employee.created_at,
          },
        },
      });
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});

      if (
        error.code === "23505" &&
        error.constraint === "users_mart_employee_id_unique"
      ) {
        return response.status(409).json({
          error: {
            code: "EMPLOYEE_ID_ALREADY_EXISTS",
            message: "This employee ID already exists in your mart.",
          },
        });
      }

      throw error;
    } finally {
      client.release();
    }
  },
);

export default router;
