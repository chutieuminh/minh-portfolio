import type { ApiErrorDetail } from '@/types/api';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];

  constructor(message: string, status: number, code = 'API_ERROR', details?: ApiErrorDetail[]) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isValidationError(): boolean {
    return this.status === 400 || this.status === 422;
  }

  get isRateLimited(): boolean {
    return this.status === 429;
  }
}

export function mapHttpStatusMessage(status: number, fallback?: string): string {
  if (fallback) return fallback;
  switch (status) {
    case 400:
      return 'Invalid request parameters.';
    case 401:
      return 'Authentication required. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource could not be found.';
    case 413:
      return 'Uploaded file exceeds the allowed size limit.';
    case 422:
      return 'Submitted data failed validation. Please review highlighted fields.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    default:
      return status >= 500
        ? 'The server encountered an unexpected error. Please try again later.'
        : 'Unable to complete the request.';
  }
}
