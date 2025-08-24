import { Router } from 'express'
import { uploadFile } from '../controllers/upload'
import { validateCSRFToken } from '../middlewares/csrf'
import fileMiddleware from '../middlewares/file'
import { uploadLimiter } from '../middlewares/rate-limit'

const uploadRouter = Router()
uploadRouter.post('/', uploadLimiter, validateCSRFToken, fileMiddleware.single('file'), uploadFile)

export default uploadRouter
