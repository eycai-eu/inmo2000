import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '$lib/server/prisma';

export const load: PageServerLoad = async (event) => {
  if (!event.locals.user) redirect(303, '/auth/login');

  const id = event.params.id;
  const lead = await prisma.lead.findUnique({
    where: { id },
    select: {
      id: true, name: true, email: true, phone: true,
      source: true, status: true, notes: true,
      propertyId: true, userId: true,
    },
  });

  if (!lead) return { notFound: true };

  if (event.locals.user.role === 'AGENT' && lead.userId !== event.locals.user.id) {
    return { forbidden: true };
  }

  const agents = event.locals.user.role === 'ADMIN'
    ? await prisma.user.findMany({ select: { id: true, name: true } })
    : [];

  const properties = await prisma.property.findMany({ select: { id: true, title: true } });

  return { lead, user: event.locals.user, agents, properties };
};
