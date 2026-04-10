import {
  APIError,
  NotFoundError,
  BadRequestError,
  AuthenticationError,
  PermissionDeniedError,
  ConflictError,
  UnprocessableEntityError,
  RateLimitError,
  RateLimitPenaltyError,
  InternalServerError,
} from '@upbit-official/upbit-sdk';

// parseErrorBody is private; access via type cast for testing
const parseErrorBody = (error: any) => (APIError as any).parseErrorBody(error);

const fakeHeaders = new Headers({ 'content-type': 'application/json' });

describe('parseErrorBody', () => {
  describe('Shape B (nested error object)', () => {
    test('extracts name and message from nested error', () => {
      const body = { error: { name: 'not_found', message: 'no Route matched' } };
      expect(parseErrorBody(body)).toEqual({ name: 'not_found', message: 'no Route matched' });
    });

    test('handles nested error with only name', () => {
      const body = { error: { name: 'some_error' } };
      expect(parseErrorBody(body)).toEqual({ name: 'some_error', message: null });
    });

    test('handles nested error with only message', () => {
      const body = { error: { message: 'something went wrong' } };
      expect(parseErrorBody(body)).toEqual({ name: null, message: 'something went wrong' });
    });

    test('handles nested error with empty object', () => {
      const body = { error: {} };
      expect(parseErrorBody(body)).toEqual({ name: null, message: null });
    });
  });

  describe('Shape A (flat error object)', () => {
    test('extracts name and message from flat object', () => {
      const body = { name: 'invalid_query_payload', message: 'bad request' };
      expect(parseErrorBody(body)).toEqual({ name: 'invalid_query_payload', message: 'bad request' });
    });

    test('handles flat object with only name', () => {
      const body = { name: 'some_error' };
      expect(parseErrorBody(body)).toEqual({ name: 'some_error', message: null });
    });

    test('coerces integer name to string', () => {
      const body = { name: 42, message: 'numeric name' };
      expect(parseErrorBody(body)).toEqual({ name: '42', message: 'numeric name' });
    });
  });

  describe('edge cases', () => {
    test('returns nulls for null input', () => {
      expect(parseErrorBody(null)).toEqual({ name: null, message: null });
    });

    test('returns nulls for undefined input', () => {
      expect(parseErrorBody(undefined)).toEqual({ name: null, message: null });
    });

    test('returns nulls for array input', () => {
      expect(parseErrorBody([])).toEqual({ name: null, message: null });
      expect(parseErrorBody([{ name: 'err' }])).toEqual({ name: null, message: null });
    });

    test('returns nulls for non-object primitives', () => {
      expect(parseErrorBody('string')).toEqual({ name: null, message: null });
      expect(parseErrorBody(123)).toEqual({ name: null, message: null });
    });

    test('returns nulls for empty object', () => {
      expect(parseErrorBody({})).toEqual({ name: null, message: null });
    });

    test('returns nulls when no name field', () => {
      const body = { message: 'some message', code: 123 };
      expect(parseErrorBody(body)).toEqual({ name: null, message: null });
    });

    test('Shape B takes priority over Shape A when error key is present', () => {
      const body = { name: 'flat_name', error: { name: 'nested_name', message: 'nested msg' } };
      expect(parseErrorBody(body)).toEqual({ name: 'nested_name', message: 'nested msg' });
    });

    test('ignores nested error if it is an array', () => {
      const body = { error: [{ name: 'err' }] };
      // error is an array, so falls through to Shape A check — no name key at top level
      expect(parseErrorBody(body)).toEqual({ name: null, message: null });
    });
  });
});

