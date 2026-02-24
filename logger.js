export const createLogger = (req, res) => {
    const startTime = process.hrtime();

    res.on('finish', () => {
        const [s, ns] = process.hrtime(startTime);
        const ms = (s * 1000 + ns / 1e6).toFixed(2);
        const color = ms > 100 ? '\x1b[33m' : '\x1b[32m';
        console.log(`${color}[${req.method}]\x1b[0m ${req.url} - ${ms}ms - ${res.statusCode}`);
    });
};