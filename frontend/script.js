const socket = io();

const chatContainer = document.getElementById('chatContainer');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const allChatBtn = document.getElementById('allChatBtn');
const privateChatBtn = document.getElementById('privateChatBtn');

let currentChat = 'public'; // or 'private'
let chatId = null; // for private chats

// Generate a simple symmetric key for demo (In real app, use proper E2EE)
const keyMaterial = window.crypto.subtle.generateKey(
  { name: "AES-GCM", length: 256 },
  true,
  ["encrypt", "decrypt"]
);

let cryptoKey;

keyMaterial.then((key) => {
  cryptoKey = key;
});

// Utility functions for encryption/decryption
async function encryptMessage(message) {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoder = new TextEncoder();
  const encryptedContent = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv },
    cryptoKey,
    encoder.encode(message)
  );
  // Combine iv and encrypted content
  const buffer = new Uint8Array(iv.byteLength + encryptedContent.byteLength);
  buffer.set(iv, 0);
  buffer.set(new Uint8Array(encryptedContent), iv.byteLength);
  return btoa(String.fromCharCode(...buffer));
}

async function decryptMessage(data) {
  const dataBytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  const iv = dataBytes.slice(0, 12);
  const encryptedContent = dataBytes.slice(12);
  const decrypted = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv },
    cryptoKey,
    encryptedContent
  );
  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}

// Join all chat mode
document.getElementById('allChatBtn').onclick = () => {
  socket.emit('join-public');
  currentChat = 'public';
  chatId = null;
  appendMessage('System', 'Joined all chat.');
};

// Join private chat (simple example)
document.getElementById('privateChatBtn').onclick = () => {
  const id = prompt('Enter private chat ID:');
  if (id) {
    socket.emit('join-private', id);
    currentChat = 'private';
    chatId = id;
    appendMessage('System', `Joined private chat: ${id}`);
  }
};

sendBtn.onclick = async () => {
  const message = messageInput.value;
  if (!message) return;
  const encryptedMsg = await encryptMessage(message);
  if (currentChat === 'public') {
    socket.emit('send-public', encryptedMsg);
  } else if (currentChat === 'private') {
    socket.emit('send-private', { chatId, encryptedMessage: encryptedMsg });
  }
  messageInput.value = '';
};

socket.on('receive-public', async (encryptedMsg) => {
  const decrypted = await decryptMessage(encryptedMsg);
  appendMessage('Public', decrypted);
});

socket.on('receive-private', async (encryptedMsg) => {
  const decrypted = await decryptMessage(encryptedMsg);
  appendMessage(`Private (${chatId})`, decrypted);
});

function appendMessage(sender, message) {
  const msgDiv = document.createElement('div');
  msgDiv.innerText = `${sender}: ${message}`;
  chatContainer.appendChild(msgDiv);
  chatContainer.scrollTop = chatContainer.scrollHeight;
}