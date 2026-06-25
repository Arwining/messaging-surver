// backend/index.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Store private chats: { chatId: Set of socket IDs }
const privateChats = {};

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    socket.on('join-public', () => {
        socket.join('public');
        console.log(socket.id, 'joined public chat');
    });

    socket.on('join-private', (chatId) => {
        socket.join(`private-${chatId}`);
        // store socket in chat group
        if (!privateChats[chatId]) {
            privateChats[chatId] = new Set();
        }
        privateChats[chatId].add(socket.id);
        console.log(socket.id, 'joined private chat', chatId);
    });

    socket.on('send-public', (encryptedMessage) => {
        // broadcast to public chat
        io.to('public').emit('receive-public', encryptedMessage);
    });

    socket.on('send-private', ({ chatId, encryptedMessage }) => {
        io.to(`private-${chatId}`).emit('receive-private', encryptedMessage);
    });

    socket.on('disconnect', () => {
        console.log('A user disconnected:', socket.id);
        // Remove from all private chats
        for (const chatId in privateChats) {
            privateChats[chatId].delete(socket.id);
        }
    });
});

server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});