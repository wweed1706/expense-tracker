import {
  Briefcase,
  Car,
  Film,
  HeartPulse,
  Home,
  Laptop,
  MoreHorizontal,
  ShoppingBag,
  Utensils,
} from 'lucide-react'
import type { CategoryId } from '../types/transaction'

interface CategoryIconProps {
  category: CategoryId
  className?: string
}

export function CategoryIcon({
  category,
  className = 'h-5 w-5',
}: CategoryIconProps) {
  switch (category) {
    case 'food':
      return <Utensils className={className} />
    case 'housing':
      return <Home className={className} />
    case 'transport':
      return <Car className={className} />
    case 'shopping':
      return <ShoppingBag className={className} />
    case 'entertainment':
      return <Film className={className} />
    case 'health':
      return <HeartPulse className={className} />
    case 'salary':
      return <Briefcase className={className} />
    case 'freelance':
      return <Laptop className={className} />
    default:
      return <MoreHorizontal className={className} />
  }
}
