<script lang="ts">
  import { page } from '$app/stores';
  const { user } = $page.data;
</script>

<svelte:head>
  <title>Inmo2000 CRM — Bienes Raíces</title>
</svelte:head>

{#if user}
  <div class="flex min-h-screen flex-col">
    <header class="border-b border-slate-800 bg-slate-900 px-6 py-3">
      <nav class="flex items-center justify-between">
        <div class="flex items-center gap-6">
          <a href="/" class="text-lg font-bold text-white">Inmo2000</a>
          <div class="flex gap-4 text-sm">
            <a href="/pipeline" class="text-slate-300 hover:text-white">Pipeline</a>
            <a href="/properties" class="text-slate-300 hover:text-white">Propiedades</a>
            <a href="/leads" class="text-slate-300 hover:text-white">Leads</a>
          </div>
        </div>
        <div class="flex items-center gap-4">
          <span class="text-sm text-slate-400">Hola, {user.name}</span>
          <form method="POST" action="/auth/logout">
            <button type="submit" class="rounded-lg px-3 py-1.5 text-sm text-slate-400 hover:bg-slate-800 hover:text-white">
              Cerrar sesión
            </button>
          </form>
        </div>
      </nav>
    </header>
    <main class="flex-1 p-8">
      <div class="mx-auto max-w-4xl">
        <h1 class="text-2xl font-bold text-white">Panel de control</h1>
        <p class="mt-2 text-sm text-slate-400">Tu CRM inmobiliario está listo. Aun no hay contenido, pero la estructura está en su lugar.</p>
      </div>
    </main>
  </div>
{:else}
  <main class="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
    <h1 class="text-4xl font-bold tracking-tight sm:text-6xl">Inmo2000</h1>
    <p class="text-lg text-muted-foreground">CRM inmobiliario + Meta Ads Lead Ads</p>
    <div class="flex gap-4">
      <a href="/auth/login" class="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500">
        Iniciar sesión
      </a>
      <a href="/auth/register" class="rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700">
        Registrarse
      </a>
    </div>
  </main>
{/if}
