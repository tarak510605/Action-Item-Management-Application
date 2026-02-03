import { Request, Response, NextFunction } from 'express';
import { APIResponse } from '../../../shared/types';

/**
 * Error handling middleware
 */
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof AppError) {
    const response: APIResponse<null> = {
      success: false,
      error: err.message
    };
    return res.status(err.statusCode).json(response);
  }
  
  // Unexpected errors
  console.error('Unexpected error:', err);
  const response: APIResponse<null> = {
    success: false,
    error: 'Internal server error'
  };
  return res.status(500).json(response);
};

/**
 * Async handler wrapper to catch errors in async route handlers
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Request logging middleware
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
};
