import { Router } from 'express'
import { uploadFile } from '../controllers/upload'
import { validateCSRFToken } from '../middlewares/csrf'
import fileMiddleware from '../middlewares/file'
import { uploadLimiter } from '../middlewares/rate-limit'

const uploadRouter = Router()
uploadRouter.post('/', uploadLimiter, fileMiddleware.single('file'), validateCSRFToken, uploadFile)

export default uploadRouter
