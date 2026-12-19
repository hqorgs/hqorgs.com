import { createDecipheriv } from 'node:crypto'

const issuers = ['bughq', 'loghq', 'analyticshq', 'commshq', 'supporthq', 'mapshq', 'statushq', 'reportshq']

export function verifiedInbox(proof: unknown, env: Record<string, string | undefined> = process.env, now = Date.now()) {
  if (typeof proof !== 'string' || proof.length > 1024 || !/^[a-z]+\.[\w-]+$/.test(proof))
    return
  const [issuer, encoded] = proof.split('.')
  if (!issuer || !encoded || !issuers.includes(issuer))
    return
  const secret = env[`HQ_BUNDLE_${issuer.toUpperCase()}`]
  if (!secret || !/^[a-f0-9]{64}$/.test(secret))
    return
  try {
    const bytes = Buffer.from(encoded, 'base64url')
    if (bytes.toString('base64url') !== encoded || bytes.length <= 28)
      return
    const decipher = createDecipheriv('aes-256-gcm', Buffer.from(secret, 'hex'), bytes.subarray(0, 12))
    decipher.setAAD(Buffer.from(`hq-bundle:v1:${issuer}`))
    decipher.setAuthTag(bytes.subarray(-16))
    const { email, project, issued } = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(12, -16)), decipher.final()]).toString())
    if (typeof email === 'string' && email.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+$/.test(email)
      && typeof project === 'string' && project && Number.isSafeInteger(issued) && issued <= now && now - issued < 900_000)
      return email
  }
  catch {
    return undefined
  }
}
