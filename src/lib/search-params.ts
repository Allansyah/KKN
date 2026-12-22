/** Query string halaman (?q=...&page=2) dalam bentuk datar, untuk filter dan paginasi. */
export type Filter = Record<string, string | undefined>
/** Bentuk `searchParams` yang diterima page.tsx di Next.js 16 (berupa Promise). */
export type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Ambil nilai pertama tiap parameter: `?a=1&a=2` menjadi `{ a: "1" }`. */
export async function flat(sp: SearchParams): Promise<Filter> {
  return Object.fromEntries(Object.entries(await sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]))
}

/** Nomor halaman yang aman: bilangan bulat 1 sampai 10.000. */
export const pageNo = (f: Filter) => Math.min(Math.max(1, Math.trunc(Number(f.page)) || 1), 10_000)
