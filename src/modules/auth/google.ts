import { env } from '../../config/env.ts'

const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo'

export interface GoogleProfile {
  /** Google's stable identifier for the account. */
  sub: string
  email: string
  emailVerified: boolean
  name: string
  picture: string | null
}

export function isGoogleConfigured(): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)
}

/** The URL the browser is sent to in order to grant access. */
export function googleAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID ?? '',
    redirect_uri: env.GOOGLE_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    // Always ask for a fresh consent so a signed-in Google account is used.
    prompt: 'select_account',
  })

  return `${GOOGLE_AUTHORIZE_URL}?${params.toString()}`
}

interface GoogleTokenResponse {
  access_token?: string
  error?: string
  error_description?: string
}

/** Trades the authorisation code for an access token. */
async function exchangeCode(code: string): Promise<string> {
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID ?? '',
      client_secret: env.GOOGLE_CLIENT_SECRET ?? '',
      redirect_uri: env.GOOGLE_REDIRECT_URI,
      grant_type: 'authorization_code',
    }),
  })

  const body = (await response.json()) as GoogleTokenResponse

  if (!response.ok || !body.access_token) {
    throw new Error(
      body.error_description ?? body.error ?? 'Google refused the code',
    )
  }

  return body.access_token
}

interface GoogleUserInfo {
  sub?: string
  email?: string
  email_verified?: boolean
  name?: string
  picture?: string
}

/** Reads the profile of the account that granted access. */
export async function fetchGoogleProfile(code: string): Promise<GoogleProfile> {
  const accessToken = await exchangeCode(code)

  const response = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!response.ok) {
    throw new Error('Could not read the Google profile')
  }

  const info = (await response.json()) as GoogleUserInfo

  if (!info.sub || !info.email) {
    throw new Error('Google did not return an email address')
  }

  return {
    sub: info.sub,
    email: info.email.toLowerCase(),
    emailVerified: info.email_verified === true,
    name: info.name ?? info.email.split('@')[0] ?? 'Guest',
    picture: info.picture ?? null,
  }
}
