import { NextFunction, Request, Response } from 'express'
import { constants } from 'http2'
import { Error as MongooseError } from 'mongoose'
import { join } from 'path'
import BadRequestError from '../errors/bad-request-error'
import ConflictError from '../errors/conflict-error'
import NotFoundError from '../errors/not-found-error'
import Product from '../models/product'
import movingFile from '../utils/movingFile'
import { sanitizeStrict, sanitizeBasic } from '../utils/sanitize'

// GET /product
const getProducts = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { page = 1, limit = 5 } = req.query

        // Валидация пагинации для защиты от чрезмерно больших запросов
        const limitNum = Number(limit)
        if (Number.isNaN(limitNum) || limitNum < 1 || limitNum > 50) {
            return next(new BadRequestError('Лимит должен быть числом от 1 до 50'))
        }
        
        const pageNum = Number(page)
        if (Number.isNaN(pageNum) || pageNum < 1) {
            return next(new BadRequestError('Номер страницы должен быть положительным числом'))
        }

        // Дополнительная защита от чрезмерно больших значений
        if (limitNum > 1000) {
            return next(new BadRequestError('Лимит слишком большой'))
        }

        const options = {
            skip: (Number(pageNum) - 1) * Number(limitNum),
            limit: Number(limitNum),
        }
        const products = await Product.find({}, null, options)
        const totalProducts = await Product.countDocuments({})
        const totalPages = Math.ceil(totalProducts / Number(limit))
        return res.send({
            items: products,
            pagination: {
                totalProducts,
                totalPages,
                currentPage: pageNum,
                pageSize: limitNum,
            },
        })
    } catch (err) {
        return next(err)
    }
}

// POST /product
const createProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { description, category, price, title, image } = req.body

        // Санитизируем пользовательские данные
        const sanitizedTitle = sanitizeStrict(title)
        const sanitizedCategory = sanitizeStrict(category)
        const sanitizedDescription = sanitizeBasic(description)

        // Переносим картинку из временной папки
        if (image) {
            movingFile(
                image.fileName,
                join(__dirname, `../public/${process.env.UPLOAD_PATH_TEMP}`),
                join(__dirname, `../public/${process.env.UPLOAD_PATH}`)
            )
        }

        const product = await Product.create({
            description: sanitizedDescription,
            image,
            category: sanitizedCategory,
            price,
            title: sanitizedTitle,
        })
        return res.status(constants.HTTP_STATUS_CREATED).send(product)
    } catch (error) {
        if (error instanceof MongooseError.ValidationError) {
            return next(new BadRequestError(error.message))
        }
        if (error instanceof Error && error.message.includes('E11000')) {
            return next(
                new ConflictError('Товар с таким заголовком уже существует')
            )
        }
        return next(error)
    }
}

// TODO: Добавить guard admin
// PUT /product
const updateProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { productId } = req.params
        const { image, title, category, description, price } = req.body

        // Санитизируем пользовательские данные
        const sanitizedTitle = title ? sanitizeStrict(title) : undefined
        const sanitizedCategory = category ? sanitizeStrict(category) : undefined
        const sanitizedDescription = description ? sanitizeBasic(description) : undefined

        // Переносим картинку из временной папки
        if (image) {
            movingFile(
                image.fileName,
                join(__dirname, `../public/${process.env.UPLOAD_PATH_TEMP}`),
                join(__dirname, `../public/${process.env.UPLOAD_PATH}`)
            )
        }

        const updateData: any = {}
        if (sanitizedTitle !== undefined) updateData.title = sanitizedTitle
        if (sanitizedCategory !== undefined) updateData.category = sanitizedCategory
        if (sanitizedDescription !== undefined) updateData.description = sanitizedDescription
        if (price !== undefined) updateData.price = price || null
        if (image !== undefined) updateData.image = image

        const product = await Product.findByIdAndUpdate(
            productId,
            { $set: updateData },
            { runValidators: true, new: true }
        ).orFail(() => new NotFoundError('Нет товара по заданному id'))
        return res.send(product)
    } catch (error) {
        if (error instanceof MongooseError.ValidationError) {
            return next(new BadRequestError(error.message))
        }
        if (error instanceof MongooseError.CastError) {
            return next(new BadRequestError('Передан не валидный ID товара'))
        }
        if (error instanceof Error && error.message.includes('E11000')) {
            return next(
                new ConflictError('Товар с таким заголовком уже существует')
            )
        }
        return next(error)
    }
}

// TODO: Добавить guard admin
// DELETE /product
const deleteProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { productId } = req.params
        const product = await Product.findByIdAndDelete(productId).orFail(
            () => new NotFoundError('Нет товара по заданному id')
        )
        return res.send(product)
    } catch (error) {
        if (error instanceof MongooseError.CastError) {
            return next(new BadRequestError('Передан не валидный ID товара'))
        }
        return next(error)
    }
}

export { createProduct, deleteProduct, getProducts, updateProduct }
