import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import type { LeadSource, LeadStatus } from '@prisma/client';
import { prisma } from '$lib/server/prisma';

const VALID_STATUSES: LeadStatus[] = ['NEW', 'CONTACTED', 'QUALIFIED', 'NEGOTIATION', 'CLOSED'];

// PATCH — drag-drop status change or full lead update
export const PATCH: RequestHandler = async ({ request, locals, url }) => {
  if (!locals.user) return error(401, 'No autenticado');

  const body = await request.json();
  const leadId = url.searchParams.get('id') ?? body.leadId;

  if (!leadId) return error(400, 'ID de lead requerido.');

  const existing = await prisma.lead.findUnique({
    where: { id: leadId },
    select: { userId: true, name: true },
  });

  if (!existing) return error(404, 'Lead no encontrado.');

  // AGENT can only edit their own leads
  if (locals.user.role === 'AGENT' && existing.userId !== locals.user.id) {
    return error(403, 'No tienes permiso para editar este lead.');
  }

  const updateData: any = {};

  if (body.name) updateData.name = body.name.trim();
  if (body.email) updateData.email = body.email.trim();
  if (body.phone) updateData.phone = body.phone.trim();
  if (body.notes) updateData.notes = body.notes.trim();
  if (body.propertyId) updateData.propertyId = body.propertyId;

  if (body.status && VALID_STATUSES.includes(body.status)) {
    updateData.status = body.status;
  }

  if (body.assignedAgentId) updateData.userId = body.assignedAgentId;
  if (body.source && (body.source as LeadSource) in { META: 1, WEB: 1, REFERRAL: 1, WALKIN: 1 }) {
    updateData.source = body.source;
  }

  if (Object.keys(updateData).length === 0) return error(400, 'No hay datos para actualizar.');

  const lead = await prisma.lead.update({
    where: { id: leadId },
    data: updateData,
    select: { id: true, name: true, status: true, phone: true, email: true, source: true, userId: true, propertyId: true },
  });

  await prisma.activityLog.create({
    data: {
      userId: locals.user.id,
      action: `Lead actualizado: "${lead.name}"`,
      entityType: 'LEAD',
      entityId: lead.id,
    },
  });

  return json({ success: true, lead });
};

// POST — create a new lead
export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) return error(401, 'No autenticado');

  const body = await request.json();
  const { name, email, phone, source, status, notes, propertyId, assignedAgentId } = body;

  if (!name || !phone) {
    return error(400, 'Nombre y teléfono son obligatorios.');
  }

  const lead = await prisma.lead.create({
    data: {
      name,
      email: email || null,
      phone,
      source: (source as LeadSource) ?? 'WEB',
      status: (status as LeadStatus) ?? 'NEW',
      notes: notes || null,
      propertyId: propertyId || null,
      userId: assignedAgentId || locals.user.id,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      source: true,
      status: true,
      notes: true,
      propertyId: true,
      userId: true,
      createdAt: true,
    },
  });

  await prisma.activityLog.create({
    data: {
      userId: locals.user.id,
      action: `Lead creado: "${name}"`,
      entityType: 'LEAD',
      entityId: lead.id,
    },
  });

  return json({ success: true, lead });
};

// GET — get all leads (with filters)
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) return error(401, 'No autenticado');

  const { user } = locals;
  let where: any = {};
  if (user.role === 'AGENT') {
    where.userId = user.id;
  }

  const search = url.searchParams.get('search') ?? '';
  const statusFilter = url.searchParams.get('status') ?? '';
  const agentFilter = url.searchParams.get('agentId') ?? '';

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (statusFilter) where.status = statusFilter;
  if (agentFilter) where.userId = agentFilter;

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
      propertyId: true,
      userId: true,
      externalId: true,
      createdAt: true,
      updatedAt: true,
      property: { select: { id: true, title: true, city: true } },
      user: { select: { id: true, name: true } },
    },
  });

  const allAgents = user.role === 'ADMIN'
    ? await prisma.user.findMany({ select: { id: true, name: true } })
    : [];

  const allProperties = await prisma.property.findMany({ select: { id: true, title: true } });

  return json({ leads, agents: allAgents, properties: allProperties });
};

// DELETE — delete a lead
export const DELETE: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) return error(401, 'No autenticado');

  const id = url.searchParams.get('id');
  if (!id) return error(400, 'ID requerido.');

  const existing = await prisma.lead.findUnique({
    where: { id },
    select: { name: true, userId: true },
  });

  if (!existing) return error(404, 'Lead no encontrado.');

  // Only the assignee or ADMIN can delete
  if (locals.user.role === 'AGENT' && existing.userId !== locals.user.id) {
    return error(403, 'No tienes permiso para eliminar este lead.');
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
