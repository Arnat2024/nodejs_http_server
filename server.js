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
        // Логіка для API (можна теж винести в окремий файл api.js)
        let body = [];
        req.on('data', chunk => body.push(chunk));
        req.on('end', () => {
            res.end(JSON.stringify({ status: 'ok' }));
        });
    } else {
        serveStatic(req, res, sendError);
    }
});

server.listen(PORT, () => console.log(`🚀 Modular Server: http://localhost:${PORT}`));