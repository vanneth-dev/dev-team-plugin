type Credentials = Readonly<{ clientId: string; clientSecret: string }>

export function createClients(endpoint: string, readToken: () => string) {
  let credentials: Credentials | undefined

  async function get(headers: Record<string, string>) {
    const response = await fetch(endpoint, {
      headers,
      redirect: 'error',
      credentials: 'omit',
      cache: 'no-store',
    })
    return response.status
  }

  return {
    publicApi: {
      get() {
        return get({})
      },
    },
    credentialApi: {
      setCredentials({ clientId, clientSecret }: Credentials) {
        if (!clientId || !clientSecret) throw new Error('Credentials required')
        credentials = { clientId, clientSecret }
      },
      get() {
        if (!credentials) throw new Error('Credentials required')
        return get({
          'X-Client-Id': credentials.clientId,
          'X-Client-Secret': credentials.clientSecret,
        })
      },
    },
    authApi: {
      get() {
        const token = readToken()
        if (!token) throw new Error('Session required')
        return get({ Authorization: 'Bearer ' + token })
      },
    },
  }
}
