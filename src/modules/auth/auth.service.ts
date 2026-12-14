
import bcrypt from "bcrypt";

import pool from "../../config/database";

import type {
  RegisterUserInput,
  PublicUser
} from "./auth.types";

export const registerUser = async (
  input: RegisterUserInput
): Promise<PublicUser> => {

  // Hash password using bcrypt
  const saltRounds = 10;

  const hashedPassword = await bcrypt.hash(
    input.password,
    saltRounds
  );

  // Insert user into PostgreSQL
  const result = await pool.query<PublicUser>(
    `INSERT INTO users
      (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING
      id,
      name,
      email,
      role,
      created_at,
      updated_at`,
    [
      input.name,
      input.email,
      hashedPassword,
      input.role
    ]
  );

  const user = result.rows[0];

  if (!user) {
    throw new Error("User registration failed");
  }

  return user;
};
