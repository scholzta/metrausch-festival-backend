import { z } from 'zod'

import type { Prisma } from '../generated/prisma/client.ts'

/**
 * The languages the site speaks.
 *
 * The text of a band, a ware or a question is written in the first of
 * these by default, and may be written in the others as well.
 */
export const LANGUAGES = ['en', 'de'] as const

export type Language = (typeof LANGUAGES)[number]

/** The language the text is written in when no other is given. */
export const BASE_LANGUAGE: Language = 'en'

/**
 * A map of language code to the text in that language.
 *
 * Every field is optional, so a language may be left out until it is
 * written.
 */
export function translationsSchema<T extends z.ZodRawShape>(fields: T) {
  return z.partialRecord(z.enum(LANGUAGES), z.object(fields).partial())
}

/**
 * The translations, as the database wants them.
 *
 * The shape has already been checked by the schema; the column itself
 * takes any well-formed JSON.
 */
export function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue
}
