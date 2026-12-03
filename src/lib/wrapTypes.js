/* Боолтын төрөл — баглааны үнэд нэмэгдэнэ */
export const WRAP_TYPES = [
  { id: 'simple', name: 'Энгийн боолт', desc: 'Цэвэрхэн, энгийн боолт', price: 5000 },
  { id: 'fancy', name: 'Гоёлын боолт', desc: 'Олон давхар, гоёмсог боолт', price: 20000 },
]

export function findWrapType(id) {
  return WRAP_TYPES.find((t) => t.id === id)
}

export function wrapTypePrice(id) {
  return findWrapType(id)?.price || 0
}
