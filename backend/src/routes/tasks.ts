import { Router } from 'express'
import { deleteTask, updateTask } from '../controllers/tasksController.js'

const router = Router()
router.route('/:id').patch(updateTask).delete(deleteTask)

export { router as tasksRouter }
