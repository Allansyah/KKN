/** Pembuka halaman dalam: bidang navy, judul besar, lalu alat pencarinya. */
export function PageHead({ title, text, children }: { title: string; text?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="field">
      <div className="wadah py-12 lg:pt-20 lg:pb-14">
        <h1 className="text-display font-extrabold">{title}</h1>
        {text && <p className="mt-5 max-w-[46ch] text-lead text-di-navy">{text}</p>}
        {children}
      </div>
    </div>
  )
}
