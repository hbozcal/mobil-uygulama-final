export type AppErrorCode =
  | 'NETWORK'
  | 'OFFLINE'
  | 'TIMEOUT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INVALID_RESPONSE'
  | 'SERVER'
  | 'UNKNOWN';

type AppErrorOptions = {
  cause?: unknown;
  status?: number;
  details?: unknown;
  /** UI / log için insan okunur mesaj; yoksa `code` kullanılır */
  message?: string;
};

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status?: number;
  readonly details?: unknown;

  constructor(code: AppErrorCode, options: AppErrorOptions = {}) {
    super(options.message ?? code, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'AppError';
    this.code = code;
    this.status = options.status;
    this.details = options.details;
  }
}

export class ApiError extends AppError {
  constructor(
    code: AppErrorCode = 'SERVER',
    status?: number,
    details?: unknown,
    cause?: unknown,
    message?: string,
  ) {
    super(code, { status, details, cause, message });
    this.name = 'ApiError';
  }
}

export class NetworkError extends AppError {
  constructor(cause?: unknown) {
    super('NETWORK', { cause });
    this.name = 'NetworkError';
  }
}

export class OfflineError extends AppError {
  constructor() {
    super('OFFLINE');
    this.name = 'OfflineError';
  }
}

export function toAppError(err: unknown, fallback: AppErrorCode = 'UNKNOWN'): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes('network') || msg.includes('failed to fetch')) {
      return new NetworkError(err);
    }
    if (msg.includes('aborted') || msg.includes('timeout')) {
      return new AppError('TIMEOUT', { cause: err });
    }
    return new AppError(fallback, { cause: err, details: { message: err.message } });
  }
  return new AppError(fallback, { details: err });
}
