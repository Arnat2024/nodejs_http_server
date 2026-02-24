import fs from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MIME_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

export const serveStatic = (req, res, sendError) => {
    const relativePath = req.url === '/' ? 'index.html' : req.url;
    const filePath = path.join(__dirname, 'public', relativePath);
    const resolvedPath = path.resolve(filePath);

    // Безпека (Path Traversal)
    if (!resolvedPath.startsWith(path.join(__dirname, 'public'))) {
        return sendError(res, new Error('Forbidden'), 403);
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const stream = fs.createReadStream(resolvedPath);

    stream.on('open', () => {
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        stream.pipe(res);
    });

    stream.on('error', () => sendError(res, new Error('Not Found'), 404));
};