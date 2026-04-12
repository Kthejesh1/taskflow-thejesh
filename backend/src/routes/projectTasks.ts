import { Router } from 'express'
import {
  createProjectTask,
  listProjectTasks,
} from '../controllers/projectTasksController.js'

const router = Router({ mergeParams: true })

router.route('/').get(listProjectTasks).post(createProjectTask)

export { router as projectTasksRouter }
