// Plain TCP chatroom (terminal version): `npm run start:tcp`, then `npm run client:tcp` in other terminals
const net = require('net');

const server = net.createServer();
const PORT = 5556;   // 5555 is used by the WebSocket server (app.js)
const clients = [];

function broadcast(message, except) {
  clients.forEach((c) => {
    if (c !== except && c.username) c.write(message + '\n');
  });
}

server.on('connection', (client) => {
  console.log('Client connected');
  client.username = null;
  clients.push(client);

  client.write('Welcome to the chatroom!\nPlease enter your username: ');

  client.on('data', (data) => {
    // one chunk can hold several lines; handle each
    data.toString().split(/\r?\n/).forEach((line) => {
      const text = line.trim();
      if (!text) return;

      if (!client.username) {
        client.username = text.slice(0, 32);
        client.write(`Welcome, ${client.username}!\n`);
        broadcast(`User ${client.username} has joined the chat`, client);
        return;
      }

      const message = `${client.username}: ${text.slice(0, 500)}`;
      console.log(message);
      broadcast(message, client);
    });
  });

  // 'close' fires for normal and abrupt disconnects alike
  client.on('close', () => {
    console.log(`Client ${client.username || '(no name yet)'} disconnected`);
    const i = clients.indexOf(client);
    if (i !== -1) clients.splice(i, 1);
    if (client.username) broadcast(`User ${client.username} has left the chat`);
  });

  // without this, a client that drops out badly (ECONNRESET) crashes the whole server
  client.on('error', (err) => console.error(`Client error: ${err.message}`));
});

server.listen(PORT, () => {
  console.log(`TCP chat server running on port ${PORT}`);
});
