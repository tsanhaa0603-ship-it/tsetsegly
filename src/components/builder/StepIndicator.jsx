const LABELS = ['Цэцэг', 'Боолт', 'Туузаа', 'Хүргэлт', 'Захиалга']

/* Дууссан алхам руугаа дарж буцаж болно (firstStep-ээс өмнөх рүү болохгүй) */
export default function StepIndicator({ current, total, onStep, firstStep = 1 }) {
  return (
    <ol className="grid grid-cols-5 max-w-xl mx-auto">
      {Array.from({ length: total }, (_, i) => {
        const num = i + 1
        const done = num < current
        const active = num === current
        const canGo = done && onStep && num >= firstStep
        const Tag = canGo ? 'button' : 'div'

        return (
          <li key={num} aria-current={active ? 'step' : undefined} className="relative">
            {i > 0 && (
              <span aria-hidden="true"
                className={`absolute top-[18px] right-1/2 w-full h-px transition-colors duration-500 ${num <= current ? 'bg-gold-mid' : 'bg-gold-mid/30'}`} />
            )}
            <Tag
              {...(canGo ? { type: 'button', onClick: () => onStep(num) } : {})}
              className="group relative w-full flex flex-col items-center gap-1.5 rounded-xl"
            >
              <span
                className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center font-cormorant text-base font-semibold transition-colors duration-300 ${
                  done ? 'bg-gold-dark text-cream' : active ? 'bg-gold-mid text-ink ring-4 ring-gold-light' : 'bg-cream text-ink/65 border border-gold-mid/50'
                } ${canGo ? 'group-hover:bg-ink' : ''}`}
              >
                {done ? '✓' : num}
              </span>
              <span className={`font-cormorant text-xs sm:text-base ${active ? 'text-ink font-semibold' : 'text-ink/65'}`}>
                {LABELS[i]}
              </span>
            </Tag>
          </li>
        )
      })}
    </ol>
  )
}
