/** Turns a name into a URL-friendly slug. */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/**
 * A slug that is not taken yet, by adding a number to the end.
 */
export async function uniqueSlug(
  value: string,
  isTaken: (slug: string) => Promise<boolean>,
): Promise<string> {
  const base = slugify(value) || 'unnamed'

  if (!(await isTaken(base))) return base

  for (let suffix = 2; suffix < 1000; suffix++) {
    const candidate = `${base}-${suffix}`
    if (!(await isTaken(candidate))) return candidate
  }

  return `${base}-${Date.now()}`
}
