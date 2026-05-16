import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import type { Prisma } from '@prisma/client';
import { prisma } from '$lib/server/prisma';

export const load: PageServerLoad = async (event) => {
  if (!event.locals.user) {
    redirect(303, '/auth/login');
  }

  const { user } = event.locals;
  const search = event.url.searchParams.get('search') ?? '';
  const statusFilter = event.url.searchParams.get('status') ?? '';
  const cityFilter = event.url.searchParams.get('city') ?? '';

  let where: Prisma.PropertyWhereInput = {};
  if (user.role === 'AGENT') {
    where.userId = user.id;
  }

  if (search) {
    (where as any).OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { address: { contains: search, mode: 'insensitive' } },
      { city: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (statusFilter) (where as any).status = statusFilter;
  if (cityFilter) (where as any).city = cityFilter;

  const properties = await prisma.property.findMany({
    where,
    orderBy: { createdAt: 'desc' },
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
      createdAt: true,
      updatedAt: true,
    },
  });

  // Collect unique cities for filter
  const allProperties = await prisma.property.findMany({
    where: user.role === 'AGENT' ? { userId: user.id } : {},
    select: { city: true },
  });
  const cities = [...new Set(allProperties.map((p) => p.city).filter(Boolean))] as string[];

  const STATUS_OPTIONS = [
    { value: '', label: 'Todos' },
    { value: 'AVAILABLE', label: 'Disponible' },
    { value: 'SOLD', label: 'Vendido' },
    { value: 'RESERVED', label: 'Reservado' },
  ];

  return {
    properties,
    cities,
    STATUS_OPTIONS,
    search,
    statusFilter,
    cityFilter,
    user,
  };
};
