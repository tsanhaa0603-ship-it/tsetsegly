/* Утсан дээр доод ирмэгт наалдана: урт жагсаалтын төгсгөл хүртэл гүйлгэхгүй.
   Баруун талын зай нь чат товчинд зориулагдсан. */
export default function WizardNav({ onNext, onPrev, nextDisabled, nextLabel = 'Үргэлжлүүлэх' }) {
  return (
    <div className="sticky bottom-0 z-30 -mx-4 mt-8 pl-4 pr-[88px] py-3 flex items-center gap-2 bg-cream/95 border-t border-gold-light sm:static sm:mx-0 sm:p-0 sm:justify-between sm:bg-transparent sm:border-0">
      {onPrev ? <button type="button" onClick={onPrev} className="btn-quiet shrink-0">Буцах</button> : <span className="hidden sm:block" />}
      <button type="button" onClick={onNext} disabled={nextDisabled} className="btn btn-gold w-full sm:w-auto">
        {nextLabel}
      </button>
    </div>
  )
}
