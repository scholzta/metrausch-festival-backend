import { LocationType } from '../../generated/prisma/enums.ts'

export interface LocationInfo {
  location: LocationType
  name: string
  description: string
  /** Rough size of the crowd it holds. */
  capacity: number | null
}

export const locations: LocationInfo[] = [
  {
    location: LocationType.MAIN_STAGE,
    name: 'Main Stage',
    description:
      'Die große Open Air Bühne.',
    capacity: 8000,
  },
  {
    location: LocationType.WELLNESS,
    name: 'Wellness Area',
    description:
      'Ein Bereich, der zum Entspannen einlädt.',
    capacity: null,
  },
  {
    location: LocationType.TAVERN,
    name: 'Tavern',
    description:
      'Eine mittelalterliche Taverne, perfekt geeignet, um zwischen den Konzerten in Ruhe ein Bier zu trinken, oder beim Pubquiz mitzumachen.',
    capacity: 400,
  },
]
