import { Router } from 'express'
import { uploadFile } from '../controllers/upload'
import fileMiddleware from '../middlewares/file'
import { uploadLimiter } from '../middlewares/rate-limit'
import auth from '../middlewares/auth'

const uploadRouter = Router()
uploadRouter.post('/', uploadLimiter, auth, fileMiddleware.single('file'), uploadFile)

export default uploadRouter
