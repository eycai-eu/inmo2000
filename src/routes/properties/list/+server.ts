import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import type { Prisma } from '@prisma/client';
import { prisma } from '$lib/server/prisma';

// GET list of properties
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) return error(401, 'No autenticado');

  const { user } = locals;
  let where: Prisma.PropertyWhereInput = {};
  if (user.role === 'AGENT') {
    where.userId = user.id;
  }

  const search = url?.searchParams?.get('search') ?? '';
  const statusFilter = url?.searchParams?.get('status') ?? '';
  const cityFilter = url?.searchParams?.get('city') ?? '';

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

  return json({ properties });
};

// POST create new property
export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) return error(401, 'No autenticado');

  const body = await request.json();
  const { title, description, price, address, city, bedrooms, bathrooms, area, status, photos } = body;

  if (!title || !price || !address || !city || !bedrooms || !bathrooms || !area) {
    return error(400, 'Faltan campos requeridos');
  }

  const property = await prisma.property.create({
    data: {
      title,
      description: description ?? '',
      price: parseFloat(price),
      address,
      city,
      bedrooms: parseInt(bedrooms),
      bathrooms: parseInt(bathrooms),
      area: parseFloat(area),
      status: (status as 'AVAILABLE' | 'SOLD' | 'RESERVED') ?? 'AVAILABLE',
      photos: photos ?? [],
      userId: locals.user.id,
    },
    select: {
      id: true,
      title: true,
      price: true,
      status: true,
      userId: true,
      createdAt: true,
    },
  });

  await prisma.activityLog.create({
    data: {
      userId: locals.user.id,
      action: `Propiedad creada: "${title}"`,
      entityType: 'PROPERTY',
      entityId: property.id,
    },
  });

  return json({ success: true, property });
};

// PATCH update property
export const PATCH: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) return error(401, 'No autenticado');

  const searchParams = new URL(request.url).searchParams;
  const id = searchParams.get('id');

  if (!id) {
    return error(400, 'ID de propiedad requerido');
  }

  const existing = await prisma.property.findUnique({
    where: { id },
    select: { userId: true },
  });

  if (!existing) {
    return error(404, 'Propiedad no encontrada');
  }

  // AGENT can only edit their own properties
  if (locals.user.role === 'AGENT' && existing.userId !== locals.user.id) {
    return error(403, 'No tienes permiso para editar esta propiedad');
  }

  const body = await request.json();
  const { title, description, price, address, city, bedrooms, bathrooms, area, status, photos } = body;

  if (!title || !price || !address || !city) {
    return error(400, 'Faltan campos requeridos');
  }

  const property = await prisma.property.update({
    where: { id },
    data: {
      title: title.trim(),
      description: description?.trim() ?? '',
      price: parseFloat(price),
      address: address.trim(),
      city: city.trim(),
      bedrooms: parseInt(bedrooms),
      bathrooms: parseInt(bathrooms),
      area: parseFloat(area),
      status: (status as 'AVAILABLE' | 'SOLD' | 'RESERVED') ?? 'AVAILABLE',
      photos: photos ?? [],
    },
    select: {
      id: true,
      title: true,
      price: true,
      status: true,
      userId: true,
      createdAt: true,
    },
  });

  await prisma.activityLog.create({
    data: {
      userId: locals.user.id,
      action: `Propiedad actualizada: "${title}"`,
      entityType: 'PROPERTY',
      entityId: property.id,
    },
  });

  return json({ success: true, property });
};

// DELETE property
export const DELETE: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) return error(401, 'No autenticado');

  const id = url?.searchParams?.get('id');

  if (!id) {
    return error(400, 'ID de propiedad requerido');
  }

  const existing = await prisma.property.findUnique({
    where: { id },
    select: { userId: true, title: true },
  });

  if (!existing) {
    return error(404, 'Propiedad no encontrada');
  }

  // AGENT can only delete their own properties
  if (locals.user.role === 'AGENT' && existing.userId !== locals.user.id) {
    return error(403, 'No tienes permiso para eliminar esta propiedad');
  }

  await prisma.property.delete({
    where: { id },
  });

  await prisma.activityLog.create({
    data: {
      userId: locals.user.id,
      action: `Propiedad eliminada: "${existing.title}"`,
      entityType: 'PROPERTY',
      entityId: id,
    },
  });

  return json({ success: true });
};
