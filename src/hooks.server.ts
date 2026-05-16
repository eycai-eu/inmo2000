import type { Handle } from '@sveltejs/kit';
import { parseSession } from '$lib/server/auth';
import { prisma } from '$lib/server/prisma';

function getCookie(name: string, cookieHeader: string | null | undefined): string | undefined {
  if (!cookieHeader) return undefined;
  const match = cookieHeader.match(new RegExp(`(?:^|; )${name.trim()}=([^;]*)`));
  return match ? decodeURIComponent(match[1]!) : undefined;
}

export const handle: Handle = async ({ event, resolve }) => {
  const token = getCookie('session', event.request.headers.get('cookie'));

  if (token) {
    try {
      const session = parseSession(token);
      if (session) {
        const user = await prisma.user.findUnique({
          where: { id: session.userId },
          select: { id: true, name: true, email: true, role: true },
        });
        if (user) {
          event.locals.user = user;
        } else {
          console.error('[auth] User not found for session, id:', session.userId);
        }
      } else {
        console.warn('[auth] Session token is invalid or expired');
      }
    } catch (err) {
      console.error('[auth] Error validating session:', err);
      event.locals.user = null;
    }
  } else {
    event.locals.user = null;
  }

  return resolve(event);
};
