/* QPay-аар дамжуулан төлж болох банк, хэтэвчний аппууд.
   Жагсаалт: https://qpay.mn/q, лого: public/pay */
const APPS = [
  ['khanbank', 'Хаан банк'],
  ['socialpay', 'SocialPay (Голомт банк)'],
  ['tdb', 'Худалдаа хөгжлийн банк'],
  ['statebank', 'Төрийн банк'],
  ['xacbank', 'ХасБанк'],
  ['mbank', 'М банк'],
  ['capitron', 'Капитрон банк'],
  ['bogd', 'Богд банк'],
  ['sono', 'Sono'],
  ['toki', 'Toki'],
  ['monpay', 'Monpay'],
  ['hipay', 'Hipay'],
]

/* Meta Business Verification: хуулийн нэр сайт дээр харагдах ёстой.
   tools/prerender-seo.mjs-ийн FOOT-тай ижил текст. */
export default function LegalFooter() {
  return (
    <footer className="border-t border-gold-light/60 bg-cream px-4 pt-8 pb-24 sm:pb-8 text-center">
      <div className="flex items-center justify-center gap-3">
        <img src="/pay/qpay.svg" alt="QPay" width="70" height="28" loading="lazy" />
        <p className="font-cormorant text-lg text-ink/75">Банк, хэтэвчний аппаараа төлнө</p>
      </div>
      <ul className="mt-4 mx-auto grid grid-cols-4 md:flex gap-3 w-max">
        {APPS.map(([id, name]) => (
          <li key={id} className="w-11 h-11 rounded-xl overflow-hidden bg-white border border-gold-light/80">
            <img src={`/pay/${id}.webp`} alt={name} title={name} width="44" height="44" loading="lazy"
              className="w-full h-full object-cover" />
          </li>
        ))}
      </ul>
      <p className="mt-6 text-xs text-stone-500">
        © Tsetsegly · Хуулийн нэр / Legal name: Цэрэн Анхбаяр (Tseren Ankhbayar)
      </p>
    </footer>
  )
}
