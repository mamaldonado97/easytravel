import type { z } from 'zod';
import { fail, succeed, type Result } from '../../shared/lib';

/** Why a call to Google did not give a usable answer. */
export type GoogleApiFailure =
  | 'notConnected'
  | 'offline'
  | 'badRequest'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'serverError'
  | 'invalidResponse';

export type AccessTokenSource = () => Promise<string | undefined>;

export interface GoogleRequest<Response> {
  readonly method: 'GET' | 'POST' | 'PATCH' | 'PUT';
  readonly url: string;
  readonly body?: unknown;
  readonly responseSchema: z.ZodType<Response>;
}

export interface GoogleApiClient {
  send<Response>(request: GoogleRequest<Response>): Promise<Result<Response, GoogleApiFailure>>;
}

const HTTP_BAD_REQUEST = 400;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;

function toFailure(status: number): GoogleApiFailure {
  if (status === HTTP_BAD_REQUEST) {
    return 'badRequest';
  }
  if (status === HTTP_UNAUTHORIZED) {
    return 'unauthorized';
  }
  if (status === HTTP_FORBIDDEN) {
    return 'forbidden';
  }
  return status === HTTP_NOT_FOUND ? 'notFound' : 'serverError';
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  return text === '' ? {} : (JSON.parse(text) as unknown);
}

/**
 * Authenticated JSON calls to Google's REST APIs. Every answer is checked
 * with a Zod schema before anyone uses it; failures come back as values.
 */
export function createGoogleApiClient(getAccessToken: AccessTokenSource): GoogleApiClient {
  return {
    send: async (request) => {
      const accessToken = await getAccessToken();
      if (accessToken === undefined) {
        return fail('notConnected');
      }
      let response: Response;
      try {
        response = await fetch(request.url, {
          method: request.method,
          headers: {
            Authorization: `Bearer ${accessToken}`,
            ...(request.body === undefined ? {} : { 'Content-Type': 'application/json' }),
          },
          ...(request.body === undefined ? {} : { body: JSON.stringify(request.body) }),
        });
      } catch {
        return fail('offline');
      }
      if (!response.ok) {
        return fail(toFailure(response.status));
      }
      try {
        const parsed = request.responseSchema.safeParse(await readJson(response));
        return parsed.success ? succeed(parsed.data) : fail('invalidResponse');
      } catch {
        return fail('invalidResponse');
      }
    },
  };
}
