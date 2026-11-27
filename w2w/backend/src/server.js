import {get} from 'node:http'
import 'dotenv/config'
import app from './app.js'
import {connectDatabase} from './config/db.js'

const port = Number(process.env.PORT || 5000)

function isApiAlreadyRunning() {
  return new Promise(resolve => {
    const request = get({hostname: '127.0.0.1', port, path: '/health', timeout: 1000, agent: false}, response => {
      let body = ''
      response.setEncoding('utf8')
      response.on('data', chunk => { body += chunk })
      response.on('end', () => {
        try {
          resolve(response.statusCode === 200 && JSON.parse(body).status === 'ok')
        } catch {
          resolve(false)
        }
      })
    })
    request.on('timeout', () => request.destroy())
    request.on('error', () => resolve(false))
  })
}

try {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be set to at least 32 characters in backend/.env.')
  if (await isApiAlreadyRunning()) {
    console.log(`Waste2Worth API is already healthy on port ${port}; this duplicate startup will exit.`)
    process.exit(0)
  }
  await connectDatabase()
  const server = app.listen(port, () => console.log(`Waste2Worth API listening on http://localhost:${port}`))
  server.on('error', error => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Cannot start Waste2Worth API: port ${port} is already in use by another service.`)
    } else {
      console.error(`Cannot start Waste2Worth API: ${error.message}`)
    }
    process.exit(1)
  })
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
