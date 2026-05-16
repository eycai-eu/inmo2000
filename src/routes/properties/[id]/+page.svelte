<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  type Lead = {
    id: string;
    name: string;
    email?: string;
    phone: string;
    status: string;
    notes?: string;
    createdAt: Date;
  };

  type Prop = {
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
    leads: Lead[];
    createdAt: Date;
    updatedAt: Date;
  };

  const { property: prop, user, notFound, forbidden } = $page.data;
  let pageTitle = prop?.title ?? 'Propiedad';
  if (notFound) pageTitle = 'Propiedad no encontrada';
  else if (forbidden) pageTitle = 'Acceso denegado';
  else pageTitle = prop.title;

  function statusLabel(status: string) {
    return { AVAILABLE: 'Disponible', SOLD: 'Vendido', RESERVED: 'Reservado' }[status] || status;
  }

  function statusBg(status: string) {
    const colors: Record<string, string> = {
      AVAILABLE: 'bg-green-500/15 border-green-500/40',
      SOLD: 'bg-red-500/15 border-red-500/40',
      RESERVED: 'bg-yellow-500/15 border-yellow-500/40',
    };
    return colors[status] || 'bg-slate-500/15 border-slate-500/40';
  }

  function statusColor(status: string) {
    const colors: Record<string, string> = {
      AVAILABLE: 'text-green-400',
      SOLD: 'text-red-400',
      RESERVED: 'text-yellow-400',
    };
    return colors[status] || 'text-slate-400';
  }

  function formatPrice(price: number) {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(price);
  }

  function formatDate(d: Date) {
    return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function formatDateTime(d: Date) {
    return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
</script>

<svelte:head>
  <title>{pageTitle} — Inmo2000 CRM</title>
</svelte:head>

{#if notFound}
  <div class="flex min-h-screen items-center justify-center bg-slate-950 text-white">
    <div class="text-center">
      <p class="text-6xl">&times;</p>
      <h1 class="mt-4 text-xl font-bold">Propiedad no encontrada</h1>
      <a href="/properties" class="mt-4 block text-sm text-blue-400 hover:text-blue-300">Volver al inventario</a>
    </div>
  </div>
{:else if forbidden}
  <div class="flex min-h-screen items-center justify-center bg-slate-950 text-white">
    <div class="text-center">
      <p class="text-6xl">&#x1F512;</p>
      <h1 class="mt-4 text-xl font-bold">No tienes permiso para ver esta propiedad</h1>
      <a href="/properties" class="mt-4 block text-sm text-blue-400 hover:text-blue-300">Volver al inventario</a>
    </div>
  </div>
{:else}

<div class="flex min-h-screen flex-col bg-slate-950 text-white">
  <!-- Header -->
  <header class="border-b border-slate-800 bg-slate-900 px-6 py-3">
    <nav class="flex items-center justify-between">
      <div class="flex items-center gap-6">
        <a href="/" class="text-lg font-bold text-white">Inmo2000</a>
        <div class="flex gap-4 text-sm">
          <a href="/pipeline" class="text-slate-400 hover:text-white">Pipeline</a>
          <a href="/properties" class="text-white font-semibold">Propiedades</a>
        </div>
      </div>
      <div class="flex items-center gap-4">
        <span class="text-sm text-slate-400">{user.name}</span>
      </div>
    </nav>
  </header>

  <main class="flex-1 p-6">
    <div class="mx-auto max-w-5xl">
      <!-- Breadcrumb -->
      <div class="mb-6 flex items-center gap-4">
        <a href="/properties" class="text-sm text-slate-400 hover:text-white">&larr; Volver al inventario</a>
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <!-- Left: Main info -->
        <div class="space-y-6 lg:col-span-2">
          <!-- Title + status -->
          <div class="flex items-start justify-between">
            <div>
              <h1 class="text-2xl font-bold">{prop.title}</h1>
              <p class="mt-1 text-slate-400">{prop.address}, {prop.city}</p>
            </div>
            <span class="shrink-0 border px-3 py-1 text-sm font-medium {statusBg(prop.status)} {statusColor(prop.status)} rounded-md">
              {statusLabel(prop.status)}
            </span>
          </div>

          <!-- Price -->
          <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
            <p class="text-xs text-slate-400">Precio</p>
            <p class="text-3xl font-bold text-blue-400">{formatPrice(prop.price)}</p>
          </div>

          <!-- Details grid -->
          <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
            <h2 class="mb-4 text-sm font-semibold text-slate-300">Detalles de la propiedad</h2>
            <div class="grid grid-cols-3 gap-4">
              <div class="text-center">
                <p class="text-2xl font-bold text-white">&#x1F6BF; {prop.bedrooms}</p>
                <p class="text-xs text-slate-500">Habitaciones</p>
              </div>
              <div class="text-center">
                <p class="text-2xl font-bold text-white">&#x1F6C2; {prop.bathrooms}</p>
                <p class="text-xs text-slate-500">Baños</p>
              </div>
              <div class="text-center">
                <p class="text-2xl font-bold text-white">&#x1F4C9; {prop.area} m&sup2;</p>
                <p class="text-xs text-slate-500">Área total</p>
              </div>
            </div>
          </div>

          <!-- Description -->
          {#if prop.description}
            <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
              <h2 class="mb-3 text-sm font-semibold text-slate-300">Descripción</h2>
              <p class="text-sm text-slate-300 leading-relaxed">{prop.description}</p>
            </div>
          {/if}

          <!-- Photo gallery -->
          {#if prop.photos && prop.photos.length > 0}
            <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
              <h2 class="mb-3 text-sm font-semibold text-slate-300">Galería</h2>
              <div class="grid grid-cols-2 gap-3">
                {#each prop.photos as photo}
                  <img src={photo} alt={prop.title} class="h-40 w-full rounded-lg object-cover border border-slate-700" />
                {/each}
              </div>
            </div>
          {/if}
        </div>

        <!-- Right: Sidebar -->
        <div class="space-y-6">
          <!-- Meta -->
          <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
            <h2 class="mb-3 text-sm font-semibold text-slate-300">Información</h2>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-slate-400">Creada</span>
                <span class="text-white">{formatDate(prop.createdAt)}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-400">Actualizada</span>
                <span class="text-white">{formatDate(prop.updatedAt)}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-400">Agente</span>
                <span class="text-white">{prop.user?.name ?? 'N/A'}</span>
              </div>
            </div>
          </div>

          <!-- Actions -->
          <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
            <h2 class="mb-3 text-sm font-semibold text-slate-300">Acciones</h2>
            <div class="space-y-2">
              <a href="/properties/{prop.id}/edit" class="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500">
                &#x1F4DD; Editar propiedad
              </a>
              <button
                onclick={async () => {
                  if (!confirm(`Eliminar "${prop.title}"?`)) return;
                  const res = await fetch(`/properties/list?id=${prop.id}`, { method: 'DELETE' });
                  if (res.ok) { await goto('/properties'); }
                }}
                class="flex w-full items-center justify-center gap-2 rounded-lg border border-red-500/40 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10"
              >
                &#x1F5D1; Eliminar propiedad
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Leads -->
      <div class="mt-6 rounded-xl border border-slate-800 bg-slate-900/80 p-5">
        <h2 class="mb-4 text-sm font-semibold text-slate-300">Leads asociados ({prop.leads.length})</h2>
        {#if prop.leads.length === 0}
          <p class="text-sm text-slate-500">No hay leads asociados a esta propiedad.</p>
        {/if}
        <div class="space-y-3">
          {#each prop.leads as lead}
            <div class="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-800/50 p-3">
              <div>
                <p class="text-sm font-medium text-white">{lead.name}</p>
                <p class="text-xs text-slate-500">{lead.phone}</p>
                {#if lead.email}
                  <p class="text-xs text-slate-500">{lead.email}</p>
                {/if}
                {#if lead.notes}
                  <p class="mt-1 text-xs text-slate-400">{lead.notes}</p>
                {/if}
              </div>
              <div class="flex items-center gap-3">
                <span class="text-xs text-slate-400">{formatDateTime(lead.createdAt)}</span>
              </div>
            </div>
          {/each}
        </div>
      </div>
    </div>
  </main>
</div>
{/if}
