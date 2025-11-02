import express from 'express'
const app = express()

// Simula validación de token JWT
app.get('/auth/verify', (req, res) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) return res.sendStatus(401)
  const token = auth.split(' ')[1]
  if (token === 'validtoken') return res.sendStatus(200)
  res.sendStatus(401)
})

app.listen(3001, () => console.log('✅ svc-users running on port 3001'))
