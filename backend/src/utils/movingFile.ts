import { existsSync, rename } from 'fs'
import { basename } from 'path'
import { isSafeFileName, safePath } from './path-guard'

function movingFile(imagePath: string, from: string, to: string) {
    const fileName = basename(imagePath)
    
    // Проверяем безопасность имени файла
    if (!isSafeFileName(fileName)) {
        throw new Error('Небезопасное имя файла')
    }
    
    // Безопасно создаем пути
    const imagePathTemp = safePath(from, fileName)
    const imagePathPermanent = safePath(to, fileName)
    
    if (!imagePathTemp || !imagePathPermanent) {
        throw new Error('Небезопасный путь к файлу')
    }
    
    if (!existsSync(imagePathTemp)) {
        throw new Error('Ошибка при сохранении файла')
    }

    rename(imagePathTemp, imagePathPermanent, (err) => {
        if (err) {
            throw new Error('Ошибка при сохранении файла')
        }
    })
}

export default movingFile
