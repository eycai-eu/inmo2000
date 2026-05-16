import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { comparePassword, createSession, SESSION_COOKIE } from '$lib/server/auth';
import { prisma } from '$lib/server/prisma';

export const load: PageServerLoad = async (event) => {
  if (event.locals.user) redirect(303, '/');
  return {};
};

export const actions: Actions = {
  default: async (event) => {
    const formData = await event.request.formData();
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    if (!email || !password) {
      return fail(400, { error: 'Email y contraseña son obligatorios.', email });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, role: true, password: true },
    });

    if (!user || !(await comparePassword(password, user.password))) {
      return fail(400, { error: 'Credenciales incorrectas.', email });
    }

    const token = createSession(user.id, user.email);
    event.cookies.set(SESSION_COOKIE.name, token, {
      httpOnly: SESSION_COOKIE.httpOnly,
      sameSite: SESSION_COOKIE.sameSite,
      secure: SESSION_COOKIE.secure,
      maxAge: SESSION_COOKIE.maxAge,
      path: SESSION_COOKIE.path,
    });

    redirect(303, '/');
  },
};
