import express from 'express'
import ViteExpress from 'vite-express'
import cors from 'cors'
import { apiRouter } from './routes/index.js'

const app = express()

app.use(cors())
app.use(express.json())
app.use('/api', apiRouter)

const PORT = 5173

ViteExpress.listen(app, PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
)
