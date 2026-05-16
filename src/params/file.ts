import type { ParamMatcher } from '@sveltejs/kit';

export const match: ParamMatcher = (file) => {
  return file.endsWith('.webp') || file.endsWith('.jpg') || file.endsWith('.png');
};
