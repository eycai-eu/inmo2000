<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  type Property = {
    id: string;
    title: string;
    description: string;
    price: number;
    address: string;
    city: string;
    bedrooms: number;
    bathrooms: number;
    area: number;
    status: string;
    photos: string[];
    userId: string | null;
    user: { id: string; name: string } | null;
    createdAt: Date;
    updatedAt: Date;
  };

  type StatusOption = { value: string; label: string };

  const { properties, cities, STATUS_OPTIONS, search, statusFilter, cityFilter, user } = $page.data;
  let board = $state({ properties: properties as Property[], cities, STATUS_OPTIONS, search, statusFilter, cityFilter });
  let searching = $state(search);
  let deletingId = $state<string | null>(null);
  let toast = $state<{ msg: string; type: 'success' | 'error' } | null>(null);

  function showToast(msg: string, type: 'success' | 'error' = 'success') {
    toast = { msg, type };
    setTimeout(() => { toast = null; }, 3000);
  }

  function getFiltered(): Property[] {
    let list = board.properties;
    if (searching) {
      const q = searching.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q),
      );
    }
    return list;
  }

  function updateUrl() {
    const params = new URLSearchParams();
    if (searching) params.set('search', searching);
    if (board.statusFilter) params.set('status', board.statusFilter);
    if (board.cityFilter) params.set('city', board.cityFilter);
    goto('/properties' + (params.toString() ? '?' + params.toString() : ''), { replaceState: true });
  }

  async function handleDelete(id: string, title: string) {
    try {
      const res = await fetch(`/properties/list?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar');
      board.properties = board.properties.filter((p) => p.id !== id);
      showToast(`"${title}" eliminada`);
    } catch {
      showToast('Error al eliminar la propiedad', 'error');
    } finally {
      deletingId = null;
    }
  }

  function statusLabel(status: string) {
    return { AVAILABLE: 'Disponible', SOLD: 'Vendido', RESERVED: 'Reservado' }[status] || status;
  }

  function statusColor(status: string) {
    const colors: Record<string, string> = {
      AVAILABLE: 'text-green-400',
      SOLD: 'text-red-400',
      RESERVED: 'text-yellow-400',
    };
    return colors[status] || 'text-slate-400';
  }

  function statusBg(status: string) {
    const colors: Record<string, string> = {
      AVAILABLE: 'bg-green-500/15 border-green-500/40',
      SOLD: 'bg-red-500/15 border-red-500/40',
      RESERVED: 'bg-yellow-500/15 border-yellow-500/40',
    };
    return colors[status] || 'bg-slate-500/15 border-slate-500/40';
  }

  function formatPrice(price: number) {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(price);
  }

  function formatDate(d: Date) {
    return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  }
</script>

<svelte:head>
  <title>Propiedades — Inmo2000 CRM</title>
</svelte:head>

<div class="flex min-h-screen flex-col bg-slate-950 text-white">
  <!-- Toast -->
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
          <a href="/properties" class="text-white font-semibold">Propiedades</a>
          <a href="/pipeline" class="text-slate-400 hover:text-white">Leads</a>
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
          Cerrar sesi&oacute;n
        </button>
      </div>
    </nav>
  </header>

  <!-- Toolbar -->
  <div class="flex items-center gap-4 border-b border-slate-800 bg-slate-900/50 px-6 py-3">
    <h1 class="text-xl font-bold">Inventario de Propiedades</h1>
    <span class="text-sm text-slate-500">{board.properties.length} propiedades</span>
    <a
      href="/properties/new"
      class="ml-auto rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
    >
      + Nueva Propiedad
    </a>
  </div>

  <!-- Filters -->
  <div class="flex items-center gap-3 border-b border-slate-800 bg-slate-900/30 px-6 py-2">
    <input
      type="text"
      placeholder="Buscar por t&iacute;tulo, direcci&oacute;n, ciudad..."
      value={searching}
      class="w-64 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-300 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
      oninput={(e) => { searching = (e.target as HTMLInputElement).value; updateUrl(); }}
    />
    <select
      value={board.statusFilter ?? ''}
      class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-300 focus:border-blue-500 focus:outline-none"
      onchange={(e) => { board.statusFilter = (e.target as HTMLSelectElement).value || null; updateUrl(); }}
    >
      {#each STATUS_OPTIONS as opt}
        <option value={opt.value}>{opt.label}</option>
      {/each}
    </select>
    {#if cities.length > 0}
      <select
        value={board.cityFilter ?? ''}
        class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-300 focus:border-blue-500 focus:outline-none"
        onchange={(e) => { board.cityFilter = (e.target as HTMLSelectElement).value || null; updateUrl(); }}
      >
        <option value="">Todas las ciudades</option>
        {#each cities as city}
          <option value={city}>{city}</option>
        {/each}
      </select>
    {/if}
  </div>

  <!-- Property grid -->
  <main class="flex-1 overflow-y-auto p-6">
    {#if getFiltered().length === 0}
      <div class="flex h-64 items-center justify-center text-slate-500">
        <p>No se encontraron propiedades</p>
      </div>
    {/if}
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {#each getFiltered() as property (property.id)}
        <div class="group rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm transition-all hover:border-slate-700 hover:shadow-md">
          <!-- Image placeholder -->
          <div class="mb-3 flex h-40 items-center justify-center rounded-lg bg-slate-800 border border-slate-700">
            {#if property.photos && property.photos.length > 0}
              <img src={property.photos[0]} alt={property.title} class="h-full w-full object-cover rounded-lg">
            {:else}
              <span class="text-4xl text-slate-600">&#x1F3E0;</span>
            {/if}
          </div>

          <div class="flex items-start justify-between">
            <div class="min-w-0 flex-1">
              <a href="/properties/{property.id}" class="text-base font-semibold text-white hover:text-blue-400 truncate block">{property.title}</a>
              <p class="text-sm text-slate-500">{property.city}</p>
            </div>
            <span class="ml-2 shrink-0 border px-2 py-0.5 text-xs font-medium {statusBg(property.status)} {statusColor(property.status)} rounded-md">
              {statusLabel(property.status)}
            </span>
          </div>

          <p class="mt-2 text-lg font-bold text-blue-400">{formatPrice(property.price)}</p>

          <div class="mt-3 flex items-center gap-3 text-xs text-slate-400">
            <span>&#x1F6BF; {property.bedrooms}</span>
            <span>&#x1F6C2; {property.bathrooms}</span>
            <span>&#x1F4C9; {property.area} m&sup2;</span>
          </div>

          <div class="mt-3 flex items-center justify-between border-t border-slate-800 pt-3">
            <a href="/properties/{property.id}" class="text-xs text-blue-400 hover:text-blue-300">Ver detalle</a>
            <div class="flex items-center gap-2">
              <a href="/properties/{property.id}/edit" class="text-xs text-slate-400 hover:text-white">Editar</a>
              {#if !deletingId}
                <button
                  onclick={() => { deletingId = property.id; }}
                  class="text-xs text-red-400 hover:text-red-300"
                >
                  Eliminar
                </button>
              {/if}
            </div>
          </div>

          {#if deletingId === property.id}
            <div class="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3">
              <p class="mb-2 text-xs text-red-300">Eliminar "{property.title}"?</p>
              <div class="flex gap-2">
                <button
                  onclick={() => handleDelete(property.id, property.title)}
                  class="rounded bg-red-600 px-3 py-1 text-xs text-white hover:bg-red-500"
                >
                  S&iacute; eliminar
                </button>
                <button
                  onclick={() => { deletingId = null; }}
                  class="rounded bg-slate-700 px-3 py-1 text-xs text-slate-300 hover:bg-slate-600"
                >
                  Cancelar
                </button>
              </div>
            </div>
          {/if}
        </div>
      {/each}
    </div>
  </main>
</div>
