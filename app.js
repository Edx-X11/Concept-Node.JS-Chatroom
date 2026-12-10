// WebSocket chatroom: `npm start`, then open http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const WS_PORT = 5555;                          // the page connects here
const HTTP_PORT = process.env.PORT || 3000;    // serves index.html + style.css

// ---- serve the chat page --------------------------------------------------------
const pages = { '/': 'index.html', '/index.html': 'index.html', '/style.css': 'style.css' };
http.createServer((req, res) => {
  const file = pages[req.url.split('?')[0]];
  if (!file) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Not found');
  }
  res.writeHead(200, { 'Content-Type': file.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8' });
  fs.createReadStream(path.join(__dirname, file)).pipe(res);
}).listen(HTTP_PORT, () => console.log(`Chat page: http://localhost:${HTTP_PORT}`));

// ---- chat server ----------------------------------------------------------------
const wss = new WebSocket.Server({ port: WS_PORT });

// Send to everyone, optionally except one client (the sender shows their own message)
function broadcast(message, except) {
  wss.clients.forEach((client) => {
    if (client !== except && client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

wss.on('connection', (ws) => {
  console.log('Client connected');
  let username = null;

  ws.send('Welcome to the chatroom! Please enter your username:');

  ws.on('message', (data) => {
    // ws delivers messages as Buffers: turn them into text first
    const text = data.toString().trim().slice(0, 500);
    if (!text) return;

    // the first message is the username
    if (!username) {
      username = text.slice(0, 32);
      ws.send(`Welcome, ${username}!`);
      broadcast(`${username} has joined the chat`, ws);
      return;
    }

    broadcast(`${username}: ${text}`, ws);
  });

  ws.on('close', () => {
    console.log(`Client ${username || '(no name yet)'} disconnected`);
    if (username) broadcast(`${username} has left the chat`);
  });

  // a client dropping out badly mustn't take the server down
  ws.on('error', (err) => console.error('Client error:', err.message));
});

console.log(`WebSocket server running on port ${WS_PORT}`);
