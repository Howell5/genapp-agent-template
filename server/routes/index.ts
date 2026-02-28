import { Router } from 'express'

export const apiRouter = Router()

// Health check
apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Add more routes here:
// apiRouter.use('/todos', todosRouter)
