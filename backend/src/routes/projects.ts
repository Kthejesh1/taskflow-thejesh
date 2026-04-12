import { Router } from 'express'
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from '../controllers/projectsController.js'

const router = Router()

router.route('/').get(listProjects).post(createProject)
router.route('/:id').get(getProject).patch(updateProject).delete(deleteProject)

export { router as projectsRouter }
