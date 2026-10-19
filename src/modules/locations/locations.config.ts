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
      'The open-air stage in the clearing. Two thousand voices, one night sky, and the loudest thing in the wood.',
    capacity: 8000,
  },
  {
    location: LocationType.ACTIVITY_AREA_1,
    name: 'Activity Area I',
    description:
      'The second stage, tucked between the pines. Smaller, closer, and quicker on its feet.',
    capacity: 2500,
  },
  {
    location: LocationType.CAMPGROUND,
    name: 'Campground',
    description:
      'Where the tents go and the fire never goes out. Workshops, food and the campfire sessions.',
    capacity: null,
  },
  {
    location: LocationType.TAVERN,
    name: 'Tavern',
    description:
      'A timber hall with a long bar, warm walls, and the kind of conversations that only happen after midnight.',
    capacity: 400,
  },
]
