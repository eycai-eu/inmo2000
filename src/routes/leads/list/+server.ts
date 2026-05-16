import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import type { Prisma } from '@prisma/client';
import { prisma } from '$lib/server/prisma';

// GET list of leads
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) return error(401, 'No autenticado');

  const { user } = locals;
  let where: Prisma.LeadWhereInput = {};
  if (user.role === 'AGENT') {
    where.userId = user.id;
  }

  const search = url?.searchParams?.get('search') ?? '';
  const statusFilter = url?.searchParams?.get('status') ?? '';
  const agentFilter = url?.searchParams?.get('agent') ?? '';

  if (search) {
    (where as any).OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (statusFilter) (where as any).status = statusFilter;
  if (agentFilter) (where as any).userId = agentFilter;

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
      propertyId: true,
      userId: true,
      user: { select: { id: true, name: true } },
      property: { select: { id: true, title: true, city: true } },
      createdAt: true,
      updatedAt: true,
    },
  });

  return json({ leads });
};

// PATCH update lead
export const PATCH: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) return error(401, 'No autenticado');

  const searchParams = new URL(request.url).searchParams;
  const id = searchParams.get('id');

  if (!id) return error(400, 'ID de lead requerido');

  const existing = await prisma.lead.findUnique({
    where: { id },
    select: { userId: true },
  });

  if (!existing) return error(404, 'Lead no encontrado');

  if (locals.user.role === 'AGENT' && existing.userId !== locals.user.id) {
    return error(403, 'No tienes permiso para editar este lead');
  }

  const body = await request.json();
  const { name, email, phone, status, notes, propertyId } = body;

  if (!name || !phone) return error(400, 'Nombre y teléfono son requeridos');

  const lead = await prisma.lead.update({
    where: { id },
    data: {
      name: name.trim(),
      email: email?.trim() ?? null,
      phone: phone.trim(),
      status: (status as Prisma.leadStatusFieldUpdateOperationsInput) ?? 'NEW',
      notes: notes?.trim() ?? null,
      propertyId: propertyId ?? null,
    },
    select: {
      id: true,
      name: true,
      phone: true,
      status: true,
      userId: true,
      createdAt: true,
    },
  });

  await prisma.activityLog.create({
    data: {
      userId: locals.user.id,
      action: `Lead actualizado: "${name}"`,
      entityType: 'LEAD',
      entityId: lead.id,
    },
  });

  return json({ success: true, lead });
};

// DELETE lead
export const DELETE: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) return error(401, 'No autenticado');

  const id = url?.searchParams?.get('id');

  if (!id) return error(400, 'ID de lead requerido');

  const existing = await prisma.lead.findUnique({
    where: { id },
    select: { userId: true, name: true },
  });

  if (!existing) return error(404, 'Lead no encontrado');

  if (locals.user.role === 'AGENT' && existing.userId !== locals.user.id) {
    return error(403, 'No tienes permiso para eliminar este lead');
  }

  await prisma.lead.delete({ where: { id } });

  await prisma.activityLog.create({
    data: {
      userId: locals.user.id,
      action: `Lead eliminado: "${existing.name}"`,
      entityType: 'LEAD',
      entityId: id,
    },
  });

  return json({ success: true });
};
