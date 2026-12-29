const express = require('express');
const https = require('https');
const path = require('path');
const app = express();

const RAW_STATS_URL =
    process.env.STATS_SOURCE_URL ||
    'https://raw.githubusercontent.com/Dimasskuy/felizmunzz/stats-data/public/bot/stats.json';

app.get('/bot/stats.json', (req, res) => {
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const statsUrl = RAW_STATS_URL + (RAW_STATS_URL.includes('?') ? '&' : '?') + 'v=' + Date.now();
    https.get(statsUrl, { headers: { 'User-Agent': 'felizmunzz-bot-stats', 'Cache-Control': 'no-cache' } }, (upstream) => {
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

// Serve portfolio page for the /home route
app.get(['/home', '/home/'], (req, res) => {
    res.sendFile(path.join(__dirname, '../public/home.html'));
});

module.exports = app;
