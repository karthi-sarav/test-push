/**
 * Platform-managed session helper for Pages Router API handlers.
 *
 * NextAuth v5 (Auth.js) — `getToken({ req, secret, salt })` reads
 * the JWT-encoded session cookie. v5 beta requires the `salt`
 * parameter to equal the cookie name; HTTPS uses the
 * `__Secure-authjs.session-token` cookie, HTTP the bare
 * `authjs.session-token`.
 *
 * This file is a LOCKED PATH (see
 * `apps/backend/src/services/implementationAgent/safety.ts`).
 * Tasks must NOT modify or extend it. If you need session info,
 * import `requireUser` / `getSessionUser` from here.
 */
import type { NextApiRequest } from 'next';
import { decode, getToken } from 'next-auth/jwt';
import {
  AUTHJS_SESSION_COOKIE,
  AUTHJS_SESSION_COOKIE_SECURE,
  resolveAuthJsSessionCookieMode,
} from '@/lib/auth-session-cookie';

const SECRET = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? '';

export interface SessionUser {
  id: string;
  email: string | null;
  name: string | null;
  /** From JWT `role` claim — set by auth-config jwt callback on sign-in. */
  role?: string | null;
}

function roleFromToken(token: Record<string, unknown>): string | null {
  return typeof token.role === 'string' && token.role.trim() ? token.role : null;
}

/**
 * Detect whether the request is HTTPS so we can pick the right
 * `__Secure-` cookie prefix at sign-in time. Pages Router
 * `req.url` is the path (`/api/auth/session`), not the full URL,
 * so we can't ask `getToken` to auto-detect — read the proxy
 * headers directly. e2b / Cloudflare / Next.js proxies set
 * `x-forwarded-proto: https` on the live preview origin.
 */
function isSecureRequest(req: NextApiRequest): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (proto === 'https' || proto === 'wss') return true;
  if (Array.isArray(proto) && proto.some((p) => p === 'https' || p === 'wss')) {
    return true;
  }
  // Fallback: NEXTAUTH_URL / AUTH_URL is set by the platform's env
  // rewriter to the real origin. If it starts with `https://`, the
  // sign-in side issued `__Secure-` cookies and we must match.
  const url = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL ?? '';
  return url.startsWith('https://');
}

/**
 * Resolve the current session's user from the request cookies.
 * Returns `null` when:
 *  - `AUTH_SECRET` / `NEXTAUTH_SECRET` is not configured
 *  - no session cookie is present
 *  - the cookie's signature doesn't verify
 *
 * Also accepts `Authorization: Bearer <sessionToken>` for mobile
 * react-native-web preview — browsers block programmatic `Cookie`
 * headers on cross-origin XHR; Expo Go (native) still uses Cookie.
 */
async function getSessionUserFromCookies(
  req: NextApiRequest,
): Promise<SessionUser | null> {
  if (!SECRET) return null;
  try {
    const fallbackSecure = isSecureRequest(req);
    const { secureCookie, salt } = resolveAuthJsSessionCookieMode({
      getCookie: (name) => req.cookies?.[name],
      fallbackSecure,
    });
    const token = await getToken({
      req: { headers: req.headers as Record<string, string> },
      secret: SECRET,
      secureCookie,
      salt,
    });
    if (!token?.sub) return null;
    const email = typeof token.email === 'string' ? token.email : null;
    const name = typeof token.name === 'string' ? token.name : null;
    const role = roleFromToken(token as Record<string, unknown>);
    return { id: token.sub, email, name, role };
  } catch {
    return null;
  }
}

async function getSessionUserFromBearer(
  req: NextApiRequest,
): Promise<SessionUser | null> {
  if (!SECRET) return null;
  const raw = req.headers.authorization;
  if (typeof raw !== 'string') return null;
  const match = raw.match(/^Bearer\s+(\S+)/i);
  if (!match) return null;
  const jwt = match[1];
  for (const salt of [AUTHJS_SESSION_COOKIE, AUTHJS_SESSION_COOKIE_SECURE]) {
    try {
      const token = await decode({ token: jwt, secret: SECRET, salt });
      if (!token?.sub) continue;
      const email = typeof token.email === 'string' ? token.email : null;
      const name = typeof token.name === 'string' ? token.name : null;
      const role = roleFromToken(token as Record<string, unknown>);
      return { id: token.sub, email, name, role };
    } catch {
      /* try next salt */
    }
  }
  return null;
}

export async function getSessionUser(
  req: NextApiRequest,
): Promise<SessionUser | null> {
  const fromCookie = await getSessionUserFromCookies(req);
  if (fromCookie) return fromCookie;
  return getSessionUserFromBearer(req);
}

/** Wrap a handler that requires auth. Throws an error with
 *  `status: 401` when no valid session is present. Catch in your
 *  handler and respond `res.status(err.status).json({...})`. */
export class UnauthenticatedError extends Error {
  status = 401;
  constructor(message = 'Unauthenticated') {
    super(message);
    this.name = 'UnauthenticatedError';
  }
}

export async function requireUser(req: NextApiRequest): Promise<SessionUser> {
  const user = await getSessionUser(req);
  if (!user) throw new UnauthenticatedError();
  return user;
}
