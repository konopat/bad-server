import { errors } from 'celebrate'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import 'dotenv/config'
import express, { json, urlencoded } from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import path from 'path'
import fs from 'fs'
import { DB_ADDRESS, ORIGIN_ALLOW } from './config'
import errorHandler from './middlewares/error-handler'
import { apiLimiter } from './middlewares/rate-limit'
import { securityHeaders, sanitizeJsonResponse } from './middlewares/security'
import { initCSRF, generateCSRFToken } from './middlewares/csrf'

import routes from './routes'

const { PORT = 3000 } = process.env
const app = express()

// Настройка trust proxy для корректной работы rate limiting за nginx
app.set('trust proxy', 1)

// Настройка безопасности с helmet
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:", "http://localhost", "http://localhost:3000"],
            connectSrc: ["'self'", "http://localhost", "http://localhost:3000"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"],
        },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }, // Разрешаем cross-origin для изображений
}))

// Защита от DDoS атак - мягкий rate limiter для обычных запросов
app.use(apiLimiter)

// Добавляем дополнительные заголовки безопасности
app.use(securityHeaders)
app.use(sanitizeJsonResponse)

app.use(cookieParser())

app.use(cors({ origin: ORIGIN_ALLOW, credentials: true }));

// Настройка статических файлов с правильными заголовками для изображений
app.use('/images', (_, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
    res.setHeader('Access-Control-Allow-Origin', '*')
    next()
}, express.static(path.join(__dirname, 'public/images')))

// Остальные статические файлы
app.use(express.static(path.join(__dirname, 'public')));

// Ограничения на размер request body для защиты от переполнения буфера
app.use(urlencoded({ 
    extended: true, 
    limit: '1mb',  // Максимум 1MB для URL-encoded данных
    parameterLimit: 20 // Максимум 20 параметров
}))
app.use(json({ 
    limit: '1mb' // Максимум 1MB для JSON данных
}))

// Инициализация CSRF защиты только для определенных маршрутов
app.use((req, res, next) => {
    // Применяем CSRF только к маршрутам, которые в этом нуждаются
    if (req.method === 'GET' && req.path === '/csrf-token') {
        try {
            initCSRF(req, res, next)
            generateCSRFToken(req, res, next)
        } catch (error) {
            next()
        }
    } else {
        next()
    }
})

app.options('*', cors())
app.use(routes)
app.use(errors())
app.use(errorHandler)

// eslint-disable-next-line no-console

const bootstrap = async () => {
    try {
        // Создаем необходимые директории
        const tempDir = path.join(__dirname, 'public', process.env.UPLOAD_PATH_TEMP || 'temp')
        const uploadDir = path.join(__dirname, 'public', process.env.UPLOAD_PATH || 'images')
        
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true })
        }
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true })
        }
        
        await mongoose.connect(DB_ADDRESS)
        await app.listen(PORT, () => console.log('ok'))
    } catch (error) {
        console.error(error)
    }
}

bootstrap()
