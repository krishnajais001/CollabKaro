import { ApiError } from "../utils/api-error.js";

export const errorHandler = (err, req, res, next) => {
  const statusCode = err instanceof ApiError ? err.statusCode : 500;
  const message = err.message || "Internal Server Error";
  const errors = err instanceof ApiError ? err.errors : [];

  return res.status(statusCode).json({
    statusCode,
    data: null,
    message,
    success: false,
    errors,
  });
};
