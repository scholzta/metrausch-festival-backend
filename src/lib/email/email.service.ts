import nodemailer from 'nodemailer'

import { env } from '../../config/env.ts'

const emailTransporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: false,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
})

export async function sendEmail(options: {
  to: string
  subject: string
  html: string
  text?: string
}) {
  if (!env.SMTP_USER || !env.SMTP_PASS || !env.SMTP_FROM) {
    throw new Error('Email service is not configured')
  }

  return emailTransporter.sendMail({
    from: env.SMTP_FROM,
    ...options,
  })
}

