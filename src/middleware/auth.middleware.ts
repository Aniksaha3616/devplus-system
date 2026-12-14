
import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

import type {
  AuthenticatedUser,
  UserRole
} from "../modules/auth/auth.types";

// Validate user role
const isUserRole = (value: unknown): value is UserRole => {
  return value === "contributor" || value === "maintainer";
};

// Validate decoded JWT payload
const isAuthenticatedPayload = (
  payload: string | JwtPayload
): payload is JwtPayload & AuthenticatedUser => {

  if (typeof payload !== "object" || payload === null) {
    return false;
  }

  return (
    typeof payload.id === "number" &&
    Number.isInteger(payload.id) &&
    typeof payload.name === "string" &&
    isUserRole(payload.role)
  );
};

// JWT Authentication Middleware
export const authenticate: RequestHandler = (
  req,
  res,
  next
): void => {

  // Read Authorization header
  const authorization = req.header("Authorization");

  if (!authorization) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
      errors: "Authorization token is missing"
    });
    return;
  }

  // Assignment uses Authorization: <JWT_TOKEN>.
  // Also accept Bearer format for compatibility.
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : authorization.trim();

  if (!token) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
      errors: "Authorization token is missing"
    });
    return;
  }

  // Validate JWT secret
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret || jwtSecret.length < 32) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      errors: "JWT configuration error"
    });
    return;
  }

  let decoded: string | JwtPayload;

  try {

    decoded = jwt.verify(token, jwtSecret, {
      algorithms: ["HS256"]
    });

  } catch {

    res.status(401).json({
      success: false,
      message: "Unauthorized",
      errors: "Invalid or expired token"
    });
    return;
  }

  // Validate token payload
  if (!isAuthenticatedPayload(decoded)) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
      errors: "Invalid token payload"
    });
    return;
  }

  // Attach authenticated user to request
  req.user = {
    id: decoded.id,
    name: decoded.name,
    role: decoded.role
  };

  // Continue to next middleware or controller
  next();
};

// Role Authorization Middleware
export const authorizeRoles = (
  ...allowedRoles: UserRole[]
): RequestHandler => {

  return (req, res, next): void => {

    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
        errors: "Please log in first"
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "Forbidden",
        errors: "You do not have permission to perform this action"
      });
      return;
    }

    next();
  };
};
