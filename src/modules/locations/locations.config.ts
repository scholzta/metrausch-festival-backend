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
    location: LocationType.WELLNESS,
    name: 'Wellness Area',
    description:
      'An area to relax and have a good time.',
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
