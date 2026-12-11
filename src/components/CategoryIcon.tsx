import {
  Briefcase,
  Car,
  Coffee,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  MoreHorizontal,
  Plane,
  ShoppingBag,
  Utensils,
  Zap,
} from 'lucide-react'
import type { IconName } from '../types/transaction'

interface CategoryIconProps {
  icon: IconName
  className?: string
}

export function CategoryIcon({
  icon,
  className = 'h-5 w-5',
}: CategoryIconProps) {
  switch (icon) {
    case 'utensils':
      return <Utensils className={className} />
    case 'home':
      return <Home className={className} />
    case 'car':
      return <Car className={className} />
    case 'shopping-bag':
      return <ShoppingBag className={className} />
    case 'film':
      return <Film className={className} />
    case 'heart-pulse':
      return <HeartPulse className={className} />
    case 'briefcase':
      return <Briefcase className={className} />
    case 'laptop':
      return <Laptop className={className} />
    case 'coffee':
      return <Coffee className={className} />
    case 'zap':
      return <Zap className={className} />
    case 'graduation-cap':
      return <GraduationCap className={className} />
    case 'plane':
      return <Plane className={className} />
    case 'gift':
      return <Gift className={className} />
    default:
      return <MoreHorizontal className={className} />
  }
}
