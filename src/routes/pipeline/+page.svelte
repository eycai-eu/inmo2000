<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  type Lead = {
    id: string;
    name: string;
    email?: string;
    phone: string;
    source: string;
    status: string;
    notes?: string;
    externalId?: string | null;
    createdAt: Date;
    updatedAt: Date;
    user: { id: string; name: string } | null;
    property: { id: string; title: string; city: string } | null;
  };

  type Column = { value: string; label: string };
  type Agent = { id: string; name: string };

  const { leads, columns, agents, currentAgent, user, properties } = $page.data;
  let board = $state({ leads: leads as Lead[], columns: columns as Column[] });
  let draggingId = $state<string | null>(null);
  let dropPreview = $state<string | null>(null);
  let toast = $state<{ msg: string; type: 'success' | 'error' } | null>(null);
  let searching = $state('');
  let showNewLeadModal = $state(false);
  let newLead = $state({ name: '', email: '', phone: '', source: 'WEB', status: 'NEW', notes: '', propertyId: '' });
  let deletingId = $state<string | null>(null);
  let deletingName = $state('');

  function showToast(msg: string, type: 'success' | 'error' = 'success') {
    toast = { msg, type };
    setTimeout(() => { toast = null; }, 3000);
  }

  function getFilteredLeads(): Lead[] {
    if (!searching) return board.leads;
    const q = searching.toLowerCase();
    return board.leads.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        (l.email ?? '').toLowerCase().includes(q) ||
        (l.property?.title ?? '').toLowerCase().includes(q),
    );
  }

  async function handleCreateLead() {
    if (!newLead.name.trim() || !newLead.phone.trim()) {
      showToast('Nombre y teléfono son obligatorios.', 'error');
      return;
    }

    try {
      const res = await fetch('/pipeline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newLead, propertyId: newLead.propertyId || null }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Error desconocido' }));
        throw new Error(err.detail);
      }

      const data = await res.json();
      board.leads = [data.lead, ...board.leads];
      showNewLeadModal = false;
      newLead = { name: '', email: '', phone: '', source: 'WEB', status: 'NEW', notes: '', propertyId: '' };
      showToast(`"${data.lead.name}" creado exitosamente`);
    } catch (e: any) {
      showToast(e.message || 'Error al crear el lead', 'error');
    }
  }

  async function handleDeleteLead(id: string, name: string) {
    try {
      const res = await fetch(`/pipeline?id=${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Error desconocido' }));
        throw new Error(err.detail);
      }
      board.leads = board.leads.filter((l) => l.id !== id);
      showToast(`"${name}" eliminado`);
    } catch (e: any) {
      showToast(e.message || 'Error al eliminar el lead', 'error');
    } finally {
      deletingId = null;
      deletingName = '';
    }
  }

  function sourceLabel(source: string) {
    return { META: 'Meta Ads', WEB: 'Web', REFERRAL: 'Referido', WALKIN: 'Presencial' }[source] || source;
  }

  function formatDate(d: Date) {
    return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  async function dropOn(status: string, lead: Lead) {
    if (!draggingId || draggingId === lead.id) return;

    try {
      const res = await fetch('/pipeline', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId: draggingId, status }),
      });

      if (!res.ok) throw new Error('Error al actualizar');

      const data = await res.json();
      board.leads = board.leads.map((l) => (l.id === data.lead.id ? { ...l, status: data.lead.status, updatedAt: new Date() } : l));
      showToast(`"${data.lead.name}" → ${dropColLabel(status)}`);
    } catch {
      showToast('Error al mover el lead', 'error');
    } finally {
      draggingId = null;
      dropPreview = null;
    }
  }

  function dropColLabel(status: string) {
    return columns.find((c) => c.value === status)?.label || status;
  }

  function onDragStart(e: DragEvent, leadId: string) {
    draggingId = leadId;
    e.dataTransfer!.effectAllowed = 'move';
    e.dataTransfer!.setData('text/plain', leadId);
  }

  function onDragOver(e: DragEvent, column: Column) {
    if (!draggingId) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = 'move';
    dropPreview = column.value;
  }

  function onDragLeave() {
    dropPreview = null;
  }

  function onDragEnd() {
    dropPreview = null;
  }

  function getColumnCount(status: string) {
    return board.leads.filter((l) => l.status === status).length;
  }

  function statusColor(status: string) {
    const colors: Record<string, string> = {
      NEW: 'bg-blue-500',
      CONTACTED: 'bg-yellow-500',
      QUALIFIED: 'bg-cyan-500',
      NEGOTIATION: 'bg-orange-500',
      CLOSED: 'bg-green-500',
    };
    return colors[status] || 'bg-slate-500';
  }
</script>

<svelte:head>
  <title>Pipeline de Leads — Inmo2000 CRM</title>
</svelte:head>

<div class="flex min-h-screen flex-col bg-slate-950 text-white">
  <!-- Toast notification -->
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
          <a href="/pipeline" class="text-white font-semibold">Pipeline</a>
          <a href="/properties" class="text-slate-400 hover:text-white">Propiedades</a>
        </div>
      </div>
      <div class="flex items-center gap-4">
        <span class="text-sm text-slate-400">{user.name}</span>
        <button
          onclick={async () => {
            await fetch('/auth/logout', { method: 'POST', credentials: 'include' });
            goto('/auth/login');
          }}
          class="rounded-lg px-3 py-1.5 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          Cerrar sesión
        </button>
      </div>
    </nav>
  </header>

  <!-- Toolbar -->
  <div class="flex items-center gap-4 border-b border-slate-800 bg-slate-900/50 px-6 py-3">
    <h1 class="text-xl font-bold">Tablero de Leads</h1>
    <span class="text-sm text-slate-500">{board.leads.length} leads</span>
    <button
      onclick={() => { showNewLeadModal = true; }}
      class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
    >
      + Nuevo Lead
    </button>
    {#if agents.length > 0}
      <select
        value={currentAgent ?? ''}
        class="ml-auto rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-300 focus:border-blue-500 focus:outline-none"
        onchange={(e) => {
          const val = (e.target as HTMLSelectElement).value;
          goto('/pipeline' + (val ? `?agentId=${val}` : ''), { replaceState: true });
        }}
      >
        <option value="">Todos los agentes</option>
        {#each agents as a}
          <option value={a.id}>{a.name}</option>
        {/each}
      </select>
    {/if}
    <input
      type="text"
      placeholder="Buscar por nombre, teléfono, email..."
      value={searching}
      class="ml-4 max-w-xs rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-300 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
      oninput={(e) => { searching = (e.target as HTMLInputElement).value; }}
    />
  </div>

  <!-- Board -->
  <main class="flex-1 overflow-x-auto overflow-y-hidden p-6">
    <div class="flex h-full gap-5">
      {#each columns as col}
        <div
          role="list"
          aria-label="{col.label} column"
          class="flex h-full w-72 flex-shrink-0 flex-col rounded-xl bg-slate-900/80 border border-slate-800 transition-colors {dropPreview === col.value ? 'border-blue-500/50 bg-slate-900' : ''}"
          ondragover={(e) => onDragOver(e, col)}
          ondragleave={onDragLeave}
          ondrop={(e) => {
            e.preventDefault();
            if (!draggingId) return;
            const lead = board.leads.find((l) => l.id === draggingId);
            if (lead) dropOn(col.value, lead);
            else { draggingId = null; dropPreview = null; }
          }}
        >
          <!-- Column header -->
          <div class="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
            <span class="h-2 w-2 rounded-full {statusColor(col.value)}" />
            <span class="text-sm font-semibold text-slate-200">{col.label}</span>
            <span class="ml-auto flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-slate-800 text-xs text-slate-400">
              {getColumnCount(col.value)}
            </span>
          </div>

          <!-- Cards -->
          <div class="flex-1 space-y-3 overflow-y-auto p-3">
            {#each getFilteredLeads().filter((l) => l.status === col.value) as lead}
              <div
                role="listitem"
                draggable={true}
                ondragstart={(e) => onDragStart(e, lead.id)}
                ondragend={onDragEnd}
                class="cursor-grab rounded-lg border border-slate-700 bg-slate-800 p-3 shadow-sm transition-all hover:border-slate-600 hover:shadow-md active:cursor-grabbing {draggingId === lead.id ? 'opacity-40' : ''}"
              >
                <div class="mb-2 flex items-center justify-between">
                  <span class="font-semibold text-white text-sm">{lead.name}</span>
                </div>

                {#if lead.property}
                  <p class="mb-1 text-xs text-blue-400 truncate">{lead.property.title}</p>
                  <p class="mb-2 text-xs text-slate-500">{lead.property.city}</p>
                {/if}

                <div class="mb-2 flex items-center gap-2 text-xs text-slate-400">
                  <span>{lead.phone}</span>
                </div>

                {#if lead.email}
                  <p class="mb-2 text-xs text-slate-500 truncate">{lead.email}</p>
                {/if}

                <div class="flex items-center justify-between pt-1">
                  <span class="text-[10px] font-medium uppercase tracking-wider text-slate-500">{sourceLabel(lead.source)}</span>
                  <span class="text-[10px] text-slate-600">{formatDate(lead.createdAt)}</span>
                </div>

                {#if lead.notes}
                  <p class="mt-2 text-xs text-slate-500 line-clamp-2">{lead.notes}</p>
                {/if}

                <div class="mt-2 flex items-center justify-between border-t border-slate-700 pt-2">
                  <a href="/pipeline/{lead.id}" class="text-[10px] text-blue-400 hover:text-blue-300">Ver detalle</a>
                  <div class="flex items-center gap-1">
                    <a href="/pipeline/{lead.id}/edit" class="text-[10px] text-slate-400 hover:text-white">Editar</a>
                    {#if !deletingId}
                      <button
                        onclick={() => { deletingId = lead.id; deletingName = lead.name; }}
                        class="text-[10px] text-red-400 hover:text-red-300"
                      >
                        Eliminar
                      </button>
                    {/if}
                  </div>
                </div>

                {#if deletingId === lead.id}
                  <div class="mt-2 rounded border border-red-500/40 bg-red-500/10 p-2">
                    <p class="mb-1 text-[10px] text-red-300">¿Eliminar?</p>
                    <div class="flex gap-1">
                      <button onclick={() => handleDeleteLead(lead.id, lead.name)}
                        class="rounded bg-red-600 px-2 py-0.5 text-[10px] text-white hover:bg-red-500">Sí</button>
                      <button onclick={() => { deletingId = null; deletingName = ''; }}
                        class="rounded bg-slate-700 px-2 py-0.5 text-[10px] text-slate-300 hover:bg-slate-600">No</button>
                    </div>
                  </div>
                {/if}
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </main>

  <!-- New Lead Modal -->
  {#if showNewLeadModal}
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onclick={(e) => { if (e.target === e.currentTarget) showNewLeadModal = false; }}>
      <div class="w-full max-w-lg rounded-xl bg-slate-900 border border-slate-800 p-6 shadow-2xl">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-lg font-bold text-white">Nuevo Lead</h2>
          <button onclick={() => showNewLeadModal = false} class="text-slate-400 hover:text-white text-xl">&times;</button>
        </div>
        <form onsubmit={(e) => { e.preventDefault(); handleCreateLead(); }} class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Nombre *</label>
              <input type="text" bind:value={newLead.name}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="Nombre completo" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Teléfono *</label>
              <input type="tel" bind:value={newLead.phone}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="55 1234 5678" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Email</label>
              <input type="email" bind:value={newLead.email}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="correo@ejemplo.com" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Fuente</label>
              <select bind:value={newLead.source}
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
              <select bind:value={newLead.status}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none">
                <option value="NEW">Nuevo</option>
                <option value="CONTACTED">Contactado</option>
                <option value="QUALIFIED">Calificado</option>
                <option value="NEGOTIATION">Negociación</option>
                <option value="CLOSED">Cerrado</option>
              </select>
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Propiedad vinculada</label>
              <select bind:value={newLead.propertyId}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none">
                <option value="">Ninguna</option>
                {#each properties as p}
                  <option value={p.id}>{p.title}</option>
                {/each}
              </select>
            </div>
          </div>

          <div>
            <label class="mb-1 block text-xs font-medium text-slate-400">Notas</label>
            <textarea bind:value={newLead.notes} rows={3}
              class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              placeholder="Notas adicionales..." />
          </div>

          <div class="flex items-center gap-4 pt-2">
            <button type="submit"
              class="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500">
              Crear Lead
            </button>
            <button type="button" onclick={() => showNewLeadModal = false}
              class="rounded-lg bg-slate-700 px-6 py-2 text-sm font-medium text-white hover:bg-slate-600">
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  {/if}
</div>
