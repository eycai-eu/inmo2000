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

  let leads = $state<Lead[]>([]);
  const { user } = $page.data;
  let searching = $state('');
  let statusFilter = $state('');
  let agentFilter = $state('');
  let deletingId = $state<string | null>(null);
  let toast = $state<{ msg: string; type: 'success' | 'error' } | null>(null);

  $effect(() => {
    loadLeads();
  });

  async function loadLeads() {
    const params = new URLSearchParams();
    if (searching) params.set('search', searching);
    if (statusFilter) params.set('status', statusFilter);
    if (agentFilter) params.set('agent', agentFilter);
    const res = await fetch('/leads/list?' + params.toString());
    if (res.ok) {
      const data = await res.json();
      leads = data.leads;
    }
  }

  function showToast(msg: string, type: 'success' | 'error' = 'success') {
    toast = { msg, type };
    setTimeout(() => { toast = null; }, 3000);
  }

  function getFiltered(): Lead[] {
    let list = leads;
    if (searching) {
      const q = searching.toLowerCase();
      list = list.filter((l) => l.name.toLowerCase().includes(q) || l.phone.includes(q) || (l.email ?? '').toLowerCase().includes(q));
    }
    return list;
  }

  async function handleDelete(id: string, name: string) {
    const res = await fetch(`/leads/list?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      leads = leads.filter((l) => l.id !== id);
      showToast(`"${name}" eliminado`);
    } else {
      const err = await res.json().catch(() => ({ detail: 'Error desconocido' }));
      showToast(err.detail || 'Error al eliminar el lead', 'error');
    }
    deletingId = null;
  }

  function sourceLabel(source: string) {
    return { META: 'Meta Ads', WEB: 'Web', REFERRAL: 'Referido', WALKIN: 'Presencial' }[source] || source;
  }

  function statusLabel(status: string) {
    return { NEW: 'Nuevo', CONTACTED: 'Contactado', QUALIFIED: 'Calificado', NEGOTIATION: 'Negociacion', CLOSED: 'Cerrado' }[status] || status;
  }

  function statusColor(status: string) {
    const colors: Record<string, string> = { NEW: 'text-blue-400', CONTACTED: 'text-yellow-400', QUALIFIED: 'text-cyan-400', NEGOTIATION: 'text-orange-400', CLOSED: 'text-green-400' };
    return colors[status] || 'text-slate-400';
  }

  function statusBg(status: string) {
    const colors: Record<string, string> = { NEW: 'bg-blue-500/15 border-blue-500/40', CONTACTED: 'bg-yellow-500/15 border-yellow-500/40', QUALIFIED: 'bg-cyan-500/15 border-cyan-500/40', NEGOTIATION: 'bg-orange-500/15 border-orange-500/40', CLOSED: 'bg-green-500/15 border-green-500/40' };
    return colors[status] || 'bg-slate-500/15 border-slate-500/40';
  }

  function formatDate(d: Date) {
    return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
</script>

<svelte:head>
  <title>Leads — Inmo2000 CRM</title>
</svelte:head>

<div class="flex min-h-screen flex-col bg-slate-950 text-white">
  {#if toast}
    <div class="fixed right-4 top-4 z-50 rounded-lg border border-slate-700 px-5 py-3 shadow-2xl bg-slate-900 {toast.type === 'success' ? 'text-green-400' : 'text-red-400'} animate-in fade-in slide-in-from-top-4 duration-300">
      {toast.msg}
    </div>
  {/if}

  <!-- Header -->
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
      <div class="flex items-center gap-4">
        <span class="text-sm text-slate-400">{user.name}</span>
        <button onclick={async () => { await fetch('/auth/logout', { method: 'POST', credentials: 'include' }); goto('/auth/login'); }} class="rounded-lg px-3 py-1.5 text-sm text-slate-400 hover:bg-slate-800 hover:text-white">Cerrar sesión</button>
      </div>
    </nav>
  </header>

  <!-- Toolbar -->
  <div class="flex items-center gap-4 border-b border-slate-800 bg-slate-900/50 px-6 py-3">
    <h1 class="text-xl font-bold">Gestión de Leads</h1>
    <span class="text-sm text-slate-500">{leads.length} leads</span>
  </div>

  <!-- Filters -->
  <div class="flex items-center gap-3 border-b border-slate-800 bg-slate-900/30 px-6 py-2">
    <input type="text" placeholder="Buscar por nombre, teléfono, email..." value={searching} class="w-64 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-300 placeholder-slate-500 focus:border-blue-500 focus:outline-none" oninput={(e) => { searching = (e.target as HTMLInputElement).value; loadLeads(); }} />
    <select value={statusFilter} class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-300 focus:border-blue-500 focus:outline-none" onchange={(e) => { statusFilter = (e.target as HTMLSelectElement).value; loadLeads(); }}>
      {#each $page.data.STATUS_OPTIONS as opt}
        <option value={opt.value}>{opt.label}</option>
      {/each}
    </select>
    {#if $page.data.agents.length > 0}
      <select value={agentFilter} class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-300 focus:border-blue-500 focus:outline-none" onchange={(e) => { agentFilter = (e.target as HTMLSelectElement).value; loadLeads(); }}>
        <option value="">Todos los agentes</option>
        {#each $page.data.agents as a}
          <option value={a.id}>{a.name}</option>
        {/each}
      </select>
    {/if}
  </div>

  <!-- Leads table -->
  <main class="flex-1 overflow-y-auto p-6">
    {#if getFiltered().length === 0}
      <div class="flex h-64 items-center justify-center text-slate-500"><p>No se encontraron leads</p></div>
    {/if}
    <div class="overflow-x-auto rounded-xl border border-slate-800">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-800 bg-slate-900/80 text-left text-xs font-semibold text-slate-400">
            <th class="px-4 py-3">Nombre</th>
            <th class="px-4 py-3">Contacto</th>
            <th class="px-4 py-3">Fuente</th>
            <th class="px-4 py-3">Estado</th>
            <th class="px-4 py-3">Agente</th>
            <th class="px-4 py-3">Propiedad</th>
            <th class="px-4 py-3">Fecha</th>
            <th class="px-4 py-3">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {#each getFiltered() as lead (lead.id)}
            <tr class="border-b border-slate-800/60 bg-slate-950/50 hover:bg-slate-900/80">
              <td class="px-4 py-3 font-medium text-white">{lead.name}</td>
              <td class="px-4 py-3 text-slate-400">
                <p>{lead.phone}</p>
                {#if lead.email}<p class="text-xs text-slate-500">{lead.email}</p>{/if}
              </td>
              <td class="px-4 py-3 text-slate-400">{sourceLabel(lead.source)}</td>
              <td class="px-4 py-3">
                <span class="border px-2 py-0.5 text-xs font-medium {statusBg(lead.status)} {statusColor(lead.status)} rounded-md">{statusLabel(lead.status)}</span>
              </td>
              <td class="px-4 py-3 text-slate-400">{lead.user?.name ?? 'N/A'}</td>
              <td class="px-4 py-3 text-slate-400">
                {#if lead.property}<a href="/properties/{lead.property.id}" class="text-blue-400 hover:text-blue-300">{lead.property.title}</a>{:else}<span class="text-slate-600">-</span>{/if}
              </td>
              <td class="px-4 py-3 text-slate-500">{formatDate(lead.createdAt)}</td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <a href="/leads/{lead.id}" class="text-xs text-blue-400 hover:text-blue-300">Ver</a>
                  <a href="/leads/{lead.id}/edit" class="text-xs text-slate-400 hover:text-white">Editar</a>
                  {#if !deletingId}
                    <button onclick={() => { deletingId = lead.id; }} class="text-xs text-red-400 hover:text-red-300">Eliminar</button>
                  {/if}
                </div>
                {#if deletingId === lead.id}
                  <div class="mt-1 rounded-lg border border-red-500/40 bg-red-500/10 p-2">
                    <p class="mb-1 text-xs text-red-300">Eliminar "{lead.name}"?</p>
                    <div class="flex gap-2">
                      <button onclick={() => handleDelete(lead.id, lead.name)} class="rounded bg-red-600 px-2 py-0.5 text-xs text-white hover:bg-red-500">Sí</button>
                      <button onclick={() => { deletingId = null; }} class="rounded bg-slate-700 px-2 py-0.5 text-xs text-slate-300 hover:bg-slate-600">No</button>
                    </div>
                  </div>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </main>
</div>
