const https = require('https');

const RAW_URL =
  process.env.STATS_SOURCE_URL ||
  'https://raw.githubusercontent.com/Dimasskuy/felizmunzz/stats-data/public/bot/stats.json';

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
  https
    .get(RAW_URL, { headers: { 'User-Agent': 'felizmunzz-bot-stats' } }, (upstream) => {
      if (upstream.statusCode !== 200) {
        upstream.resume();
        res.status(502).json({ error: 'stats unavailable' });
        return;
      }
      let body = '';
      upstream.setEncoding('utf8');
      upstream.on('data', (chunk) => {
        body += chunk;
      });
      upstream.on('end', () => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.status(200).send(body);
      });
    })
    .on('error', () => {
      res.status(502).json({ error: 'stats unavailable' });
    });
};
