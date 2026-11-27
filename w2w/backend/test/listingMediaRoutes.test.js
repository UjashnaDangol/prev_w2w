import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import app from '../src/app.js'

test('listing media routes are registered and protected by authentication', async t => {
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const address = server.address()
  const health = await fetch(`http://127.0.0.1:${address.port}/health`)
  assert.equal(health.status, 200)
  const upload = await fetch(`http://127.0.0.1:${address.port}/api/listings/media/food-condition`, {method: 'POST'})
  assert.equal(upload.status, 401)
})
