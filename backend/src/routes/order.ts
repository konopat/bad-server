import { Router } from 'express'
import {
    createOrder,
    deleteOrder,
    getOrderByNumber,
    getOrderCurrentUserByNumber,
    getOrders,
    getOrdersCurrentUser,
    updateOrder,
} from '../controllers/order'
import auth, { roleGuardMiddleware } from '../middlewares/auth'
import { validateCSRFToken } from '../middlewares/csrf'
import { validateOrderBody } from '../middlewares/validations'
import { validatePagination, validateSearchParams } from '../middlewares/pagination'
import { Role } from '../models/user'

const orderRouter = Router()

// Временно отключаем CSRF для создания заказов пока фронтенд не обновлен
orderRouter.post('/', auth, validateOrderBody, createOrder)
orderRouter.get('/all', auth, validatePagination, validateSearchParams, roleGuardMiddleware(Role.Admin), getOrders)
orderRouter.get('/all/me', auth, validatePagination, validateSearchParams, getOrdersCurrentUser)
orderRouter.get(
    '/:orderNumber',
    auth,
    roleGuardMiddleware(Role.Admin),
    getOrderByNumber
)
orderRouter.get('/me/:orderNumber', auth, getOrderCurrentUserByNumber)
orderRouter.patch(
    '/:orderNumber',
    auth,
    roleGuardMiddleware(Role.Admin),
    validateCSRFToken,
    updateOrder
)

orderRouter.delete('/:id', auth, roleGuardMiddleware(Role.Admin), validateCSRFToken, deleteOrder)

export default orderRouter
