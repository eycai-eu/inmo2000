import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '$lib/server/prisma';

export const load: PageServerLoad = async (event) => {
  if (!event.locals.user) {
    redirect(303, '/auth/login');
  }

  const id = event.params.id;
  const property = await prisma.property.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      price: true,
      address: true,
      city: true,
      bedrooms: true,
      bathrooms: true,
      area: true,
      status: true,
      photos: true,
      userId: true,
      user: { select: { id: true, name: true } },
      leads: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          status: true,
          notes: true,
          createdAt: true,
        },
      },
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!property) {
    return { notFound: true };
  }

  // AGENT can only view their own properties
  if (event.locals.user.role === 'AGENT' && property.userId !== event.locals.user.id) {
    return { forbidden: true };
  }

  return {
    property,
    user: event.locals.user,
  };
};
