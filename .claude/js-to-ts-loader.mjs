import { access } from 'node:fs/promises';

export async function resolve(specifier, context, nextResolve) {
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && specifier.endsWith('.js') && context.parentURL) {
    const tsUrl = new URL(specifier.replace(/\.js$/, '.ts'), context.parentURL).href;
    try {
      await access(new URL(tsUrl));
      return nextResolve(tsUrl, context);
    } catch {
      // Fall through to the normal resolver.
    }
  }
  return nextResolve(specifier, context);
}
