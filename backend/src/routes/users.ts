import { Router } from 'express'
import { listUsers } from '../controllers/usersController.js'

const router = Router()

router.route('/').get(listUsers)

export { router as usersRouter }
