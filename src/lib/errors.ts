/** Kesalahan yang pesannya aman ditampilkan ke pengguna. */
export class UserError extends Error {}
/** Data sudah diubah pihak lain sejak terakhir dimuat. */
export class ConflictError extends Error {}
