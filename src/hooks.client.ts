export async function handleError({ error }: { error: unknown }) {
  console.error('Client error:', error);
  return { message: 'Ocurri\'o un error' };
}
