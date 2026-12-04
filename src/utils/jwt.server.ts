import '@tanstack/react-start/server-only'
import jwt from 'jsonwebtoken'

export function generateJwt(sub: string) {
  const secret = process.env.JWT_SECRET

  if (!secret) {
    throw new Error('JWT_SECRET manquant')
  }

  return jwt.sign({ sub }, secret, {
    algorithm: 'HS256',
    expiresIn: '60m',
  })
}

export function verifyJwt(token: string) {
  const secret = process.env.JWT_SECRET

  if (!secret) {
    throw new Error('JWT_SECRET manquant')
  }
  return jwt.verify(token, secret, {
    algorithms: ['HS256'],
  })
}
