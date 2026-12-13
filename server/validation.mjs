// Values shared with the migration boundary are measured before and after normalization.
export class Problem extends Error {
  constructor(code, status) {
    super(code)
    this.status = status
  }
}
export function check(ok, code = 'INVALID', status = 400) {
  if (!ok) throw new Problem(code, status)
}
export function exact(data, keys) {
  check(data && typeof data === 'object' && !Array.isArray(data))
  const names = keys.split(' ')
  check(names.length === Object.keys(data).length && names.every((k) => Object.hasOwn(data, k)))
}

export const limit = 999_999_999_999
export function integer(n, min = 1, max = 2147483647) {
  check(Number.isSafeInteger(n) && n >= min && n <= max)
  return n
}
export function id(s) {
  check(typeof s === 'string' && /^[1-9]\d{0,9}$/.test(s))
  return integer(Number(s))
}
export function uuid(s) {
  check(
    typeof s === 'string' &&
      /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(s)
  )
  return s
}
export function text(s, size, optional = false) {
  check(typeof s === 'string' && s.isWellFormed() && [...s].length <= size)
  check(!/[\p{Cc}\p{Bidi_Control}]/u.test(s.replace(/[\t\n\r]/g, '')))
  const value = s.normalize('NFC').trim().replace(/\s+/gu, ' ')
  check((optional || value.length) && [...value].length <= size)
  return value
}
export function account(data, login = false) {
  exact(data, login ? 'email password' : 'email password name')
  const email = text(data.email, 254).toLowerCase()
  const parts = email.split('@')
  check(
    parts.length === 2 &&
      /^[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]+$/.test(parts[0]) &&
      /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(parts[1]),
    'EMAIL'
  )
  const { password } = data
  check(
    typeof password === 'string' &&
      password.isWellFormed() &&
      !password.includes('\0') &&
      [...password].length >= 12 &&
      Buffer.byteLength(password) <= 72,
    'PASSWORD'
  )
  return { email, password, name: login ? undefined : text(data.name, 70) }
}
export function settings(data) {
  exact(data, 'name contact color fee revision')
  check(typeof data.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.color))
  return [
    text(data.name, 70),
    text(data.contact, 120, true),
    data.color,
    integer(data.fee, 0, limit),
    integer(data.revision),
  ]
}
export function dish(data, update = false) {
  exact(data, 'name description price art active' + (update ? ' revision' : ''))
  check(['burger', 'pizza', 'salad', 'tacos', 'soda', 'cake', 'bowl', 'fries'].includes(data.art))
  check(typeof data.active === 'boolean')
  const values = [
    text(data.name, 80),
    text(data.description, 180, true),
    integer(data.price, 1, limit),
    data.art,
    Number(data.active),
  ]
  if (update) values.push(integer(data.revision))
  return values
}
