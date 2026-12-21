/* Дотор хуудсуудын гарчиг: бүх хуудсанд ижил */
export default function PageHead({ title, children }) {
  return (
    <section className="pt-28 pb-10 px-6 text-center">
      <h1 className="font-playfair italic text-[2.5rem] leading-tight md:text-6xl text-ink">{title}</h1>
      <div className="w-16 h-px mx-auto my-5"
        style={{ background: 'linear-gradient(90deg, transparent, #C9A961, transparent)' }} />
      {children && <div className="font-cormorant text-xl text-ink/80 leading-relaxed max-w-xl mx-auto">{children}</div>}
    </section>
  )
}