describe('APIError.generate integration tests', () => {
  describe('name field is set on generated errors', () => {
    test('Shape B: 404 with nested error sets name and message', () => {
      const body = { error: { name: 'not_found', message: 'no Route matched' } };
      const err = APIError.generate(404, body, undefined, fakeHeaders);
      expect(err).toBeInstanceOf(NotFoundError);
      expect(err.name).toBe('not_found');
      expect(err.message).toBe('404 [not_found] no Route matched');
    });

    test('Shape A: 400 with flat error sets name and message', () => {
      const body = { name: 'invalid_query_payload', message: 'bad params' };
      const err = APIError.generate(400, body, undefined, fakeHeaders);
      expect(err).toBeInstanceOf(BadRequestError);
      expect(err.name).toBe('invalid_query_payload');
      expect(err.message).toBe('400 [invalid_query_payload] bad params');
    });

    test('name is empty string when error body has no name', () => {
      const body = { detail: 'something broke' };
      const err = APIError.generate(500, body, undefined, fakeHeaders);
      expect(err).toBeInstanceOf(InternalServerError);
      expect(err.name).toBe('');
    });
  });

  describe('HTTP 418 maps to RateLimitPenaltyError', () => {
    test('418 generates RateLimitPenaltyError', () => {
      const body = { error: { name: 'too_many_requests', message: 'rate limit penalty' } };
      const err = APIError.generate(418, body, undefined, fakeHeaders);
      expect(err).toBeInstanceOf(RateLimitPenaltyError);
      expect(err.status).toBe(418);
      expect(err.name).toBe('too_many_requests');
      expect(err.message).toBe('418 [too_many_requests] rate limit penalty');
    });

    test('418 without error body', () => {
      const err = APIError.generate(418, {}, undefined, fakeHeaders);
      expect(err).toBeInstanceOf(RateLimitPenaltyError);
      expect(err.status).toBe(418);
      expect(err.name).toBe('');
    });
  });

  describe('message format', () => {
    test('format with name: "<status> [<name>] <message>"', () => {
      const body = { error: { name: 'not_found', message: 'no Route matched' } };
      const err = APIError.generate(404, body, undefined, fakeHeaders);
      expect(err.message).toBe('404 [not_found] no Route matched');
    });

    test('format without name: "<status> <message>"', () => {
      const body = { message: 'something went wrong' };
      const err = APIError.generate(500, body, undefined, fakeHeaders);
      expect(err.message).toBe('500 something went wrong');
    });

    test('fallback message when no body: "<status> status code (no body)"', () => {
      const err = APIError.generate(404, {}, undefined, fakeHeaders);
      expect(err.message).toBe('404 status code (no body)');
    });
  });

  describe('status code to class mapping', () => {
    test('401 -> AuthenticationError', () => {
      const err = APIError.generate(
        401,
        { error: { name: 'unauthorized', message: 'no auth' } },
        undefined,
        fakeHeaders,
      );
      expect(err).toBeInstanceOf(AuthenticationError);
    });

    test('403 -> PermissionDeniedError', () => {
      const err = APIError.generate(
        403,
        { error: { name: 'forbidden', message: 'no perm' } },
        undefined,
        fakeHeaders,
      );
      expect(err).toBeInstanceOf(PermissionDeniedError);
    });

    test('409 -> ConflictError', () => {
      const err = APIError.generate(
        409,
        { error: { name: 'conflict', message: 'conflict' } },
        undefined,
        fakeHeaders,
      );
      expect(err).toBeInstanceOf(ConflictError);
    });

    test('422 -> UnprocessableEntityError', () => {
      const err = APIError.generate(
        422,
        { error: { name: 'unprocessable', message: 'invalid' } },
        undefined,
        fakeHeaders,
      );
      expect(err).toBeInstanceOf(UnprocessableEntityError);
    });

    test('429 -> RateLimitError', () => {
      const err = APIError.generate(
        429,
        { error: { name: 'too_many_requests', message: 'slow down' } },
        undefined,
        fakeHeaders,
      );
      expect(err).toBeInstanceOf(RateLimitError);
    });

    test('500 -> InternalServerError', () => {
      const err = APIError.generate(
        500,
        { error: { name: 'server_error', message: 'oops' } },
        undefined,
        fakeHeaders,
      );
      expect(err).toBeInstanceOf(InternalServerError);
    });
  });
});
