import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib'; // Для стиснення даних
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;

const MIME_TYPES = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpg'
};

const server = http.createServer((req, res) => {
    const startTime = process.hrtime();

    const sendError = (err, code = 500) => {
        console.error(`\x1b[31m[ERROR]\x1b[0m ${err.message}`);
        if (!res.headersSent) {
            res.writeHead(code, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
        }
    };

    res.on('finish', () => {
        const [s, ns] = process.hrtime(startTime);
        const ms = (s * 1000 + ns / 1e6).toFixed(2);
        console.log(`\x1b[32m[${req.method}]\x1b[0m ${req.url} - ${ms}ms`);
    });

    if (req.url === '/api/data' && req.method === 'POST') {
        let bodyChunks = [];
        req.on('data', chunk => bodyChunks.push(chunk));
        req.on('end', () => {
            try {
                const data = JSON.parse(Buffer.concat(bodyChunks).toString());
                res.writeHead(201, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ status: 'success', received: data }));
            } catch (e) {
                sendError(new Error('Invalid JSON'), 400);
            }
        });
    } else {
        // --- РОБОТА ЗІ СТАТИКОЮ + БЕЗПЕКА ---
        const relativePath = req.url === '/' ? 'index.html' : req.url;
        const filePath = path.join(__dirname, 'public', relativePath);
        
        // 1. ЗАХИСТ: Перевіряємо, чи шлях не виходить за межі папки public
        const resolvedPath = path.resolve(filePath);
        const publicDir = path.join(__dirname, 'public');

        if (!resolvedPath.startsWith(publicDir)) {
            return sendError(new Error('Forbidden'), 403);
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';

        // 2. СТИСНЕННЯ: Перевіряємо, чи підтримує браузер Gzip
        const acceptEncoding = req.headers['accept-encoding'] || '';
        const stream = fs.createReadStream(resolvedPath);

        stream.on('open', () => {
            if (acceptEncoding.includes('gzip') && (ext === '.html' || ext === '.js' || ext === '.css')) {
                // Використовуємо Transform Stream для стиснення на льоту
                res.writeHead(200, { 'Content-Type': contentType, 'Content-Encoding': 'gzip' });
                stream.pipe(zlib.createGzip()).pipe(res);
            } else {
                res.writeHead(200, { 'Content-Type': contentType });
                stream.pipe(res);
            }
        });

        stream.on('error', (err) => {
            sendError(new Error('Not Found'), 404);
        });
    }
});

// 3. GRACEFUL SHUTDOWN: Коректне завершення роботи
process.on('SIGINT', () => {
    console.log('\n Зупинка сервера...');
    server.close(() => {
        console.log(' Всі з\'єднання закрито. Процес завершено.');
        process.exit(0);
    });
});

server.listen(PORT, () => {
    console.log(`\x1b[36m Ultimate Server: http://localhost:${PORT}\x1b[0m`);
});