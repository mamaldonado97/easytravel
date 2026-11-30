import { routes } from '../../../shared/lib';

/**
 * The full address of a share link, under the path the app is served from
 * (`import.meta.env.BASE_URL`, which ends with a slash).
 */
export function buildShareLinkUrl(params: {
  readonly code: string;
  readonly origin: string;
  readonly basePath: string;
}): string {
  const base = params.basePath.replace(/\/$/, '');
  return `${params.origin}${base}${routes.joinTrip(params.code)}`;
}
