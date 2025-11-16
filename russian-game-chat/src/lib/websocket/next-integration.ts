// src/lib/websocket/next-integration.ts
import { Server } from 'http';
import { webSocketServer } from './server';

let isInitialized = false;

export function initializeWebSocket(server: Server) {
  if (isInitialized) return;

  webSocketServer.initialize(server);
  isInitialized = true;
}

// Для использования в custom server или middleware