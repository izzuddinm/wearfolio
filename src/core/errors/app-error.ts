export type ErrorCode =
  | "VALIDATION_FAILED"
  | "UNAUTHORIZED"
  | "SESSION_REPLACED"
  | "FORBIDDEN"
  | "FEATURE_DISABLED"
  | "INVALID_CREDENTIALS"
  | "PRODUCT_NOT_FOUND"
  | "CATEGORY_NOT_FOUND"
  | "CATEGORY_ALREADY_EXISTS"
  | "SPU_ALREADY_EXISTS"
  | "SKU_ALREADY_EXISTS"
  | "ORDER_NOT_FOUND"
  | "INSUFFICIENT_STOCK"
  | "INVALID_ORDER_STATUS"
  | "INVALID_FILE_TYPE"
  | "FILE_TOO_LARGE"
  | "UPLOAD_FAILED"
  | "INTERNAL_SERVER_ERROR";

export interface FieldError {
  field: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: ErrorCode;
  public readonly errors?: FieldError[];

  constructor(params: {
    statusCode: number;
    errorCode: ErrorCode;
    message: string;
    errors?: FieldError[];
  }) {
    super(params.message);
    this.name = "AppError";
    this.statusCode = params.statusCode;
    this.errorCode = params.errorCode;
    this.errors = params.errors;
  }
}

export class ValidationError extends AppError {
  constructor(errors: FieldError[], message = "Validation failed") {
    super({
      statusCode: 400,
      errorCode: "VALIDATION_FAILED",
      message,
      errors,
    });
    this.name = "ValidationError";
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required", errorCode: ErrorCode = "UNAUTHORIZED") {
    super({
      statusCode: 401,
      errorCode,
      message,
    });
    this.name = "UnauthorizedError";
  }
}

export class NotFoundError extends AppError {
  constructor(errorCode: ErrorCode, message: string) {
    super({
      statusCode: 404,
      errorCode,
      message,
    });
    this.name = "NotFoundError";
  }
}

export class BusinessError extends AppError {
  constructor(errorCode: ErrorCode, message: string, statusCode = 422) {
    super({
      statusCode,
      errorCode,
      message,
    });
    this.name = "BusinessError";
  }
}
