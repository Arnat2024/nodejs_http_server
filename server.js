import http from 'node:http';
import { createLogger } from './logger.js';
import { serveStatic } from './fileHandler.js';

const PORT = 3000;

const sendError = (res, err, code = 500) => {
    if (!res.headersSent) {
        res.writeHead(code, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
    }
};

const server = http.createServer((req, res) => {
    createLogger(req, res);

    if (req.url === '/api/data' && req.method === 'POST') {
    let body = [];

    req.on('data', chunk => {
        body.push(chunk);
    });

    req.on('end', () => {
        try {
            // 1. Склеюємо чанки Buffers і перетворюємо на рядок
            const rawData = Buffer.concat(body).toString();
            
            // 2. Парсимо рядок у JSON (щоб перевірити валідність)
            const parsedData = JSON.parse(rawData);

            // 3. Встановлюємо правильний заголовок
            res.writeHead(200, { 'Content-Type': 'application/json' });
            
            // 4. Відправляємо результат назад (тепер змінна існує!)
            res.end(JSON.stringify({ 
                status: 'ok', 
                received: parsedData 
            }));
        } catch (err) {
            // Якщо клієнт прислав "битий" JSON - обробляємо помилку
            sendError(res, new Error('Invalid JSON format'), 400);
        }
    });
} else {
    serveStatic(req, res, sendError);
}
});
// 3. GRACEFUL SHUTDOWN: Коректне завершення роботи
process.on('SIGINT', () => {
    console.log('\n Зупинка сервера...');
    server.close(() => {
        console.log('Всі з\'єднання закрито. Процес завершено.');
        process.exit(0);
    });
});

server.listen(PORT, () => console.log(`Modular Server: http://localhost:${PORT}`));