const express = require('express');
const https = require('https');
const path = require('path');
const app = express();

const RAW_STATS_URL =
    process.env.STATS_SOURCE_URL ||
    'https://raw.githubusercontent.com/Dimasskuy/felizmunzz/stats-data/public/bot/stats.json';

app.get('/bot/stats.json', (req, res) => {
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    https.get(RAW_STATS_URL, { headers: { 'User-Agent': 'felizmunzz-bot-stats' } }, (upstream) => {
        if (upstream.statusCode !== 200) {
            upstream.resume();
            res.status(502).json({ error: 'stats unavailable' });
            return;
        }
        upstream.setEncoding('utf8');
        let body = '';
        upstream.on('data', (chunk) => { body += chunk; });
        upstream.on('end', () => res.status(200).send(body));
    }).on('error', () => {
        res.status(502).json({ error: 'stats unavailable' });
    });
});

// Set the public directory to serve static files
app.use(express.static(path.join(__dirname, '../public')));

// Serve index.html for the root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Serve chat.html for the /chat route
app.get('/chat', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/chat.html'));
});

module.exports = app;
