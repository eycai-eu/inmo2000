<script lang="ts">
  import { page } from '$app/stores';
  const form = $page.data.form;
</script>

<svelte:head>
  <title>Iniciar sesión — Inmo2000 CRM</title>
</svelte:head>

<main class="flex min-h-screen items-center justify-center bg-slate-950 px-4">
  <form method="POST" class="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
    <h1 class="mb-1 text-2xl font-bold text-white">Iniciar sesión</h1>
    <p class="mb-6 text-sm text-slate-400">Accede a tu panel de control inmobiliario.</p>

    {#if form?.error}
      <p class="mb-4 rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-300">{form.error}</p>
    {/if}

    <div class="mb-4">
      <label for="email" class="mb-1 block text-sm font-medium text-slate-300">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        required
        value={form?.email ?? ''}
        placeholder="tu@inmo2000.com"
        class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
    </div>

    <div class="mb-6">
      <label for="password" class="mb-1 block text-sm font-medium text-slate-300">Contraseña</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        placeholder="Tu contraseña"
        class="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
    </div>

    <button
      type="submit"
      class="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-900"
    >
      Entrar
    </button>

    <p class="mt-4 text-center text-sm text-slate-400">
      ¿No tienes cuenta?
      <a href="/auth/register" class="text-blue-400 hover:text-blue-300">Regístrate</a>
    </p>
  </form>
</main>
