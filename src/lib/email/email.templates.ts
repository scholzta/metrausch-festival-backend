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
