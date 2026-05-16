import type { PageServerLoad } from './$types';
import type { LeadStatus } from '@prisma/client';
import { prisma } from '$lib/server/prisma';

const COLUMNS: { value: LeadStatus; label: string }[] = [
  { value: 'NEW', label: 'Nuevo' },
  { value: 'CONTACTED', label: 'Contactado' },
  { value: 'QUALIFIED', label: 'Calificado' },
  { value: 'NEGOTIATION', label: 'Negociación' },
  { value: 'CLOSED', label: 'Cerrado' },
];

export const load: PageServerLoad = async (event) => {
  if (!event.locals.user) {
    event.cookies.delete('session', { path: '/' });
    return { redirect: '/auth/login' };
  }

  const { user } = event.locals;
  const agentParam = event.url.searchParams.get('agentId');

  let where: { userId?: string } = {};
  if (user.role === 'AGENT') {
    where.userId = user.id;
  } else {
    if (agentParam) where.userId = agentParam;
  }

  const leads = await prisma.lead.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      source: true,
      status: true,
      notes: true,
      externalId: true,
      createdAt: true,
      updatedAt: true,
      user: { select: { id: true, name: true } },
      property: { select: { id: true, title: true, city: true } },
    },
  });

  const allAgents = user.role === 'ADMIN'
    ? await prisma.user.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    })
    : [];

  const allProperties = await prisma.property.findMany({
    select: { id: true, title: true },
  });

  return {
    leads,
    columns: COLUMNS,
    agents: allAgents,
    currentAgent: agentParam ?? null,
    user,
    properties: allProperties,
  };
};
