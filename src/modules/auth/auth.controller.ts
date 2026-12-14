
import type { RequestHandler } from "express";
import type { ParamsDictionary } from "express-serve-static-core";

import { registerUser } from "./auth.service";
import { loginUser } from "./auth.service";

import type { LoginRequestBody } from "./auth.types";
import type {
  SignupRequestBody,
  UserRole
} from "./auth.types";

const isUserRole = (value: unknown): value is UserRole => {
  return value === "contributor" || value === "maintainer";
};

const isDuplicateEmailError = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
};

export const signup: RequestHandler<
  ParamsDictionary,
  unknown,
  SignupRequestBody
> = async (req, res): Promise<void> => {

  const body = req.body ?? {};

  const name =
    typeof body.name === "string" ? body.name.trim() : "";

  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";

  const password =
    typeof body.password === "string" ? body.password : "";

  const errors: Record<string, string> = {};

  // Validate name
  if (!name) {
    errors.name = "Name is required";
  }

  // Validate email
  if (!email) {
    errors.email = "Email is required";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Please provide a valid email address";
  }

  // Validate password
  if (!password) {
    errors.password = "Password is required";
  }

  // Default role
  let role: UserRole = "contributor";

  if (body.role !== undefined) {
    if (isUserRole(body.role)) {
      role = body.role;
    } else {
      errors.role = "Role must be contributor or maintainer";
    }
  }

  // Return validation errors
  if (Object.keys(errors).length > 0) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });

    return;
  }

  try {

    const user = await registerUser({
      name,
      email,
      password,
      role
    });

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user
    });

  } catch (error) {

    if (isDuplicateEmailError(error)) {
      res.status(409).json({
        success: false,
        message: "Email already exists",
        errors: {
          email: "This email is already registered"
        }
      });

      return;
    }

    console.error("Signup error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
      errors: "User registration failed"
    });
  }
};

export const login: RequestHandler<
  ParamsDictionary,
  unknown,
  LoginRequestBody
> = async (req, res): Promise<void> => {

  const body = req.body ?? {};

  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";

  const password =
    typeof body.password === "string"
      ? body.password
      : "";

  const errors: Record<string, string> = {};

  // Validate email
  if (!email) {
    errors.email = "Email is required";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Please provide a valid email address";
  }

  // Validate password
  if (!password) {
    errors.password = "Password is required";
  }

  if (Object.keys(errors).length > 0) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });

    return;
  }

  try {

    const result = await loginUser(email, password);

    if (!result) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
        errors: null
      });

      return;
    }

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        token: result.token,
        user: result.user
      }
    });

  } catch (error) {

    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
      errors: "Login failed"
    });
  }
};
