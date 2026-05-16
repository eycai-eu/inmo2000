import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { hashPassword } from '$lib/server/auth';
import { prisma } from '$lib/server/prisma';

export const load: PageServerLoad = async (event) => {
  if (event.locals.user) redirect(303, '/');
  return {};
};

export const actions: Actions = {
  default: async (event) => {
    const formData = await event.request.formData();
    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const confirm = formData.get('confirm') as string;

    if (!name || !email || !password) {
      return fail(400, { error: 'Todos los campos son obligatorios.', name, email });
    }

    if (password !== confirm) {
      return fail(400, { error: 'Las contraseñas no coinciden.', name, email });
    }

    if (password.length < 6) {
      return fail(400, { error: 'La contraseña debe tener al menos 6 caracteres.', name, email });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return fail(400, { error: 'Ya existe una cuenta con ese email.', name, email });
    }

    const hashed = await hashPassword(password);
    await prisma.user.create({
      data: { name, email, password: hashed, role: 'AGENT' },
    });

    redirect(303, '/auth/login');
  },
};
