import { randomBytes } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { extname, join } from 'node:path'

import multer from 'multer'

import { env } from '../../config/env.ts'
import { AppError } from '../../lib/app-error.ts'

const ALLOWED: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

const storage = multer.diskStorage({
  destination: (_req, _file, done) => {
    mkdir(env.UPLOADS_DIR, { recursive: true })
      .then(() => done(null, env.UPLOADS_DIR))
      .catch((error: Error) => done(error, env.UPLOADS_DIR))
  },
  filename: (_req, file, done) => {
    const extension = ALLOWED[file.mimetype] ?? extname(file.originalname)
    const name = `${randomBytes(16).toString('hex')}${extension}`
    done(null, name)
  },
})

export const uploadImage = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, done) => {
    if (!ALLOWED[file.mimetype]) {
      done(
        new AppError(
          415,
          'Only images may be uploaded',
          'UNSUPPORTED_IMAGE_TYPE',
        ),
      )
      return
    }
    done(null, true)
  },
})

/** The public path of a stored file. */
export function uploadPath(filename: string): string {
  return `/uploads/${filename}`
}

/** Where the files live on disk. */
export function uploadsDirectory(): string {
  return join(process.cwd(), env.UPLOADS_DIR)
}
