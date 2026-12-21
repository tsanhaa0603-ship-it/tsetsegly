import { Link } from 'react-router-dom'
import PageHead from '../components/PageHead'

const VALUES = [
  { title: 'Гар хийц', desc: 'Цэцэг бүрийг гар аргаар, таны захиалгаар бүтээнэ' },
  { title: 'Мэдрэмжтэй', desc: 'Таны түүхийг цэцгийн баглаагаар илэрхийлнэ' },
  { title: 'NFC технологи', desc: 'Баглаанд NFC chip суулгаж мэндчилгээ, дуу, зураг хавсаргах боломжтой' },
]

const STATS = [
  { value: '58+', label: 'цэцгийн зүйл' },
  { value: '15+', label: 'ангилал' },
  { value: '100%', label: 'гар хийц' },
  { value: 'NFC', label: 'технологитой' },
]

export default function About() {
  return (
    <div className="bg-cream">
      <PageHead title="Бидний тухай">
        Tsetsegly бол Улаанбаатар хотод үйл ажиллагаа явуулдаг made-to-order
        цэцгийн дэлгүүр. Бид таны мэдрэмж, өнгө, түүхийг цэцгээр илэрхийлнэ.
      </PageHead>

      {/* Values */}
      <section className="px-6 py-12">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-playfair italic text-3xl text-ink text-center mb-10">
            Бидний үнэт зүйлс
          </h2>
          <dl className="grid md:grid-cols-3 gap-8 md:gap-0 md:divide-x divide-gold-mid/40">
            {VALUES.map((v) => (
              <div key={v.title} className="text-center md:px-8">
                <dt className="font-playfair text-2xl text-ink mb-2">{v.title}</dt>
                <dd className="font-cormorant text-lg text-ink/75 leading-relaxed">{v.desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Бидний онцлог — 2 багана */}
      <section className="px-6 py-12">
        <div className="max-w-6xl mx-auto rounded-2xl overflow-hidden grid md:grid-cols-2 bg-forest">
          <img src="/hero/roses-mobile.webp" alt="Улаан, ягаан сарнайн баглаа" loading="lazy" className="w-full h-72 md:h-full object-cover md:row-span-2" />
          <div className="p-8 md:p-10 flex flex-col justify-center">
            <h2 className="font-playfair italic text-3xl md:text-4xl text-cream mb-5">Бидний онцлог</h2>
            <p className="font-cormorant text-xl text-cream/90 leading-relaxed">
              Бид 2024 оноос хойш Улаанбаатарт үйл ажиллагаагаа явуулж байна.
              Made-to-order гэдэг нь таны захиалгыг хүлээн авсны дараа л цэцгийг
              бэлтгэнэ гэсэн үг. 15 гаруй төрлийн, 58 зүйлийн цэцэгтэй.
            </p>
          </div>
          <div className="px-8 pb-8 md:px-10 md:pb-10 grid grid-cols-2 gap-x-6 gap-y-5">
            {STATS.map((s) => (
              <div key={s.label} className="border-t border-gold-mid/50 pt-3">
                <p className="font-playfair text-3xl text-gold-mid leading-none">{s.value}</p>
                <p className="font-cormorant text-base text-cream/85 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-16 text-center">
        <p className="font-cormorant text-xl text-ink/75 mb-6">
          Өөрийн гараар онцгой баглаа бүтээхэд бэлэн үү?
        </p>
        <Link
          to="/build"
          className="btn btn-gold"
        >
          Баглаа бүтээх
        </Link>
      </section>
    </div>
  )
}
