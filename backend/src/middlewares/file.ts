import { Request, Response, NextFunction, Express } from 'express'
import multer, { FileFilterCallback } from 'multer'
import { join } from 'path'
import { isSafeFileName, createSafeFileName } from '../utils/path-guard'

type DestinationCallback = (error: Error | null, destination: string) => void
type FileNameCallback = (error: Error | null, filename: string) => void

const storage = multer.diskStorage({
    destination: (
        _req: Request,
        _file: Express.Multer.File,
        cb: DestinationCallback
    ) => {
        cb(
            null,
            join(
                __dirname,
                process.env.UPLOAD_PATH_TEMP
                    ? `../public/${process.env.UPLOAD_PATH_TEMP}`
                    : '../public'
            )
        )
    },

    filename: (
        _req: Request,
        file: Express.Multer.File,
        cb: FileNameCallback
    ) => {
        // Создаем безопасное имя файла
        const safeFileName = createSafeFileName(file.originalname, 'upload_')
        cb(null, safeFileName)
    },
})

const types = [
    'image/png',
    'image/jpg',
    'image/jpeg',
    'image/gif',
    'image/svg+xml',
]

const fileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
) => {
    // Проверяем MIME-тип
    if (!types.includes(file.mimetype)) {
        return cb(null, false)
    }

    // Проверяем безопасность имени файла
    if (!isSafeFileName(file.originalname)) {
        return cb(null, false)
    }

    return cb(null, true)
}

const multerMiddleware = multer({ 
    storage, 
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB максимальный размер файла
        files: 1, // Максимум 1 файл за раз
        fieldNameSize: 100, // Максимальная длина имени поля
        fieldSize: 1024 * 1024, // 1MB максимальный размер поля
        fields: 10, // Максимум 10 полей
        parts: 20, // Максимум 20 частей
    }
})

// Middleware для проверки минимального размера файла
export const validateFileSize = (req: Request, res: Response, next: NextFunction) => {
    if (!req.file) {
        return next()
    }
    
    const minSize = 2 * 1024 // 2KB минимальный размер
    if (req.file.size < minSize) {
        return res.status(400).json({
            message: 'Файл слишком маленький. Минимальный размер: 2KB'
        })
    }
    
    next()
}

export default multerMiddleware
