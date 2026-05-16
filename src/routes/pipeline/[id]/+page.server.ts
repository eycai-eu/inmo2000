import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '$lib/server/prisma';

export const load: PageServerLoad = async (event) => {
  if (!event.locals.user) redirect(303, '/auth/login');

  const id = event.params.id;
  const lead = await prisma.lead.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      source: true,
      status: true,
      notes: true,
      externalId: true,
      propertyId: true,
      userId: true,
      createdAt: true,
      updatedAt: true,
      property: { select: { id: true, title: true, city: true } },
      user: { select: { id: true, name: true } },
    },
  });

  if (!lead) return { notFound: true };

  if (event.locals.user.role === 'AGENT' && lead.userId !== event.locals.user.id) {
    return { forbidden: true };
  }

  return { lead, user: event.locals.user };
};
