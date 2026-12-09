export function parseCookies(cookieHeader) {
  const cookies = new Map()
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx <= 0) continue
    const key = part.slice(0, idx).trim()
    const value = part.slice(idx + 1).trim()
    if (key) cookies.set(key, decodeURIComponent(value))
  }
  return cookies
}

export function setSessionCookie(res, cookieName, token, ttlMs) {
  const maxAge = Math.floor(ttlMs / 1000)
  res.append('Set-Cookie', `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`)
}

export function clearSessionCookie(res, cookieName) {
  res.append('Set-Cookie', `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`)
}

export function createAuthMiddleware(pool, config) {
  return async function attachSession(req, _res, next) {
    try {
      const cookies = parseCookies(req.headers.cookie)
      const token = cookies.get(config.sessionCookieName)
      req.sessionToken = null
      req.user = null
      if (!token) return next()

      const [rows] = await pool.execute(
        `SELECT u.id, u.user_name, u.email, u.role, u.bio, u.phone, u.real_name, u.std_number, u.avatar_url, u.created_at
         FROM user_sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ? AND s.expires_at > ?
         LIMIT 1`,
        [token, Date.now()]
      )
      if (rows.length > 0) {
        req.sessionToken = token
        req.user = rows[0]
      }
      return next()
    } catch (error) {
      return next(error)
    }
  }
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ title: '请先登录。', status: 401 })
  }
  return next()
}

export function toProfileDto(row) {
  return {
    userId: row.id,
    role: row.role || 'User',
    userName: row.user_name,
    email: row.email ?? null,
    bio: row.bio ?? null,
    phone: row.phone ?? null,
    realName: row.real_name ?? null,
    stdNumber: row.std_number ?? null,
    avatar: row.avatar_url ?? null,
  }
}
