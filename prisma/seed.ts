import 'dotenv/config'

import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client.ts'
import { LocationType, Role } from '../src/generated/prisma/enums.ts'
import { hashPassword } from '../src/modules/auth/password.ts'

const adapter = new PrismaPg({
  connectionString:
    process.env.DATABASE_URL ??
    'postgresql://metrausch_user:metrausch_password@localhost:5432/metrausch_db?schema=public',
})

const prisma = new PrismaClient({ adapter })

/**
 * Festival edition 2027 runs Thursday to Saturday, ending in the small
 * hours of Sunday 30 May — which is why the site lists 27–30 May.
 */
const DAYS = {
  thursday: new Date('2027-05-27T00:00:00.000Z'),
  friday: new Date('2027-05-28T00:00:00.000Z'),
  saturday: new Date('2027-05-29T00:00:00.000Z'),
}

function at(day: Date, hour: number, minute = 0) {
  const date = new Date(day)
  date.setUTCHours(hour, minute, 0, 0)
  return date
}

const BANDS = [
  {
    key: 'rezeb',
    name: 'Rezeb',
    genre: 'Techno',
    description:
      'Hard, hypnotic techno from Montreal. A relentless live set built around analog drones and rolling kicks.',
    spotifyUrl: 'https://open.spotify.com/',
    bandcampUrl: 'https://bandcamp.com/',
  },
  {
    key: 'len-faki',
    name: 'LEN FAKI',
    genre: 'Techno',
    description:
      'One of the most defining voices of the Berlin techno scene, known for relentless, muscular live sets.',
    spotifyUrl: 'https://open.spotify.com/',
  },
  {
    key: 'dixon',
    name: 'Dixon',
    genre: 'House',
    description:
      'German house icon and co-founder of Innervisions. Warm, emotive and endlessly danceable.',
    spotifyUrl: 'https://open.spotify.com/',
  },
  {
    key: 'shl',
    name: 'SHL',
    genre: 'Techno',
    description:
      'Stockholm duo blending raw, direct techno with a deep understanding of the dancefloor.',
    spotifyUrl: 'https://open.spotify.com/',
  },
  {
    key: 'marcel-dettmann',
    name: 'Marcel Dettmann',
    genre: 'Techno',
    description:
      'A cornerstone of the German techno scene, Marcel Dettmann delivers unadorned, functional techno.',
    spotifyUrl: 'https://open.spotify.com/',
  },
  {
    key: 'anetha',
    name: 'ANETHA',
    genre: 'Hard Techno',
    description:
      'Brussels hard techno specialist with an uncompromising, high-energy live set.',
    spotifyUrl: 'https://open.spotify.com/',
    bandcampUrl: 'https://bandcamp.com/',
  },
  {
    key: 'cassy',
    name: 'Cassy',
    genre: 'Techno',
    description:
      'Berlin-based selector and producer known for razor-sharp, acid-laced techno.',
    spotifyUrl: 'https://open.spotify.com/',
  },
  {
    key: 'sama-abdulhadi',
    name: 'Sama Abdulhadi',
    genre: 'Techno',
    description:
      'Palestinian-German producer whose performances fuse hard techno with traditional, emotive melodies.',
    spotifyUrl: 'https://open.spotify.com/',
  },
  {
    key: 'richard-dowall',
    name: 'Richard Dowall',
    genre: 'Hardgroove',
    description:
      'Dub techno, EBM and hard groove in one package. A relentless force behind the decks.',
    spotifyUrl: 'https://open.spotify.com/',
  },
  {
    key: 'facade',
    name: 'FACADE',
    genre: 'Hard Techno',
    description:
      'Raw, fast and uncompromising techno from the heart of the Ruhr area.',
    spotifyUrl: 'https://open.spotify.com/',
  },
  {
    key: 'techno-amnezia',
    name: 'Techno Amnezia',
    genre: 'Techno',
    description:
      'Italian duo and self-proclaimed leaders of the no-rave movement, known for long, hypnotic sets.',
    spotifyUrl: 'https://open.spotify.com/',
  },
  {
    key: 'nene-h',
    name: 'Nene H',
    genre: 'House',
    description:
      'Hamburg DJ and producer blending house, disco and funk with a laid-back but precise touch.',
    spotifyUrl: 'https://open.spotify.com/',
  },
]

