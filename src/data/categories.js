export const categories = [
  { id: 'all', label: 'All Places' },
  { id: 'academic', label: 'Academic Blocks' },
  { id: 'entrances', label: 'Entrances' },
  { id: 'sports', label: 'Sports' },
  { id: 'food', label: 'Food' },
  { id: 'parking', label: 'Parking' },
  { id: 'facilities', label: 'Campus Facilities' },
]

export function categoryLabel(categoryId) {
  return categories.find((category) => category.id === categoryId)?.label ?? 'Campus Place'
}
