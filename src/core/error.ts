
import { castToError } from '../internal/errors';

export class UpbitError extends Error {}

export class APIError<
  TStatus extends number | undefined = number | undefined,
  THeaders extends Headers | undefined = Headers | undefined,
  TError extends Object | undefined = Object | undefined,
> extends UpbitError {
  /** HTTP status for the response that caused the error */
  readonly status: TStatus;
  /** HTTP headers for the response that caused the error */
  readonly headers: THeaders;
  /** JSON body of the response that caused the error */
  readonly error: TError;
  /** Upbit API error name (e.g. "not_found", "invalid_query_payload") */
  override readonly name: string;

  constructor(
    status: TStatus,
    error: TError,
    message: string | undefined,
    headers: THeaders,
    name?: string | null,
  ) {
    super(`${APIError.makeMessage(status, error, message, name ?? null)}`);
    this.status = status;
    this.headers = headers;
    this.error = error;
    this.name = name ?? '';
  }

  private static makeMessage(
    status: number | undefined,
    error: any,
    message: string | undefined,
    name: string | null,
  ) {
    const errorBody =
      error && typeof error === 'object' && !Array.isArray(error) && Object.keys(error).length > 0 ?
        error
      : undefined;
    const msg =
      message ??
      (errorBody?.message ?
        typeof errorBody.message === 'string' ?
          errorBody.message
        : JSON.stringify(errorBody.message)
      : errorBody ? JSON.stringify(errorBody)
      : undefined);

    if (status && msg) {
      return name ? `${status} [${name}] ${msg}` : `${status} ${msg}`;
    }
    if (status) {
      return `${status} status code (no body)`;
    }
    if (msg) {
      return msg;
    }
    return '(no status code or body)';
  }

  private static parseErrorBody(error: any): { message: string | null; name: string | null } {
    if (!error || typeof error !== 'object' || Array.isArray(error)) {
      return { message: null, name: null };
    }
    // Shape B: {"error": {"name": "...", "message": "..."}}
    const nested = error['error'];
    if (nested != null && typeof nested === 'object' && !Array.isArray(nested)) {
      const rawName = nested['name'];
      const rawMessage = nested['message'];
      return {
        message: rawMessage != null ? String(rawMessage) : null,
        name: rawName != null ? String(rawName) : null,
      };
    }
    // Shape A: {"name": "...", "message": "..."}
    const rawName = error['name'];
    if (rawName != null) {
      const rawMessage = error['message'];
      return {
        message: rawMessage != null ? String(rawMessage) : null,
        name: String(rawName),
      };
    }
    return { message: null, name: null };
  }

  static generate(
    status: number | undefined,
    errorResponse: Object | undefined,
    message: string | undefined,
    headers: Headers | undefined,
  ): APIError {
    if (!status || !headers) {
      return new APIConnectionError({ message, cause: castToError(errorResponse) });
    }

    const error = errorResponse as Record<string, any>;
    const { name: errorName, message: parsedMessage } = APIError.parseErrorBody(error);
    const resolvedMessage = parsedMessage ?? message;

    if (status === 400) {
      return new BadRequestError(status, error, resolvedMessage, headers, errorName);
    }

    if (status === 401) {
      return new AuthenticationError(status, error, resolvedMessage, headers, errorName);
    }

    if (status === 403) {
      return new PermissionDeniedError(status, error, resolvedMessage, headers, errorName);
    }

    if (status === 404) {
      return new NotFoundError(status, error, resolvedMessage, headers, errorName);
    }

    if (status === 409) {
      return new ConflictError(status, error, resolvedMessage, headers, errorName);
    }

    if (status === 418) {
      return new RateLimitPenaltyError(status, error, resolvedMessage, headers, errorName);
    }

    if (status === 422) {
      return new UnprocessableEntityError(status, error, resolvedMessage, headers, errorName);
    }

    if (status === 429) {
      return new RateLimitError(status, error, resolvedMessage, headers, errorName);
    }

    if (status >= 500) {
      return new InternalServerError(status, error, resolvedMessage, headers, errorName);
    }

    return new APIError(status, error, resolvedMessage, headers, errorName);
  }
}

export class APIUserAbortError extends APIError<undefined, undefined, undefined> {
  constructor({ message }: { message?: string } = {}) {
    super(undefined, undefined, message || 'Request was aborted.', undefined);
  }
}

export class APIConnectionError extends APIError<undefined, undefined, undefined> {
  constructor({ message, cause }: { message?: string | undefined; cause?: Error | undefined }) {
    super(undefined, undefined, message || 'Connection error.', undefined);
    // in some environments the 'cause' property is already declared
    // @ts-ignore
    if (cause) this.cause = cause;
  }
}

export class APIConnectionTimeoutError extends APIConnectionError {
  constructor({ message }: { message?: string } = {}) {
    super({ message: message ?? 'Request timed out.' });
  }
}

export class BadRequestError extends APIError<400, Headers> {}

export class AuthenticationError extends APIError<401, Headers> {}

export class PermissionDeniedError extends APIError<403, Headers> {}

export class NotFoundError extends APIError<404, Headers> {}

export class ConflictError extends APIError<409, Headers> {}

export class UnprocessableEntityError extends APIError<422, Headers> {}

export class RateLimitError extends APIError<429, Headers> {}

export class RateLimitPenaltyError extends APIError<418, Headers> {}

export class InternalServerError extends APIError<number, Headers> {}
