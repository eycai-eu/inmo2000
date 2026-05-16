<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  type Lead = {
    id: string;
    name: string;
    email?: string | null;
    phone: string;
    source: string;
    status: string;
    notes?: string | null;
    externalId?: string | null;
    propertyId: string | null;
    userId: string | null;
    user: { id: string; name: string } | null;
    property: { id: string; title: string; city: string } | null;
    createdAt: Date;
    updatedAt: Date;
  };

  let lead = $state<Lead | null>(null);
  let toast = $state<{ msg: string; type: 'success' | 'error' } | null>(null);

  $effect(() => {
    lead = $page.data.lead;
  });

  function showToast(msg: string, type: 'success' | 'error' = 'success') {
    toast = { msg, type };
    setTimeout(() => { toast = null; }, 3000);
  }

  function sourceLabel(source: string) {
    return { META: 'Meta Ads', WEB: 'Web', REFERRAL: 'Referido', WALKIN: 'Presencial' }[source] || source;
  }

  function statusLabel(status: string) {
    return { NEW: 'Nuevo', CONTACTED: 'Contactado', QUALIFIED: 'Calificado', NEGOTIATION: 'Negociacion', CLOSED: 'Cerrado' }[status] || status;
  }

  function statusBg(status: string) {
    const colors: Record<string, string> = { NEW: 'bg-blue-500/15 border-blue-500/40', CONTACTED: 'bg-yellow-500/15 border-yellow-500/40', QUALIFIED: 'bg-cyan-500/15 border-cyan-500/40', NEGOTIATION: 'bg-orange-500/15 border-orange-500/40', CLOSED: 'bg-green-500/15 border-green-500/40' };
    return colors[status] || 'bg-slate-500/15 border-slate-500/40';
  }

  function statusColor(status: string) {
    const colors: Record<string, string> = { NEW: 'text-blue-400', CONTACTED: 'text-yellow-400', QUALIFIED: 'text-cyan-400', NEGOTIATION: 'text-orange-400', CLOSED: 'text-green-400' };
    return colors[status] || 'text-slate-400';
  }

  function formatDate(d: Date) {
    return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function formatDateTime(d: Date) {
    return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  async function handleDelete() {
    if (!lead || !confirm(`Eliminar "${lead.name}"?`)) return;
    const res = await fetch(`/leads/list?id=${lead.id}`, { method: 'DELETE' });
    if (res.ok) { showToast('Lead eliminado'); await goto('/leads'); }
    else { showToast('Error al eliminar el lead', 'error'); }
  }
</script>

<svelte:head>
  <title>{lead?.name ?? 'Lead'} — Inmo2000 CRM</title>
</svelte:head>

{#if $page.data.notFound}
  <div class="flex min-h-screen items-center justify-center bg-slate-950 text-white">
    <div class="text-center"><p class="text-6xl">&times;</p><h1 class="mt-4 text-xl font-bold">Lead no encontrado</h1><a href="/leads" class="mt-4 block text-sm text-blue-400 hover:text-blue-300">Volver a leads</a></div>
  </div>
{:else if $page.data.forbidden}
  <div class="flex min-h-screen items-center justify-center bg-slate-950 text-white">
    <div class="text-center"><p class="text-6xl">&#x1F512;</p><h1 class="mt-4 text-xl font-bold">Acceso denegado</h1><a href="/leads" class="mt-4 block text-sm text-blue-400 hover:text-blue-300">Volver a leads</a></div>
  </div>
{:else}

<div class="flex min-h-screen flex-col bg-slate-950 text-white">
  {#if toast}
    <div class="fixed right-4 top-4 z-50 rounded-lg border border-slate-700 px-5 py-3 shadow-2xl bg-slate-900 {toast.type === 'success' ? 'text-green-400' : 'text-red-400'} animate-in fade-in slide-in-from-top-4 duration-300">
      {toast.msg}
    </div>
  {/if}

  <header class="border-b border-slate-800 bg-slate-900 px-6 py-3">
    <nav class="flex items-center justify-between">
      <div class="flex items-center gap-6">
        <a href="/" class="text-lg font-bold text-white">Inmo2000</a>
        <div class="flex gap-4 text-sm">
          <a href="/pipeline" class="text-slate-400 hover:text-white">Pipeline</a>
          <a href="/properties" class="text-slate-400 hover:text-white">Propiedades</a>
          <a href="/leads" class="text-white font-semibold">Leads</a>
        </div>
      </div>
      <div class="flex items-center gap-4"><span class="text-sm text-slate-400">{$page.data.user.name}</span></div>
    </nav>
  </header>

  <main class="flex-1 p-6">
    <div class="mx-auto max-w-4xl">
      <div class="mb-6 flex items-center gap-4">
        <a href="/leads" class="text-sm text-slate-400 hover:text-white">&larr; Volver a leads</a>
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div class="space-y-6 lg:col-span-2">
          <div class="flex items-start justify-between">
            <div>
              <h1 class="text-2xl font-bold">{lead.name}</h1>
              <p class="mt-1 text-slate-400">{sourceLabel(lead.source)}</p>
            </div>
            <span class="shrink-0 border px-3 py-1 text-sm font-medium {statusBg(lead.status)} {statusColor(lead.status)} rounded-md">{statusLabel(lead.status)}</span>
          </div>

          <!-- Contacto -->
          <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
            <h2 class="mb-4 text-sm font-semibold text-slate-300">Información de contacto</h2>
            <div class="space-y-3 text-sm">
              <div class="flex justify-between"><span class="text-slate-400">Teléfono</span><span class="text-white">{lead.phone}</span></div>
              {#if lead.email}<div class="flex justify-between"><span class="text-slate-400">Email</span><span class="text-white">{lead.email}</span></div>{/if}
              {#if lead.externalId}<div class="flex justify-between"><span class="text-slate-400">ID externo (Meta)</span><span class="text-white text-xs font-mono">{lead.externalId}</span></div>{/if}
            </div>
          </div>

          {#if lead.property}
            <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
              <h2 class="mb-3 text-sm font-semibold text-slate-300">Propiedad asociada</h2>
              <a href="/properties/{lead.property.id}" class="flex items-center justify-between rounded-lg border border-slate-700 p-3 hover:border-blue-500/50">
                <div><p class="font-medium text-white">{lead.property.title}</p><p class="text-xs text-slate-500">{lead.property.city}</p></div>
                <span class="text-xs text-blue-400">Ver propiedad &rarr;</span>
              </a>
            </div>
          {/if}

          {#if lead.notes}
            <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
              <h2 class="mb-3 text-sm font-semibold text-slate-300">Notas</h2>
              <p class="text-sm text-slate-300 leading-relaxed">{lead.notes}</p>
            </div>
          {/if}
        </div>

        <div class="space-y-6">
          <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
            <h2 class="mb-3 text-sm font-semibold text-slate-300">Información</h2>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between"><span class="text-slate-400">Asignado a</span><span class="text-white">{lead.user?.name ?? 'N/A'}</span></div>
              <div class="flex justify-between"><span class="text-slate-400">Creado</span><span class="text-white">{formatDate(lead.createdAt)}</span></div>
              <div class="flex justify-between"><span class="text-slate-400">Actualizado</span><span class="text-white">{formatDate(lead.updatedAt)}</span></div>
            </div>
          </div>

          <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
            <h2 class="mb-3 text-sm font-semibold text-slate-300">Acciones</h2>
            <div class="space-y-2">
              <a href="/leads/{lead.id}/edit" class="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500">&#x1F4DD; Editar lead</a>
              <button onclick={handleDelete} class="flex w-full items-center justify-center gap-2 rounded-lg border border-red-500/40 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10">&#x1F5D1; Eliminar lead</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
</div>
{/if}
