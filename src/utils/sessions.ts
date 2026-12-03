import {
  deleteCookie,
  getCookie,
  setCookie,
} from '@tanstack/react-start/server'

const isProduction = process.env.NODE_ENV === 'production'
const SESSION_COOKIE = isProduction ? '__Host-session' : 'session'
const ONE_DAY = 60 * 60 * 24

const sessionCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
} as const

export function setSessionCookie(token: string) {
  setCookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions,
    maxAge: ONE_DAY,
  })
}

export function clearSessionCookie() {
  deleteCookie(SESSION_COOKIE, sessionCookieOptions)
}

export function readSessionToken(): string | null {
  return getCookie(SESSION_COOKIE) ?? null
}
