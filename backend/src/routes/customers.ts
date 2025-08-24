import { Router } from 'express'
import {
    deleteCustomer,
    getCustomerById,
    getCustomers,
    updateCustomer,
} from '../controllers/customers'
import auth, { roleGuardMiddleware } from '../middlewares/auth'
import { validateCSRFToken } from '../middlewares/csrf'
import { validatePagination, validateSearchParams } from '../middlewares/pagination'
import { Role } from '../models/user'

const customerRouter = Router()

customerRouter.get('/', auth, roleGuardMiddleware(Role.Admin), validatePagination, validateSearchParams, getCustomers)
customerRouter.get('/:id', auth, getCustomerById)
customerRouter.patch('/:id', auth, validateCSRFToken, updateCustomer)
customerRouter.delete('/:id', auth, validateCSRFToken, deleteCustomer)

export default customerRouter
