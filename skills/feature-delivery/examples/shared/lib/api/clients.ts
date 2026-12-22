import axios from 'axios'

type Credentials = Readonly<{ clientId: string; clientSecret: string }>
const protectedHeaders = [
  'Authorization',
  'Cookie',
  'Proxy-Authorization',
  'X-Client-Id',
  'X-Client-Secret',
  'X-Api-Key',
  'Host',
]

type Access = 'public' | 'credential' | 'auth'

export function createApiClients(baseURL: string, readToken: () => string) {
  const base = new URL(baseURL)
  const local =
    base.protocol === 'http:' && ['127.0.0.1', '[::1]', 'localhost'].includes(base.hostname)
  if ((!local && base.protocol !== 'https:') || base.username || base.password) {
    throw new TypeError('A trusted HTTPS endpoint is required')
  }
  let credentials: Credentials | undefined

  function client(access: Access) {
    const api = axios.create({
      baseURL,
      timeout: 10000,
      maxRedirects: 0,
      proxy: false,
    })
    api.interceptors.request.use((config) => {
      const route = config.url ?? ''
      if (
        config.baseURL !== baseURL ||
        /^[a-z][a-z\d+.-]*:|^[/\\]{2}/i.test(route) ||
        new URL(route, base).origin !== base.origin ||
        config.socketPath ||
        config.auth
      ) {
        throw new TypeError('Invalid request destination or authentication override')
      }
      config.maxRedirects = 0
      config.proxy = false
      config.formDataHeaderPolicy = 'content-only'
      config.redact = protectedHeaders
      config.headers.delete(protectedHeaders)
      if (access === 'credential') {
        if (!credentials) {
          throw new Error('Credentials required')
        }
        config.headers.set('X-Client-Id', credentials.clientId)
        config.headers.set('X-Client-Secret', credentials.clientSecret)
      } else if (access === 'auth') {
        const token = readToken()
        if (!token?.trim()) {
          throw new Error('Session required')
        }
        config.headers.set('Authorization', 'Bearer ' + token)
      }
      return config
    })
    return api
  }

  const credentialApi = Object.assign(client('credential'), {
    setCredentials({ clientId, clientSecret }: Credentials) {
      if (!clientId?.trim() || !clientSecret?.trim()) {
        throw new Error('Credentials required')
      }
      credentials = { clientId, clientSecret }
    },
  })

  return {
    publicApi: client('public'),
    credentialApi,
    authApi: client('auth'),
  }
}
