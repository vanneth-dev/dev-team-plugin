const test = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { createServer } = require('node:http')
const { once } = require('node:events')
const {
  createApiClients,
} = require('../skills/feature-delivery/examples/shared/lib/api/clients.ts')

test('shared Axios interceptors isolate clients, sessions and credential generations', async (t) => {
  const first = { clientId: randomUUID(), clientSecret: randomUUID() }
  const second = { clientId: randomUUID(), clientSecret: randomUUID() }
  const oldToken = randomUUID()
  const nextToken = randomUUID()
  const otherToken = randomUUID()
  const expected = new Map([
    ['/public', {}],
    ['/first', { 'x-client-id': first.clientId, 'x-client-secret': first.clientSecret }],
    ['/second', { 'x-client-id': second.clientId, 'x-client-secret': second.clientSecret }],
    ['/session', { authorization: 'Bearer ' + oldToken }],
    ['/rotated', { authorization: 'Bearer ' + nextToken }],
    ['/other', { authorization: 'Bearer ' + otherToken }],
  ])
  let requests = 0
  const server = createServer((req, res) => {
    requests++
    req.resume()
    const allowed = expected.get(req.url)
    if (req.url === '/redirect') {
      res.writeHead(302, { Location: '/public' })
    } else if (
      allowed &&
      ['authorization', 'cookie', 'x-client-id', 'x-client-secret', 'x-api-key'].every(
        (name) => req.headers[name] === allowed[name],
      )
    ) {
      res.writeHead(204)
    } else {
      res.writeHead(401)
    }
    res.end()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const endpoint = 'http://127.0.0.1:' + server.address().port
  let token = oldToken
  const { publicApi, credentialApi, authApi } = createApiClients(endpoint, () => token)
  const other = createApiClients(endpoint, () => otherToken)
  const headers = {
    Authorization: randomUUID(),
    Cookie: randomUUID(),
    'X-Client-Secret': randomUUID(),
  }
  await assert.rejects(credentialApi.get('/first'), /Credentials required/)
  credentialApi.setCredentials(first)
  const results = await Promise.all([
    publicApi.get('/public', { headers }),
    credentialApi.get('/first', { headers }),
    authApi.get('/session', { headers }),
    other.authApi.get('/other'),
  ])
  assert.deepEqual(
    results.map((result) => result.status),
    [204, 204, 204, 204],
  )
  const FormData = require('node:module').createRequire(require.resolve('axios'))('form-data')
  const upload = new FormData()
  upload.append('field', 'example')
  const content = upload.getHeaders()
  upload.getHeaders = () => ({
    ...content,
    Authorization: randomUUID(),
    'X-Client-Secret': randomUUID(),
  })
  const posted = await publicApi.post('/public', upload)
  assert.equal(posted.status, 204)
  token = nextToken
  credentialApi.setCredentials(second)
  assert.throws(() => credentialApi.setCredentials({ clientId: ' ', clientSecret: randomUUID() }))
  const rotated = await Promise.all([credentialApi.get('/second'), authApi.get('/rotated')])
  assert.deepEqual(
    rotated.map((result) => result.status),
    [204, 204],
  )
  await assert.rejects(credentialApi.get('/redirect', { maxRedirects: 2 }), (error) => {
    assert.equal(error.response.status, 302)
    assert.ok(!JSON.stringify(error).includes(second.clientSecret))
    return true
  })
  token = ''
  await assert.rejects(authApi.get('/session'), /Session required/)
  await assert.rejects(credentialApi.get(endpoint + '/first'), /Invalid request/)
  await assert.rejects(
    credentialApi.get('/first', { baseURL: endpoint + '/override' }),
    /Invalid request/,
  )
  await assert.rejects(other.credentialApi.get('/first'), /Credentials required/)
  assert.equal(requests, 8)
})
