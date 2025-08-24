import { NextFunction, Request, Response } from 'express'
import fs from 'fs'
import { safePath } from '../utils/path-guard'

export default function serveStatic(baseDir: string) {
    return (req: Request, res: Response, next: NextFunction) => {
        // Пропускаем API запросы - они не должны обрабатываться как статические файлы
        if (req.path.startsWith('/api/')) {
            return next()
        }
        
        // Безопасно определяем полный путь к запрашиваемому файлу
        const filePath = safePath(baseDir, req.path)
        
        // Если путь небезопасен, отклоняем запрос
        if (!filePath) {
            return res.status(403).json({ 
                error: 'Недопустимый путь к файлу' 
            })
        }

        // Проверяем, существует ли файл
        fs.access(filePath, fs.constants.F_OK, (err) => {
            if (err) {
                // Файл не существует отдаем дальше мидлварам
                return next()
            }
            // Файл существует, отправляем его клиенту
            return res.sendFile(filePath, (sendErr) => {
                if (sendErr) {
                    next(sendErr)
                }
            })
        })
    }
}
