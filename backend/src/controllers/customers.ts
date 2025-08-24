import { NextFunction, Request, Response } from 'express'
import { FilterQuery } from 'mongoose'
import BadRequestError from '../errors/bad-request-error'
import NotFoundError from '../errors/not-found-error'
import Order from '../models/order'
import User, { IUser } from '../models/user'
import escapeRegExp from '../utils/escapeRegExp'
import { sanitizeStrict, sanitizeObject } from '../utils/sanitize'
import { createNumberRangeFilter, createDateRangeFilter, sanitizeQuery } from '../utils/nosql-guard'

// TODO: Добавить guard admin
// eslint-disable-next-line max-len
// Get GET /customers?page=2&limit=5&sort=totalAmount&order=desc&registrationDateFrom=2023-01-01&registrationDateTo=2023-12-31&lastOrderDateFrom=2023-01-01&lastOrderDateTo=2023-12-31&totalAmountFrom=100&totalAmountTo=1000&orderCountFrom=1&orderCountTo=10
export const getCustomers = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        // Санитизируем query параметры для защиты от NoSQL инъекций
        const sanitizedQuery = sanitizeQuery(req.query)
        
        const {
            page = 1,
            limit = 10,
            sortField = 'createdAt',
            sortOrder = 'desc',
            registrationDateFrom,
            registrationDateTo,
            lastOrderDateFrom,
            lastOrderDateTo,
            totalAmountFrom,
            totalAmountTo,
            orderCountFrom,
            orderCountTo,
            search,
        } = sanitizedQuery

        // Валидация пагинации для защиты от чрезмерно больших запросов
        const limitNum = Number(limit)
        if (Number.isNaN(limitNum) || limitNum < 1) {
            return next(new BadRequestError('Лимит должен быть положительным числом'))
        }
        
        // Нормализуем лимит до максимального значения 10
        const normalizedLimit = Math.min(limitNum, 10)
        
        const pageNum = Number(page)
        if (Number.isNaN(pageNum) || pageNum < 1) {
            return next(new BadRequestError('Номер страницы должен быть положительным числом'))
        }

        const filters: FilterQuery<Partial<IUser>> = {}

        // Безопасная обработка диапазонов дат регистрации
        const registrationDateFilter = createDateRangeFilter(registrationDateFrom, registrationDateTo)
        if (registrationDateFilter) {
            filters.createdAt = registrationDateFilter
        }

        // Безопасная обработка диапазонов дат последнего заказа
        const lastOrderDateFilter = createDateRangeFilter(lastOrderDateFrom, lastOrderDateTo)
        if (lastOrderDateFilter) {
            filters.lastOrderDate = lastOrderDateFilter
        }

        // Безопасная обработка диапазона общей суммы
        const totalAmountFilter = createNumberRangeFilter(totalAmountFrom, totalAmountTo)
        if (totalAmountFilter) {
            filters.totalAmount = totalAmountFilter
        }

        // Безопасная обработка диапазона количества заказов
        const orderCountFilter = createNumberRangeFilter(orderCountFrom, orderCountTo)
        if (orderCountFilter) {
            filters.orderCount = orderCountFilter
        }

        if (search) {
            // Санитизируем и экранируем поисковый запрос для безопасности
            const sanitizedSearch = sanitizeStrict(search as string)
            const escapedSearch = escapeRegExp(sanitizedSearch)
            const searchRegex = new RegExp(escapedSearch, 'i')
            const orders = await Order.find(
                {
                    $or: [{ deliveryAddress: searchRegex }],
                },
                '_id'
            )

            const orderIds = orders.map((order) => order._id)

            filters.$or = [
                { name: searchRegex },
                { lastOrder: { $in: orderIds } },
            ]
        }

        const sort: { [key: string]: any } = {}

        if (sortField && sortOrder) {
            sort[sortField as string] = sortOrder === 'desc' ? -1 : 1
        }

        const options = {
            sort,
            skip: (Number(pageNum) - 1) * normalizedLimit,
            limit: normalizedLimit,
        }

        const users = await User.find(filters, null, options).populate([
            'orders',
            {
                path: 'lastOrder',
                populate: {
                    path: 'products',
                },
            },
            {
                path: 'lastOrder',
                populate: {
                    path: 'customer',
                },
            },
        ])

        const totalUsers = await User.countDocuments(filters)
        const totalPages = Math.ceil(totalUsers / normalizedLimit)

        res.status(200).json({
            customers: users,
            pagination: {
                totalUsers,
                totalPages,
                currentPage: Number(pageNum),
                pageSize: normalizedLimit,
            },
        })
    } catch (error) {
        next(error)
    }
}

// TODO: Добавить guard admin
// Get /customers/:id
export const getCustomerById = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const user = await User.findById(req.params.id).populate([
            'orders',
            'lastOrder',
        ])
        res.status(200).json(user)
    } catch (error) {
        next(error)
    }
}

// TODO: Добавить guard admin
// Patch /customers/:id
export const updateCustomer = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        // Санитизируем данные пользователя перед обновлением
        const sanitizedData = sanitizeObject(req.body, {
            name: 'strict',
            email: 'strict',
            phone: 'strict',
            // Пропускаем системные поля
            password: 'skip',
            tokens: 'skip',
            roles: 'skip',
            _id: 'skip',
            createdAt: 'skip',
            updatedAt: 'skip',
            orders: 'skip',
            lastOrder: 'skip',
            totalAmount: 'skip',
            orderCount: 'skip',
            lastOrderDate: 'skip',
        })

        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            sanitizedData,
            {
                new: true,
                runValidators: true,
            }
        )
            .orFail(
                () =>
                    new NotFoundError(
                        'Пользователь по заданному id отсутствует в базе'
                    )
            )
            .populate(['orders', 'lastOrder'])
        res.status(200).json(updatedUser)
    } catch (error) {
        next(error)
    }
}

// TODO: Добавить guard admin
// Delete /customers/:id
export const deleteCustomer = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const deletedUser = await User.findByIdAndDelete(req.params.id).orFail(
            () =>
                new NotFoundError(
                    'Пользователь по заданному id отсутствует в базе'
                )
        )
        res.status(200).json(deletedUser)
    } catch (error) {
        next(error)
    }
}
