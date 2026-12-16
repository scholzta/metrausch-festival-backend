export function createVerificationEmail(options: {
  fullName: string
  verificationUrl: string
}) {
  const { fullName, verificationUrl } = options

  return {
    subject: 'Verify your Metrausch Festival account',
    text: [
      `Hi ${fullName},`,
      '',
      'Thanks for registering for Metrausch Festival!',
      'Please verify your email address by opening this link:',
      verificationUrl,
      '',
      'This link expires in 24 hours.',
      '',
      'If you did not create an account, you can ignore this email.',
    ].join('\n'),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #222;">
        <h1>Welcome to Metrausch Festival!</h1>
        <p>Hi ${escapeHtml(fullName)},</p>
        <p>Thanks for registering. Please verify your email address by clicking the button below:</p>
        <p style="margin: 32px 0;">
          <a
            href="${escapeHtml(verificationUrl)}"
            style="background: #222; color: #fff; padding: 14px 24px; text-decoration: none; border-radius: 4px;"
          >
            Verify email address
          </a>
        </p>
        <p>This link expires in 24 hours.</p>
        <p>If you did not create an account, you can ignore this email.</p>
      </div>
    `,
  }
}


import { env } from '../../config/env.ts'

export function createTicketOrderEmail(options: {
  fullName: string
  orderId: string
  orderDate: Date
  totalCents: number
  tickets: {
    kind: {
      name: string
      priceCents: number
    }
  }[]
}) {
  const { fullName, orderId, orderDate, totalCents, tickets } = options

  const grouped = new Map<string, { quantity: number; priceCents: number }>()

  for (const ticket of tickets) {
    const name = ticket.kind.name
    const existing = grouped.get(name)

    if (existing) {
      existing.quantity++
    } else {
      grouped.set(name, {
        quantity: 1,
        priceCents: ticket.kind.priceCents,
      })
    }
  }

  const formatMoney = (cents: number) =>
    new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
    }).format(cents / 100)

  const dueDate = new Date(orderDate)
  dueDate.setDate(dueDate.getDate() + env.PAYMENT_DEADLINE_DAYS)

  const formattedDueDate = dueDate.toLocaleDateString('de-DE')
  const reference = orderId

  const rows = [...grouped.entries()].map(([name, item]) => ({
    name,
    quantity: item.quantity,
    priceCents: item.priceCents,
    subtotal: item.quantity * item.priceCents,
  }))

  const text = [
    `Hallo ${fullName},`,
    '',
    'vielen Dank für deine Ticketbestellung beim Metrausch Festival!',
    'Deine Bestellung ist bei uns eingegangen.',
    '',
    'BESTELLUNG',
    `Bestellnummer: ${orderId}`,
    ...rows.map(
      (row) =>
        `${row.quantity}x ${row.name} – ${formatMoney(row.subtotal)}`,
    ),
    `Gesamtbetrag: ${formatMoney(totalCents)}`,
    '',
    'BANKVERBINDUNG',
    `Kontoinhaber: ${env.BANK_ACCOUNT_HOLDER}`,
    `Bank: ${env.BANK_NAME}`,
    `IBAN: ${env.BANK_IBAN}`,
    `BIC: ${env.BANK_BIC}`,
    `Verwendungszweck: ${reference}`,
    '',
    `Bitte überweise den Betrag bis zum ${formattedDueDate}.`,
    '',
    'Deine Tickets gelten erst nach Zahlungseingang als bezahlt.',
    '',
    'Wir freuen uns auf dich!',
    'Dein Metrausch Festival Team',
  ].join('\n')

  const htmlRows = rows
    .map(
      (row) => `
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">
            ${row.quantity}x ${escapeHtml(row.name)}
          </td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">
            ${formatMoney(row.priceCents)}
          </td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">
            ${formatMoney(row.subtotal)}
          </td>
        </tr>
      `,
    )
    .join('')

  return {
    subject: `Deine Ticketbestellung – Metrausch Festival`,
    text,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #222;">
        <h1>Deine Ticketbestellung</h1>
        <p>Hallo ${escapeHtml(fullName)},</p>
        <p>Vielen Dank für deine Bestellung beim Metrausch Festival!</p>
        <p>Deine Bestellung ist bei uns eingegangen.</p>

        <h2>Bestellübersicht</h2>
        <p>Bestellnummer: <strong>${escapeHtml(orderId)}</strong></p>

        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr>
              <th style="text-align: left; padding: 8px;">Ticket</th>
              <th style="text-align: right; padding: 8px;">Einzelpreis</th>
              <th style="text-align: right; padding: 8px;">Gesamt</th>
            </tr>
          </thead>
          <tbody>${htmlRows}</tbody>
        </table>

        <p style="text-align: right; font-size: 18px;">
          <strong>Gesamtbetrag: ${formatMoney(totalCents)}</strong>
        </p>

        <h2>Bankverbindung</h2>
        <p>
          Kontoinhaber: ${escapeHtml(env.BANK_ACCOUNT_HOLDER)}<br>
          Bank: ${escapeHtml(env.BANK_NAME)}<br>
          IBAN: ${escapeHtml(env.BANK_IBAN)}<br>
          BIC: ${escapeHtml(env.BANK_BIC)}
        </p>

        <p>
          <strong>Verwendungszweck:</strong><br>
          ${escapeHtml(reference)}
        </p>

        <p>Bitte überweise den Betrag bis zum
          <strong>${formattedDueDate}</strong>.
        </p>

        <p>Deine Tickets gelten erst nach Zahlungseingang als bezahlt.</p>
        <p>Wir freuen uns auf dich!<br>Dein Metrausch Festival Team</p>
      </div>
    `,
  }
}


function escapeHtml(value: string) {
  const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }

  return value.replace(/[&<>"']/g, (char) => entities[char] ?? char)
}
