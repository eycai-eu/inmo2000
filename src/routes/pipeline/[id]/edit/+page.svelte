<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';

  const { lead, user, agents, properties, notFound, forbidden } = $page.data;
  let form = $state({
    name: lead?.name ?? '',
    email: lead?.email ?? '',
    phone: lead?.phone ?? '',
    source: lead?.source ?? 'WEB',
    status: lead?.status ?? 'NEW',
    notes: lead?.notes ?? '',
    propertyId: lead?.propertyId ?? '',
    assignedAgentId: lead?.userId ?? '',
  });
  let saving = $state(false);
  let toast = $state<{ msg: string; type: 'success' | 'error' } | null>(null);

  function showToast(msg: string, type: 'success' | 'error' = 'success') {
    toast = { msg, type };
    setTimeout(() => { toast = null; }, 3000);
  }

  async function handleSubmit() {
    saving = true;
    try {
      const res = await fetch(`/pipeline?id=${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error('Error al actualizar');
      showToast('Lead actualizado exitosamente');
      await goto(`/pipeline/${lead.id}`);
    } catch (e: any) {
      showToast(e.message || 'Error al actualizar', 'error');
    } finally {
      saving = false;
    }
  }
</script>

<svelte:head><title>Editar {lead?.name} — Inmo2000 CRM</title></svelte:head>

{#if notFound}
  <div class="flex min-h-screen items-center justify-center bg-slate-950 text-white">
    <div class="text-center"><p class="text-6xl">&times;</p><h1 class="mt-4 text-xl font-bold">Lead no encontrado</h1><a href="/pipeline" class="mt-4 block text-sm text-blue-400">Volver al pipeline</a></div>
  </div>
{:else if forbidden}
  <div class="flex min-h-screen items-center justify-center bg-slate-950 text-white">
    <div class="text-center"><p class="text-6xl">&#x1F512;</p><h1 class="mt-4 text-xl font-bold">Sin permiso</h1><a href="/pipeline" class="mt-4 block text-sm text-blue-400">Volver al pipeline</a></div>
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
    <div class="mx-auto max-w-2xl">
      <a href="/pipeline/{lead.id}" class="mb-6 block text-sm text-slate-400 hover:text-white">&larr; Volver al detalle</a>
      <h1 class="text-xl font-bold">Editar Lead</h1>

      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="mt-6 space-y-6">
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <h2 class="mb-4 text-sm font-semibold text-slate-300">Información</h2>
          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="mb-1 block text-xs font-medium text-slate-400">Nombre *</label>
                <input type="text" bind:value={form.name}
                  class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-medium text-slate-400">Teléfono *</label>
                <input type="tel" bind:value={form.phone}
                  class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none" />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="mb-1 block text-xs font-medium text-slate-400">Email</label>
                <input type="email" bind:value={form.email}
                  class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-medium text-slate-400">Fuente</label>
                <select bind:value={form.source}
                  class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none">
                  <option value="META">Meta Ads</option>
                  <option value="WEB">Web</option>
                  <option value="REFERRAL">Referido</option>
                  <option value="WALKIN">Presencial</option>
                </select>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="mb-1 block text-xs font-medium text-slate-400">Estado</label>
                <select bind:value={form.status}
                  class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none">
                  <option value="NEW">Nuevo</option>
                  <option value="CONTACTED">Contactado</option>
                  <option value="QUALIFIED">Calificado</option>
                  <option value="NEGOTIATION">Negociación</option>
                  <option value="CLOSED">Cerrado</option>
                </select>
              </div>
              {#if agents.length > 0}
                <div>
                  <label class="mb-1 block text-xs font-medium text-slate-400">Asignar a agente</label>
                  <select bind:value={form.assignedAgentId}
                    class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none">
                    {#each agents as a}
                      <option value={a.id}>{a.name}</option>
                    {/each}
                  </select>
                </div>
              {/if}
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Propiedad vinculada</label>
              <select bind:value={form.propertyId}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none">
                <option value="">Ninguna</option>
                {#each properties as p}
                  <option value={p.id}>{p.title}</option>
                {/each}
              </select>
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Notas</label>
              <textarea bind:value={form.notes} rows={3}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none" />
            </div>
          </div>
        </div>

        <div class="flex items-center gap-4">
          <button type="submit" disabled={saving} class="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50">
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
          <a href="/pipeline/{lead.id}" class="text-sm text-slate-400 hover:text-white">Cancelar</a>
        </div>
      </form>
    </div>
  </main>
</div>
{/if}
