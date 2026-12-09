import {
  Building2,
  Car,
  Compass,
  DoorOpen,
  MapPin,
  Trees,
  Trophy,
  Utensils,
} from 'lucide-react'

const ICONS = {
  all: Compass,
  academic: Building2,
  entrances: DoorOpen,
  sports: Trophy,
  food: Utensils,
  parking: Car,
  facilities: Trees,
}

export default function CategoryIcon({ categoryId, size = 16, ...props }) {
  const Icon = ICONS[categoryId] ?? MapPin
  return <Icon size={size} {...props} />
}
