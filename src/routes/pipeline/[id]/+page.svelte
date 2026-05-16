<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';

  const { lead, user, notFound, forbidden } = $page.data;
  let pageTitle = lead?.name ?? 'Lead';

  function statusLabel(status: string) {
    return { NEW: 'Nuevo', CONTACTED: 'Contactado', QUALIFIED: 'Calificado', NEGOTIATION: 'Negociación', CLOSED: 'Cerrado' }[status] || status;
  }

  function statusColor(status: string) {
    const colors: Record<string, string> = { NEW: 'text-blue-400', CONTACTED: 'text-yellow-400', QUALIFIED: 'text-cyan-400', NEGOTIATION: 'text-orange-400', CLOSED: 'text-green-400' };
    return colors[status] || 'text-slate-400';
  }

  function sourceLabel(source: string) {
    return { META: 'Meta Ads', WEB: 'Web', REFERRAL: 'Referido', WALKIN: 'Presencial' }[source] || source;
  }

  function formatDate(d: Date) {
    return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function formatDateTime(d: Date) {
    return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  async function handleDelete() {
    if (!confirm(`Eliminar "${lead.name}"?`)) return;
    const res = await fetch(`/pipeline?id=${lead.id}`, { method: 'DELETE' });
    if (res.ok) await goto('/pipeline');
  }
</script>

<svelte:head>
  <title>{pageTitle} — Inmo2000 CRM</title>
</svelte:head>

{#if notFound}
  <div class="flex min-h-screen items-center justify-center bg-slate-950 text-white">
    <div class="text-center"><p class="text-6xl">&times;</p><h1 class="mt-4 text-xl font-bold">Lead no encontrado</h1><a href="/pipeline" class="mt-4 block text-sm text-blue-400">Volver al pipeline</a></div>
  </div>
{:else if forbidden}
  <div class="flex min-h-screen items-center justify-center bg-slate-950 text-white">
    <div class="text-center"><p class="text-6xl">&#x1F512;</p><h1 class="mt-4 text-xl font-bold">No tienes permiso</h1><a href="/pipeline" class="mt-4 block text-sm text-blue-400">Volver al pipeline</a></div>
  </div>
{:else}

<div class="flex min-h-screen flex-col bg-slate-950 text-white">
  <header class="border-b border-slate-800 bg-slate-900 px-6 py-3">
    <nav class="flex items-center justify-between">
      <div class="flex items-center gap-6">
        <a href="/" class="text-lg font-bold text-white">Inmo2000</a>
        <div class="flex gap-4 text-sm">
          <a href="/pipeline" class="text-white font-semibold">Pipeline</a>
          <a href="/properties" class="text-slate-400 hover:text-white">Propiedades</a>
        </div>
      </div>
      <div class="flex items-center gap-4">
        <span class="text-sm text-slate-400">{user.name}</span>
      </div>
    </nav>
  </header>

  <main class="flex-1 p-6">
    <div class="mx-auto max-w-3xl">
      <a href="/pipeline" class="mb-6 block text-sm text-slate-400 hover:text-white">&larr; Volver al pipeline</a>

      <div class="flex items-start justify-between">
        <div>
          <h1 class="text-2xl font-bold">{lead.name}</h1>
          <span class="mt-1 text-lg font-medium {statusColor(lead.status)}">{statusLabel(lead.status)}</span>
        </div>
        <div class="flex gap-2">
          <a href="/pipeline/{lead.id}/edit" class="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500">Editar</a>
          <button onclick={handleDelete} class="rounded-lg border border-red-500/40 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10">Eliminar</button>
        </div>
      </div>

      <div class="mt-6 grid grid-cols-2 gap-4">
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <p class="text-xs text-slate-400">Contacto</p>
          <p class="text-sm text-white mt-1">{lead.phone}</p>
          {#if lead.email}<p class="text-xs text-slate-500">{lead.email}</p>{/if}
        </div>
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <p class="text-xs text-slate-400">Fuente</p>
          <p class="text-sm text-white mt-1">{sourceLabel(lead.source)}</p>
        </div>
        {#if lead.property}
          <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
            <p class="text-xs text-slate-400">Propiedad vinculada</p>
            <a href="/properties/{lead.property.id}" class="text-sm text-blue-400 hover:text-blue-300">{lead.property.title}</a>
            <p class="text-xs text-slate-500">{lead.property.city}</p>
          </div>
        {/if}
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <p class="text-xs text-slate-400">Agente asignado</p>
          <p class="text-sm text-white mt-1">{lead.user?.name ?? 'N/A'}</p>
        </div>
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <p class="text-xs text-slate-400">Creado</p>
          <p class="text-sm text-white mt-1">{formatDate(lead.createdAt)}</p>
        </div>
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <p class="text-xs text-slate-400">Actualizado</p>
          <p class="text-sm text-white mt-1">{formatDate(lead.updatedAt)}</p>
        </div>
      </div>

      {#if lead.notes}
        <div class="mt-4 rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <h2 class="mb-3 text-sm font-semibold text-slate-300">Notas</h2>
          <p class="text-sm text-slate-300 leading-relaxed">{lead.notes}</p>
        </div>
      {/if}
    </div>
  </main>
</div>
{/if}