const ACTIVITIES = [
  {
    key: 'yoga',
    title: 'Sunrise Yoga',
    category: 'Wellness',
    description:
      'Start the day on the main lawn with a 60-minute open-air yoga session.',
  },
  {
    key: 'food-market',
    title: 'Food Market',
    category: 'Food',
    description:
      'Local street food stalls, vegan options and local craft beer from noon until late.',
  },
  {
    key: 'merch-signing',
    title: 'Merch Signing',
    category: 'Meet & Greet',
    description:
      'Meet the artists at the merch booth and get your records signed.',
  },
  {
    key: 'workshop',
    title: 'Studio Workshop',
    category: 'Workshop',
    description:
      'A hands-on production workshop on the sound of the main stage. Limited capacity.',
  },
  {
    key: 'campfire',
    title: 'Campfire Sessions',
    category: 'Music',
    description:
      'Unplugged sets around the campfire in the campsite until the early hours.',
  },
]

const MERCH = [
  {
    name: 'Metrausch Festival T-Shirt',
    description:
      'Heavyweight 220gsm cotton tee with the 2027 festival artwork.',
    priceCents: 3500,
    availableSizes: ['S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    name: 'Metrausch Festival Hoodie',
    description:
      'Oversized hoodie with embroidered festival logo on the chest.',
    priceCents: 7500,
    availableSizes: ['S', 'M', 'L', 'XL'],
  },
  {
    name: 'Festival Cap',
    description: 'Six-panel cap with embroidered logo. One size fits most.',
    priceCents: 2500,
    availableSizes: ['One Size'],
  },
  {
    name: 'Metrausch Tote Bag',
    description: 'Heavy canvas tote for the festival grounds and beyond.',
    priceCents: 1800,
    availableSizes: ['One Size'],
  },
  {
    name: 'Limited Vinyl Poster',
    description: 'Numbered A1 print of the 2027 poster artwork.',
    priceCents: 4000,
    availableSizes: ['A1'],
  },
]

/** [bandKey, day, startHour, lengthMinutes, location] */
const BAND_SLOTS: Array<
  [string, keyof typeof DAYS, number, number, LocationType]
> = [
  ['shl', 'thursday', 20, 90, LocationType.MAIN_STAGE],
  ['rezeb', 'thursday', 22, 120, LocationType.ACTIVITY_AREA_1],
  ['marcel-dettmann', 'friday', 0, 120, LocationType.MAIN_STAGE],
  ['techno-amnezia', 'friday', 19, 120, LocationType.ACTIVITY_AREA_1],
  ['cassy', 'friday', 22, 120, LocationType.ACTIVITY_AREA_1],
  ['dixon', 'friday', 23, 120, LocationType.MAIN_STAGE],
  ['nene-h', 'saturday', 0, 90, LocationType.MAIN_STAGE],
  ['anetha', 'saturday', 1, 90, LocationType.ACTIVITY_AREA_1],
  ['sama-abdulhadi', 'saturday', 21, 90, LocationType.MAIN_STAGE],
  ['facade', 'saturday', 23, 120, LocationType.MAIN_STAGE],
  ['richard-dowall', 'saturday', 1, 120, LocationType.ACTIVITY_AREA_1],
  ['len-faki', 'saturday', 23, 120, LocationType.ACTIVITY_AREA_1],
]

/** [activityKey, day, startHour, lengthMinutes, location] */
const ACTIVITY_SLOTS: Array<
  [string, keyof typeof DAYS, number, number, LocationType]
> = [
  ['yoga', 'thursday', 11, 60, LocationType.ACTIVITY_AREA_1],
  ['food-market', 'thursday', 12, 480, LocationType.CAMPGROUND],
  ['workshop', 'friday', 15, 120, LocationType.CAMPGROUND],
  ['campfire', 'friday', 23, 240, LocationType.CAMPGROUND],
  ['merch-signing', 'saturday', 16, 120, LocationType.TAVERN],
  ['food-market', 'saturday', 12, 480, LocationType.CAMPGROUND],
]

/**
 * One account of each role, so the role gates can be tried out. The
 * password is the same for all three; it is a demo account, not a secret.
 */
const SEED_PASSWORD = 'metrausch2027'

const SEED_USERS = [
  {
    email: 'admin@metrausch.de',
    fullName: 'Tjark',
    role: Role.ADMIN,
  },
  {
    email: 'moderator@metrausch.de',
    fullName: 'Ilva Moderator',
    role: Role.MODERATOR,
  },
  {
    email: 'guest@metrausch.de',
    fullName: 'Guest Guestson',
    role: Role.USER,
  },
]

/**
 * The kinds of ticket on offer. The days are counted from Thursday:
 * 0 is Thursday, 1 Friday, 2 Saturday, 3 Sunday.
 */
const TICKET_KINDS = [
  {
    slug: 'supporter',
    name: 'Supporter',
    description:
      'A ticket that supports the festival, without a day of your own.',
    priceCents: 4900,
    validDays: [],
  },
  {
    slug: 'day-pass-thursday',
    name: 'Day Pass \u2014 Thursday',
    description: 'One day, Thursday, from the gates opening.',
    priceCents: 4900,
    validDays: [0],
  },
  {
    slug: 'day-pass-friday',
    name: 'Day Pass \u2014 Friday',
    description: 'One day, Friday.',
    priceCents: 5900,
    validDays: [1],
  },
  {
    slug: 'day-pass-saturday',
    name: 'Day Pass \u2014 Saturday',
    description: 'One day, Saturday.',
    priceCents: 6900,
    validDays: [2],
  },
  {
    slug: 'weekend',
    name: 'Weekend',
    description: 'Friday and Saturday, the busiest two days.',
    priceCents: 9900,
    validDays: [1, 2],
  },
  {
    slug: 'full-festival',
    name: 'Full Festival',
    description: 'Every day of the festival, Thursday to Sunday.',
    priceCents: 14900,
    validDays: [0, 1, 2, 3],
  },
]

/**
 * The questions people ask most. The staff may add more and drag them into
 * a different order.
 */
const FAQ_ITEMS = [
  {
    question: 'Where is the festival?',
    answer:
      'Metrausch is held in the woods near Packebusch. The gates open at the end of the road, marked by lanterns from the main car park.',
  },
  {
    question: 'What time do the stages open?',
    answer:
      'The main stage opens on the Thursday at four in the afternoon and runs until four in the morning. The other stages follow a little later.',
  },
  {
    question: 'How old do I have to be?',
    answer:
      'You must be eighteen or over to come to the festival. Bring identification — we check at the gate, and a ticket can only be used by the guest named on it.',
  },
  {
    question: 'Can I get a refund?',
    answer:
      'Tickets can be returned up to fourteen days before the festival, and the money comes back to the card you paid with.',
  },
  {
    question: 'Is there food and drink?',
    answer:
      'There is a food market in the campground from noon every day, with stalls from local kitchens, and a bar at the tavern that keeps going all night.',
  },
  {
    question: 'Can I camp on site?',
    answer:
      'Yes. The campground is open for the whole festival, and a place in a tent comes with every weekend ticket. Bring a sleeping bag and a torch.',
  },
  {
    question: 'What can I not bring?',
    answer:
      'No glass, no weapons, and nothing that will not fit in your bag. There is a cloakroom and a left-luggage tent by the gate.',
  },
  {
    question: 'Is there a lost and found?',
    answer:
      'Yes, in the tavern, where anything found is kept for the length of the festival.',
  },
]

async function main() {
  console.info('Seeding database...')

  /*
    The seed only ever touches its own demo rows. Anything the staff have
    added \u2014 acts, activities, wares, kinds of ticket \u2014 is left exactly as
    it is, and orders and tickets are never removed.
  */

  // The demo accounts. An account that already exists keeps its orders and
  // its tickets; only the name, the role and the password are brought up to
  // date.
  for (const user of SEED_USERS) {
    const passwordHash = await hashPassword(SEED_PASSWORD)
    const existing = await prisma.user.findUnique({
      where: { email: user.email },
      select: { id: true },
    })

    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          fullName: user.fullName,
          role: user.role,
          passwordHash,
        },
      })
    } else {
      await prisma.user.create({
        data: {
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          passwordHash,
        },
      })
    }
  }

  // The kinds of ticket on offer. Matched by slug, so a kind the staff have
  // added survives.
  for (const kind of TICKET_KINDS) {
    const existing = await prisma.ticketKind.findUnique({
      where: { slug: kind.slug },
      select: { id: true },
    })

    if (existing) {
      await prisma.ticketKind.update({ where: { id: existing.id }, data: kind })
    } else {
      await prisma.ticketKind.create({ data: kind })
    }
  }

  // The acts, matched by name so that anything else on the bill stays.
  const bandIds = new Map<string, string>()
  for (const band of BANDS) {
    const { key, ...data } = band
    const existing = await prisma.band.findFirst({
      where: { name: data.name },
      select: { id: true },
    })
    const saved = existing
      ? await prisma.band.update({ where: { id: existing.id }, data })
      : await prisma.band.create({ data })
    bandIds.set(key, saved.id)
  }

  // The activities, matched by title.
  const activityIds = new Map<string, string>()
  for (const activity of ACTIVITIES) {
    const { key, ...data } = activity
    const existing = await prisma.activity.findFirst({
      where: { title: data.title },
      select: { id: true },
    })
    const saved = existing
      ? await prisma.activity.update({ where: { id: existing.id }, data })
      : await prisma.activity.create({ data })
    activityIds.set(key, saved.id)
  }

  // The timetable of the demo acts is replaced. Anything scheduled
  // separately is left where it is.
  await prisma.timetableSlot.deleteMany({
    where: {
      OR: [
        { bandId: { in: [...bandIds.values()] } },
        { activityId: { in: [...activityIds.values()] } },
      ],
    },
  })

  for (const [key, day, hour, length, location] of BAND_SLOTS) {
    const bandId = bandIds.get(key)
    if (!bandId) throw new Error(`Unknown band: ${key}`)

    const startTime = at(DAYS[day], hour)
    const endTime = new Date(startTime)
    endTime.setUTCMinutes(endTime.getUTCMinutes() + length)

    await prisma.timetableSlot.create({
      data: {
        eventType: 'BAND',
        location,
        startTime,
        endTime,
        bandId,
      },
    })
  }

  for (const [key, day, hour, length, location] of ACTIVITY_SLOTS) {
    const activityId = activityIds.get(key)
    if (!activityId) throw new Error(`Unknown activity: ${key}`)

    const startTime = at(DAYS[day], hour)
    const endTime = new Date(startTime)
    endTime.setUTCMinutes(endTime.getUTCMinutes() + length)

    await prisma.timetableSlot.create({
      data: {
        eventType: 'ACTIVITY',
        location,
        startTime,
        endTime,
        activityId,
      },
    })
  }

  // The wares, matched by name.
  for (const item of MERCH) {
    const existing = await prisma.merchItem.findFirst({
      where: { name: item.name },
      select: { id: true },
    })
    if (existing) {
      await prisma.merchItem.update({ where: { id: existing.id }, data: item })
    } else {
      await prisma.merchItem.create({ data: item })
    }
  }

  // The questions, matched by their text. A question the staff has moved
  // keeps its place; a new one goes to the end of the list.
  for (const item of FAQ_ITEMS) {
    const existing = await prisma.faqItem.findFirst({
      where: { question: item.question },
      select: { id: true },
    })

    if (existing) {
      await prisma.faqItem.update({
        where: { id: existing.id },
        data: { answer: item.answer },
      })
    } else {
      const last = await prisma.faqItem.findFirst({
        orderBy: { position: 'desc' },
        select: { position: true },
      })

      await prisma.faqItem.create({
        data: { ...item, position: (last?.position ?? -1) + 1 },
      })
    }
  }

  console.info(
    `Seeded ${BANDS.length} bands, ${ACTIVITIES.length} activities, ` +
      `${BAND_SLOTS.length + ACTIVITY_SLOTS.length} timetable slots, ` +
      `${MERCH.length} merch items and ${FAQ_ITEMS.length} questions.`,
  )
  console.info(
    `Seeded ${SEED_USERS.length} accounts (password "${SEED_PASSWORD}"): ` +
      SEED_USERS.map((user) => `${user.email} [${user.role}]`).join(', '),
  )
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
