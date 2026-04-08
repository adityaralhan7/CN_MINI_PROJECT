import { io } from 'socket.io-client';

let socket;

export function getSocket() {
  if (!socket) {
    const baseUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
    socket = io(baseUrl, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
    });
  }

  return socket;
}
