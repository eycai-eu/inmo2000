import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '$lib/server/prisma';
// @ts-expect-error virtual $env module not visible to svelte-check
import { META_WEBHOOK_VERIFY_TOKEN } from '$env/static/private';

const LOG_PREFIX = '[Meta Webhook]';

// ------------------------------------------
// GET — Verification challenge from Meta
// ------------------------------------------
export const GET: RequestHandler = async ({ url }) => {
  const mode = url.searchParams.get('hub.mode');
  const challenge = url.searchParams.get('hub.challenge');
  const verifyToken = url.searchParams.get('hub.verify_token');

  try {
    if (!mode || !challenge || !verifyToken) {
      console.warn(`${LOG_PREFIX} Missing required params (mode, challenge, verify_token)`);
      return new Response('Bad request: missing parameters', { status: 400 });
    }

    if (mode !== 'subscribe') {
      console.warn(`${LOG_PREFIX} Unexpected mode: ${mode}`);
      return new Response('Bad request: invalid mode', { status: 400 });
    }

    if (verifyToken !== META_WEBHOOK_VERIFY_TOKEN) {
      console.warn(`${LOG_PREFIX} Verify token mismatch: ${verifyToken}`);
      return new Response('Unauthorized: invalid verify token', { status: 401 });
    }

    console.log(`${LOG_PREFIX} Webhook verified successfully`);
    return json({ 'hub.challenge': challenge }, { status: 200 });
  } catch (error) {
    console.error(`${LOG_PREFIX} Verification error:`, error instanceof Error ? error.message : error);
    return new Response('Internal server error', { status: 500 });
  }
};

// ------------------------------------------
// POST — Receive lead data from Meta
// ------------------------------------------
export const POST: RequestHandler = async ({ request }) => {
  try {
    const rawBody = await request.text();

    if (!rawBody) {
      console.warn(`${LOG_PREFIX} Empty request body`);
      return json({ status: 'ok' }, { status: 200 });
    }

    let body: Record<string, unknown>;
    try {
      body = JSON.parse(rawBody) as Record<string, unknown>;
    } catch (parseErr) {
      console.error(`${LOG_PREFIX} JSON parse error:`, parseErr instanceof Error ? parseErr.message : parseErr);
      return new Response('Bad request: invalid JSON', { status: 400 });
    }

    const entries = (body.entry || []) as Array<{
      id?: string;
      time?: number;
      messaging?: Array<Record<string, unknown>>;
    }>;

    if (!Array.isArray(entries) || entries.length === 0) {
      console.debug(`${LOG_PREFIX} Empty payload — ignoring`);
      return json({ status: 'ok' }, { status: 200 });
    }

    let createdCount = 0;

    for (const pageEntry of entries) {
      const pageMessaging = pageEntry.messaging || [];

      for (const event of pageMessaging as Array<Record<string, unknown>>) {
        const leadForm = event.leads_form as Record<string, unknown> | undefined;

        if (!leadForm || !Array.isArray(leadForm.lead_data)) continue;

        const leadData = leadForm.lead_data[0] as Record<string, unknown>;
        const leadId = (leadData.lead_id as string) || `unknown-${Date.now()}`;

        // Skip if we already processed this lead_id
        const existing = await prisma.lead.findFirst({
          where: { externalId: leadId }
        });

        if (existing) {
          console.debug(`${LOG_PREFIX} Duplicate lead_id=${leadId} — skipping`);
          continue;
        }

        // Extract form fields
        const fieldData = (leadData.field_data || []) as Array<{
          field_id: string;
          value: unknown;
        }>;
        const fields: Record<string, string> = {};

        for (const f of fieldData) {
          fields[f.field_id] = String(f.value);
        }

        const name = fields.name || fields.full_name || fields.first_name || 'Desconocido';
        const email = fields.email || fields.email_address || null;
        const phone = fields.phone_number || fields.phone || `meta-${leadId}`;

        console.log(`${LOG_PREFIX} New lead: ${name}, email=${email || '(none)'}, phone=${phone}, lead_id=${leadId}`);

        await prisma.lead.create({
          data: {
            name,
            email: email || undefined,
            phone,
            source: 'META',
            status: 'NEW',
            notes: Object.keys(fields).length ? JSON.stringify(fields) : null,
            externalId: leadId
          }
        });

        createdCount++;
      }
    }

    console.log(`${LOG_PREFIX} Processed ${createdCount} new lead(s)`);
    return json({ status: 'ok' }, { status: 200 });
  } catch (error) {
    console.error(`${LOG_PREFIX} Error processing webhook:`, error instanceof Error ? error.message : error);
    return new Response('Internal server error', { status: 500 });
  }
};
