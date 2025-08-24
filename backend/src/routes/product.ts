import { Router } from 'express'
import {
    createProduct,
    deleteProduct,
    getProducts,
    updateProduct,
} from '../controllers/products'
import auth, { roleGuardMiddleware } from '../middlewares/auth'
import { validateCSRFToken } from '../middlewares/csrf'
import { adminLimiter } from '../middlewares/rate-limit'
import {
    validateObjId,
    validateProductBody,
    validateProductUpdateBody,
} from '../middlewares/validations'
import { Role } from '../models/user'

const productRouter = Router()

productRouter.get('/', getProducts)
productRouter.post(
    '/',
    adminLimiter,
    auth,
    roleGuardMiddleware(Role.Admin),
    validateCSRFToken,
    validateProductBody,
    createProduct
)
productRouter.delete(
    '/:productId',
    adminLimiter,
    auth,
    roleGuardMiddleware(Role.Admin),
    validateCSRFToken,
    validateObjId,
    deleteProduct
)
productRouter.patch(
    '/:productId',
    adminLimiter,
    auth,
    roleGuardMiddleware(Role.Admin),
    validateCSRFToken,
    validateObjId,
    validateProductUpdateBody,
    updateProduct
)

export default productRouter
