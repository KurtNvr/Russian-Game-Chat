// src/components/test/WebSocketMonitor.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Wifi, WifiOff, RefreshCw, MessageSquare } from 'lucide-react';

export const WebSocketMonitor: React.FC = () => {
  const [wsStatus, setWsStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [messages, setMessages] = useState<string[]>([]);
  const [connectionTime, setConnectionTime] = useState<number | null>(null);

  const checkWebSocketStatus = () => {
    // Проверяем наличие активного WebSocket соединения
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080/ws';

    try {
      const testWs = new WebSocket(wsUrl);

      testWs.onopen = () => {
        setWsStatus('connected');
        setConnectionTime(Date.now());
        testWs.close();
      };

      testWs.onerror = () => {
        setWsStatus('error');
      };

      testWs.onclose = () => {
        // Не меняем статус, т.к. это тестовое соединение
      };

      setTimeout(() => {
        if (testWs.readyState !== WebSocket.OPEN) {
          setWsStatus('error');
          testWs.close();
        }
      }, 3000);

    } catch (error) {
      setWsStatus('error');
    }
  };

  const simulateSignalingMessage = () => {
    const newMessage = `🧪 Test signaling message - ${new Date().toLocaleTimeString()}`;
    setMessages(prev => [...prev.slice(-9), newMessage]);
  };

  useEffect(() => {
    checkWebSocketStatus();

    // Периодическая проверка статуса
    const interval = setInterval(checkWebSocketStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wifi className="h-5 w-5" />
          WebSocket Monitor
          <Badge
            variant={
              wsStatus === 'connected' ? 'default' :
              wsStatus === 'connecting' ? 'secondary' :
              'destructive'
            }
          >
            {wsStatus === 'connected' ? 'Connected' :
             wsStatus === 'connecting' ? 'Connecting' :
             wsStatus === 'error' ? 'Error' : 'Disconnected'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button onClick={checkWebSocketStatus} variant="outline" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Check Status
          </Button>
          <Button onClick={simulateSignalingMessage} variant="outline" size="sm">
            <MessageSquare className="w-4 h-4 mr-2" />
            Test Message
          </Button>
        </div>

        <div className="p-3 bg-gray-100 rounded-lg text-sm">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>URL: <code>ws://localhost:8080/ws</code></div>
            <div>Protocol: WebSocket</div>
            <div>Status: {wsStatus}</div>
            <div>
              {connectionTime && (
                <>Uptime: {Math.round((Date.now() - connectionTime) / 1000)}s</>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-sm font-medium">Recent Messages:</h4>
          <div className="bg-black text-green-400 p-2 rounded font-mono text-xs h-24 overflow-y-auto">
            {messages.length === 0 ? (
              <div className="text-gray-500">No messages yet...</div>
            ) : (
              messages.map((msg, index) => (
                <div key={index}>{msg}</div>
              ))
            )}
          </div>
        </div>

        {wsStatus === 'error' && (
          <div className="p-3 bg-red-50 border border-red-200 rounded">
            <p className="text-red-800 text-sm">
              ❌ WebSocket connection failed. Check:
            </p>
            <ul className="text-red-700 text-xs mt-1 list-disc list-inside">
              <li>Spring Boot server running on port 8080</li>
              <li>WebSocket endpoint configured</li>
              <li>No firewall blocking connection</li>
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};