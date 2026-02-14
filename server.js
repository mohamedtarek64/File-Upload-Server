console.log('Initializing server...');

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3000;
const UPLOAD_DIR = path.join(__dirname, 'uploads');

try {
    // Ensure upload directory exists
    if (!fs.existsSync(UPLOAD_DIR)) {
        console.log(`Creating upload directory: ${UPLOAD_DIR}`);
        fs.mkdirSync(UPLOAD_DIR);
    }
} catch (err) {
    console.error('Error creating upload directory:', err);
    process.exit(1);
}

const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;

    // CORS headers for development convenience, though typically served from same origin
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-File-Name');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    if (pathname === '/' && req.method === 'GET') {
        serveStaticFile(res, 'index.html', 'text/html');
    } else if (pathname === '/style.css' && req.method === 'GET') {
        serveStaticFile(res, 'style.css', 'text/css');
    } else if (pathname === '/script.js' && req.method === 'GET') {
        serveStaticFile(res, 'script.js', 'text/javascript');
    } else if (pathname === '/upload' && req.method === 'POST') {
        handleFileUpload(req, res);
    } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
    }
});

function serveStaticFile(res, filename, contentType) {
    const filePath = path.join(__dirname, filename);
    const stream = fs.createReadStream(filePath);

    stream.on('error', () => {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('File not found');
    });

    res.writeHead(200, { 'Content-Type': contentType });
    stream.pipe(res);
}

function handleFileUpload(req, res) {
    // We expect the client to send the filename in a specific header
    // This allows us to handle raw binary streams without multipart parsing
    const filename = req.headers['x-file-name'] || `upload-${Date.now()}.bin`;
    // Sanitize filename to prevent directory traversal
    const safeFilename = path.basename(filename);
    const filePath = path.join(UPLOAD_DIR, safeFilename);

    console.log(`Starting upload for: ${safeFilename}`);

    const writeStream = fs.createWriteStream(filePath);

    // Pipe the request stream directly to the file stream
    // This is the most efficient way to handle large files in Node.js
    req.pipe(writeStream);

    writeStream.on('finish', () => {
        console.log(`Upload completed: ${safeFilename}`);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: 'Upload successful', filename: safeFilename }));
    });

    writeStream.on('error', (err) => {
        console.error('Upload error:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: 'Upload failed', error: err.message }));
    });

    req.on('error', (err) => {
        console.error('Request error:', err);
        writeStream.destroy(); // Stop writing if request fails
        // Clean up partial file
        fs.unlink(filePath, () => { });
    });
}

server.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
    console.log(`Uploads will be saved to: ${UPLOAD_DIR}`);
});
