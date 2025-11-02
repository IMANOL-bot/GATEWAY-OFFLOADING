import express from 'express'
const app = express()

app.get('/api/chat/ping', (req, res) => {
  res.json({ message: 'pong from svc-collab!' })
})

app.listen(3002, () => console.log('💬 svc-collab running on port 3002'))
