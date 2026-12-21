/* Бэлэн баглааг захиалгын алхам руу дамжуулах router state.
   Баглаа өөрийн тогтсон үнээр зарагдана (preset хоосон байж болно). */
export function readyOrderState(b) {
  return {
    preset: b.preset,
    ready: {
      id: b._id || b.id || '',
      slug: b.slug || '',
      name: b.name,
      contents: b.contents || '',
      price: Number(b.price) || 0,
      image: b.image || '',
    },
    startStep: 3,
  }
}
