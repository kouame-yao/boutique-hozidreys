import { verifyJwt } from '#/utils/jwt.server'
import { clearSessionCookie, readSessionToken } from '#/utils/sessions'
import { isUserBanned } from '#/services/login'
import { createMiddleware } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'

const ADMIN_AUTH_FAILURE = 'ADMIN_AUTH_FAILURE'
const ACCOUNT_BANNED = 'ACCOUNT_BANNED'

function isJwtVerificationError(error: unknown) {
  return (
    error instanceof Error &&
    ['JsonWebTokenError', 'NotBeforeError', 'TokenExpiredError'].includes(
      error.name,
    )
  )
}

function redirectOnAuthFailure(error: unknown): never {
  if (error instanceof Error && error.message === ACCOUNT_BANNED) {
    window.location.replace('/login')
    throw new Error('Votre compte est suspendu.')
  }
  if (error instanceof Error && error.message === ADMIN_AUTH_FAILURE) {
    window.location.replace('/')
    throw new Error('Une erreur est survenue.')
  }

  throw error
}

export const authMiddleware = createMiddleware({ type: 'function' })
  .client(async ({ next }) => {
    try {
      return await next()
    } catch (error) {
      redirectOnAuthFailure(error)
    }
  })
  .server(async ({ next }) => {
    const token = readSessionToken()
    const session = token
    if (!session) throw new Error('Unauthorized')
    if (await isUserBanned(session)) {
      clearSessionCookie()
      throw new Error(ACCOUNT_BANNED)
    }
    return next({ context: { session } })
  })

export const urlAuthMiddleware = createMiddleware({ type: 'function' })
  .client(async ({ next }) => {
    const token = new URLSearchParams(window.location.search).get('admin')
    try {
      return await next({
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
    } catch (error) {
      redirectOnAuthFailure(error)
    }
  })
  .server(async ({ next }) => {
    const authorization = getRequestHeader('Authorization')
    const token = authorization?.replace('Bearer ', '')
    if (!token) {
      throw new Error(ADMIN_AUTH_FAILURE)
    }

    let paylord: ReturnType<typeof verifyJwt>
    try {
      paylord = verifyJwt(token)
    } catch (error) {
      if (isJwtVerificationError(error)) {
        throw new Error(ADMIN_AUTH_FAILURE)
      }
      throw error
    }

    return next({
      context: { paylord },
    })
  })
