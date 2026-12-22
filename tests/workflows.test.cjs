const test = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { createServer } = require('node:http')
const { once } = require('node:events')
const { Database } = require('node:sqlite')

test('memoized results skip unrelated updates and refresh on changed data', async t => {
  const { JSDOM } = require('jsdom')
  const { act, createElement, memo } = require('react')
  const { window } = new JSDOM('<main></main>')
  global.window = window
  global.document = window.document
  global.IS_REACT_ACT_ENVIRONMENT = true
  const root = require('react-dom/client').createRoot(document.querySelector('main'))
  t.after(async () => {
    await act(() => root.unmount())
    window.close()
    delete global.window
    delete global.document
    delete global.IS_REACT_ACT_ENVIRONMENT
  })
  let renders = 0
  function Results({ items }) {
    renders++
    return createElement('output', null, items.toSorted().join(','))
  }
  const Optimized = memo(Results)
  async function exercise(Component) {
    renders = 0
    const items = ['b', 'a']
    for (let tick = 0; tick < 6; tick++) {
      await act(() => root.render(createElement('section', { title: String(tick) }, createElement(Component, { items }))))
    }
    assert.equal(document.querySelector('output').textContent, 'a,b')
    return renders
  }
  assert.equal(await exercise(Results), 6)
  assert.equal(await exercise(Optimized), 1)
  await act(() => root.render(createElement('section', null, createElement(Optimized, { items: ['c'] }))))
  assert.equal(renders, 2)
  assert.equal(document.querySelector('output').textContent, 'c')
})

test('clients isolate headers, rotate keys and tokens, and reject redirects', async t => {
  const { createClients } = require('./fixtures/features/api/index.ts')
  const first = { clientId: randomUUID(), clientSecret: randomUUID() }
  const second = { clientId: randomUUID(), clientSecret: randomUUID() }
  let token = randomUUID()
  let expected = {}
  let requests = 0
  const server = createServer((req, res) => {
    requests++
    if (req.url === '/redirect') {
      res.writeHead(302, { Location: '/' })
    } else {
      const matches = ['authorization', 'x-client-id', 'x-client-secret', 'cookie']
        .every(name => req.headers[name] === expected[name])
      if (matches) res.writeHead(204)
      else res.writeHead(401)
    }
    res.end()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const { publicApi, credentialApi, authApi } = createClients(url, () => token)
  assert.throws(() => credentialApi.get(), /Credentials required/)
  credentialApi.setCredentials(first)
  assert.equal(await publicApi.get(), 204)
  expected = { 'x-client-id': first.clientId, 'x-client-secret': first.clientSecret }
  assert.equal(await credentialApi.get(), 204)
  expected = { 'x-client-id': second.clientId, 'x-client-secret': second.clientSecret }
  assert.equal(await credentialApi.get(), 401)
  credentialApi.setCredentials(second)
  assert.equal(await credentialApi.get(), 204)
  assert.throws(() => credentialApi.setCredentials({}), /Credentials required/)
  assert.equal(await credentialApi.get(), 204)
  expected = { authorization: 'Bearer ' + token }
  assert.equal(await authApi.get(), 204)
  token = randomUUID()
  expected = { authorization: 'Bearer ' + token }
  assert.equal(await authApi.get(), 204)
  const before = requests
  await assert.rejects(createClients(url + '/redirect', () => token).authApi.get(), TypeError)
  token = ''
  assert.throws(() => authApi.get(), /Session required/)
  assert.equal(requests, before + 1)
})

test('a failed second write rolls back the debit and the next transfer succeeds', t => {
  const db = new Database(':memory:')
  t.after(() => db.close())
  db.exec('CREATE TABLE accounts(id INTEGER PRIMARY KEY, balance INTEGER CHECK(balance BETWEEN 0 AND 100)); INSERT INTO accounts VALUES (1, 50), (2, 80)')
  const update = db.prepare('UPDATE accounts SET balance = balance + ? WHERE id = ?')
  function transfer(amount) {
    db.exec('BEGIN')
    try {
      update.run(-amount, 1)
      update.run(amount, 2)
      db.exec('COMMIT')
    } catch (error) {
      if (db.isTransaction) db.exec('ROLLBACK')
      throw error
    }
  }
  const balances = () => db.prepare('SELECT balance FROM accounts ORDER BY id').all().map(row => row.balance)
  assert.throws(() => transfer(30), /CHECK constraint failed/)
  assert.equal(db.isTransaction, false)
  assert.deepEqual(balances(), [50, 80])
  transfer(10)
  assert.deepEqual(balances(), [40, 90])
})
