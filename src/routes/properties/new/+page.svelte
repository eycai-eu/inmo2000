<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  type FormField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

  const { user } = $page.data;
  let form = $state({
    title: '',
    description: '',
    price: '',
    address: '',
    city: '',
    bedrooms: '',
    bathrooms: '',
    area: '',
    status: 'AVAILABLE',
    photos: '',
  });
  let errors = $state<Record<string, string>>({});
  let saving = $state(false);
  let toast = $state<{ msg: string; type: 'success' | 'error' } | null>(null);

  function showToast(msg: string, type: 'success' | 'error' = 'success') {
    toast = { msg, type };
    setTimeout(() => { toast = null; }, 4000);
  }

  function validate() {
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = 'El t&iacute;tulo es requerido';
    if (!form.price || parseFloat(form.price) <= 0) errs.price = 'Precio inv&aacute;lido';
    if (!form.address.trim()) errs.address = 'La direcci&oacute;n es requerida';
    if (!form.city.trim()) errs.city = 'La ciudad es requerida';
    if (!form.bedrooms || parseInt(form.bedrooms) < 0) errs.bedrooms = 'Habitaciones inv&aacute;lidas';
    if (!form.bathrooms || parseInt(form.bathrooms) < 0) errs.bathrooms = 'Ba&ntilde;os inv&aacute;lidos';
    if (!form.area || parseFloat(form.area) <= 0) errs.area = '&Aacute;rea inv&aacute;lida';
    return errs;
  }

  async function handleSubmit() {
    errors = {};
    const val = validate();
    if (Object.keys(val).length > 0) {
      errors = val;
      return;
    }

    saving = true;
    try {
      const res = await fetch('/properties/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          price: parseFloat(form.price),
          address: form.address.trim(),
          city: form.city.trim(),
          bedrooms: parseInt(form.bedrooms),
          bathrooms: parseInt(form.bathrooms),
          area: parseFloat(form.area),
          status: form.status,
          photos: form.photos
            ? form.photos.split(',').map((p) => p.trim()).filter(Boolean)
            : [],
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Error desconocido' }));
        throw new Error(err.detail || 'Error al crear la propiedad');
      }

      const data = await res.json();
      showToast('Propiedad creada exitosamente');
      await goto(`/properties/${data.property.id}`);
    } catch (e: any) {
      showToast(e.message || 'Error al crear la propiedad', 'error');
    } finally {
      saving = false;
    }
  }
</script>

<svelte:head>
  <title>Nueva Propiedad — Inmo2000 CRM</title>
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
          <a href="/leads" class="text-slate-400 hover:text-white">Leads</a>
        </div>
      </div>
      <div class="flex items-center gap-4">
        <span class="text-sm text-slate-400">{user.name}</span>
      </div>
    </nav>
  </header>

  <!-- Form -->
  <main class="flex-1 p-6">
    <div class="mx-auto max-w-2xl">
      <div class="mb-6 flex items-center gap-4">
        <a href="/properties" class="text-sm text-slate-400 hover:text-white">&larr; Volver a propiedades</a>
        <h1 class="text-xl font-bold">Nueva Propiedad</h1>
      </div>

      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="space-y-6">
        <!-- Info general -->
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <h2 class="mb-4 text-sm font-semibold text-slate-300">Informaci&oacute;n general</h2>
          <div class="space-y-4">
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">T&iacute;tulo *</label>
              <input
                type="text"
                bind:value={form.title}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="Ej: Casa moderna en Guadalajara"
              />
              {#if errors.title}
                <p class="mt-1 text-xs text-red-400">{errors.title}</p>
              {/if}
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Descripci&oacute;n</label>
              <textarea
                bind:value={form.description}
                rows={3}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="Descripci&oacute;n detallada de la propiedad..."
              />
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="mb-1 block text-xs font-medium text-slate-400">Estado *</label>
                <select
                  bind:value={form.status}
                  class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="AVAILABLE">Disponible</option>
                  <option value="SOLD">Vendido</option>
                  <option value="RESERVED">Reservado</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <!-- Ubicación -->
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <h2 class="mb-4 text-sm font-semibold text-slate-300">Ubicaci&oacute;n</h2>
          <div class="space-y-4">
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Direcci&oacute;n *</label>
              <input
                type="text"
                bind:value={form.address}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="Calle, n&uacute;mero, colonia..."
              />
              {#if errors.address}
                <p class="mt-1 text-xs text-red-400">{errors.address}</p>
              {/if}
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Ciudad *</label>
              <input
                type="text"
                bind:value={form.city}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="Ciudad"
              />
              {#if errors.city}
                <p class="mt-1 text-xs text-red-400">{errors.city}</p>
              {/if}
            </div>
          </div>
        </div>

        <!-- Detalles -->
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <h2 class="mb-4 text-sm font-semibold text-slate-300">Detalles</h2>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Precio (MXN) *</label>
              <input
                type="number"
                bind:value={form.price}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="2500000"
                min="0"
                step="1000"
              />
              {#if errors.price}
                <p class="mt-1 text-xs text-red-400">{errors.price}</p>
              {/if}
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">&Aacute;rea (m&sup2;) *</label>
              <input
                type="number"
                bind:value={form.area}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="150"
                min="0"
                step="0.5"
              />
              {#if errors.area}
                <p class="mt-1 text-xs text-red-400">{errors.area}</p>
              {/if}
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Habitaciones *</label>
              <input
                type="number"
                bind:value={form.bedrooms}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="3"
                min="0"
              />
              {#if errors.bedrooms}
                <p class="mt-1 text-xs text-red-400">{errors.bedrooms}</p>
              {/if}
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-slate-400">Ba&ntilde;os *</label>
              <input
                type="number"
                bind:value={form.bathrooms}
                class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="2"
                min="0"
              />
              {#if errors.bathrooms}
                <p class="mt-1 text-xs text-red-400">{errors.bathrooms}</p>
              {/if}
            </div>
          </div>
        </div>

        <!-- Fotos -->
        <div class="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <h2 class="mb-4 text-sm font-semibold text-slate-300">Fotos (URLs separadas por coma)</h2>
          <textarea
            bind:value={form.photos}
            rows={3}
            class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            placeholder="https://ejemplo.com/foto1.jpg, https://ejemplo.com/foto2.jpg"
          />
        </div>

        <!-- Submit -->
        <div class="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            class="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saving ? 'Guardando...' : 'Guardar Propiedad'}
          </button>
          <a href="/properties" class="text-sm text-slate-400 hover:text-white">Cancelar</a>
        </div>
      </form>
    </div>
  </main>
</div>
