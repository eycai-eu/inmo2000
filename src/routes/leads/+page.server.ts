import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '$lib/server/prisma';

export const load: PageServerLoad = async (event) => {
  if (!event.locals.user) redirect(303, '/auth/login');

  const { user } = event.locals;

  // Get all agents for filter dropdown
  const agents = await prisma.user.findMany({
    where: { role: 'AGENT' },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });

  const STATUS_OPTIONS = [
    { value: '', label: 'Todos' },
    { value: 'NEW', label: 'Nuevo' },
    { value: 'CONTACTED', label: 'Contactado' },
    { value: 'QUALIFIED', label: 'Calificado' },
    { value: 'NEGOTIATION', label: 'Negociacion' },
    { value: 'CLOSED', label: 'Cerrado' },
  ];

  return {
    STATUS_OPTIONS,
    agents,
    user,
  };
};
