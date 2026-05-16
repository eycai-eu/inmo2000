import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '$lib/server/prisma';

export const load: PageServerLoad = async (event) => {
  if (!event.locals.user) redirect(303, '/auth/login');

  const id = String((event.params as Record<string, string>)['id']);

  const lead = await prisma.lead.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      notes: true,
      propertyId: true,
      userId: true,
      createdAt: true,
    },
  });

  if (!lead) return { notFound: true };
  if (event.locals.user.role === 'AGENT' && lead.userId !== event.locals.user.id) return { forbidden: true };

  // Get properties for dropdown (agents see own, admins see all)
  const properties = await prisma.property.findMany({
    where: event.locals.user.role === 'AGENT' ? { userId: event.locals.user.id } : {},
    select: { id: true, title: true },
    orderBy: { title: 'asc' },
  });

  const STATUS_OPTIONS = [
    { value: '', label: 'Seleccionar...' },
    { value: 'NEW', label: 'Nuevo' },
    { value: 'CONTACTED', label: 'Contactado' },
    { value: 'QUALIFIED', label: 'Calificado' },
    { value: 'NEGOTIATION', label: 'Negociacion' },
    { value: 'CLOSED', label: 'Cerrado' },
  ];

  return { lead, properties, STATUS_OPTIONS, user: event.locals.user };
};
