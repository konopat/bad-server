import { Router } from 'express'
import { uploadFile } from '../controllers/upload'
import { validateCSRFToken } from '../middlewares/csrf'
import fileMiddleware from '../middlewares/file'

const uploadRouter = Router()
uploadRouter.post('/', validateCSRFToken, fileMiddleware.single('file'), uploadFile)

export default uploadRouter
