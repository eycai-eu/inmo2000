<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  type Lead = {
    id: string; name: string; email?: string | null; phone: string;
    status: string; notes?: string | null; propertyId: string | null;
    userId: string | null; createdAt: Date;
  };
  type Property = { id: string; title: string };
  type StatusOption = { value: string; label: string };

  let lead = $state<Lead | null>(null);
  let form = $state({ name: '', email: '', phone: '', status: '', notes: '', propertyId: '' });
  let errors = $state<Record<string, string>>({});
  let saving = $state(false);
  let toast = $state<{ msg: string; type: 'success' | 'error' } | null>(null);

  $effect(() => {
    const l = $page.data.lead;
    if (!l) return;
    lead = l;
    form = { name: l.name, email: l.email ?? '', phone: l.phone, status: l.status, notes: l.notes ?? '', propertyId: l.propertyId ?? '' };
  });

  function showToast(msg: string, type: 'success' | 'error' = 'success') {
    toast = { msg, type };
    setTimeout(() => { toast = null; }, 3000);
  }

  function validate() {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'El nombre es requerido';
    if (!form.phone.trim()) errs.phone = 'El teléfono es requerido';
    return errs;
  }

  async function handleSubmit() {
    errors = {};
    const val = validate();
    if (Object.keys(val).length > 0) { errors = val; return; }

    saving = true;
    try {
      const res = await fetch(`/leads/list?id=${lead!.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim() || null,
          phone: form.phone.trim(),
          status: form.status,
          notes: form.notes.trim() || null,
          propertyId: form.propertyId || null,
        }),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({ detail: 'Error desconocido' })); throw new Error(err.detail); }
      showToast('Lead actualizado exitosamente');
      await goto(`/leads/${lead!.id}`);
    } catch (e: any) { showToast(e.message || 'Error al actualizar', 'error'); }
    finally { saving = false; }
  }
</script>

<svelte:head>
  <title>Editar {lead?.name ?? 'Lead'} — Inmo2000 CRM</title>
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
    <div class="mx-auto max-w-2xl">
      <div class="mb-6 flex items-center gap-4">
        <a href="/leads/{lead!.id}" class="text-sm text-slate-400 hover:text-white">&larr; Volver al detalle</a>
        <h1 class="text-xl font-bold">Editar Lead</h1>
      </div>

      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="space-y-6">
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <h2 class="mb-4 text-sm font-semibold text-slate-300">Información del lead</h2>
          <div class="space-y-4">
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Nombre *</label>
              <input type="text" bind:value={form.name} class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none" placeholder="Nombre completo" />
              {#if errors.name}<p class="mt-1 text-xs text-red-400">{errors.name}</p>{/if}
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Email</label>
              <input type="email" bind:value={form.email} class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none" placeholder="correo@ejemplo.com" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Teléfono *</label>
              <input type="tel" bind:value={form.phone} class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none" placeholder="+52 33 1234 5678" />
              {#if errors.phone}<p class="mt-1 text-xs text-red-400">{errors.phone}</p>{/if}
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Estado</label>
              <select bind:value={form.status} class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none">
                {#each $page.data.STATUS_OPTIONS as opt}
                  <option value={opt.value}>{opt.label}</option>
                {/each}
              </select>
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Propiedad asociada</label>
              <select bind:value={form.propertyId} class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none">
                <option value="">Ninguna</option>
                {#each $page.data.properties as p}
                  <option value={p.id}>{p.title}</option>
                {/each}
              </select>
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Notas</label>
              <textarea bind:value={form.notes} rows={3} class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none" placeholder="Notas internas sobre el lead..." />
            </div>
          </div>
        </div>

        <div class="flex items-center gap-4">
          <button type="submit" disabled={saving} class="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50">{saving ? 'Guardando...' : 'Guardar Cambios'}</button>
          <a href="/leads/{lead!.id}" class="text-sm text-slate-400 hover:text-white">Cancelar</a>
        </div>
      </form>
    </div>
  </main>
</div>
{/if}
