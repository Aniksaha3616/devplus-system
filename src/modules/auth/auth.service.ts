
import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";

import pool from "../../config/database";

import type {
  RegisterUserInput,
  PublicUser
} from "./auth.types";

interface UserWithPassword extends PublicUser {
  password: string;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

// Registration Service
export const registerUser = async (
  input: RegisterUserInput
): Promise<PublicUser> => {

  const saltRounds = 10;

  const hashedPassword = await bcrypt.hash(
    input.password,
    saltRounds
  );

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

// Login Service
export const loginUser = async (
  email: string,
  password: string
): Promise<LoginResult | null> => {

  // Find user by email
  const result = await pool.query<UserWithPassword>(
    `SELECT
      id,
      name,
      email,
      password,
      role,
      created_at,
      updated_at
     FROM users
     WHERE email = $1
     LIMIT 1`,
    [email]
  );

  const user = result.rows[0];

  // Check user existence
  if (!user) {
    return null;
  }

  // Compare password with bcrypt hash
  const isPasswordCorrect = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordCorrect) {
    return null;
  }

  // Validate JWT secret
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters");
  }

  // Generate JWT token
  const expiresIn = process.env.JWT_EXPIRES_IN || "1d";

  const token = jwt.sign(
    {
      id: user.id,
      name: user.name,
      role: user.role
    },
    jwtSecret,
    {
      expiresIn: expiresIn as SignOptions["expiresIn"]
    }
  );

  // Remove password before returning user
  const {
    password: _password,
    ...publicUser
  } = user;

  return {
    token,
    user: publicUser
  };
};
