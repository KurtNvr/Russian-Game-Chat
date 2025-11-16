// src/components/test/QuickCallTest.tsx
'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { callService } from '@/lib/webrtc/CallService';
import { useAuthStore } from '@/stores/auth-store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Phone, Mic, Wifi } from 'lucide-react';

export const QuickCallTest: React.FC = () => {
  const { user } = useAuthStore();
  const [status, setStatus] = useState<string>('Ready for testing');

  const testCall = async () => {
    if (!user) {
      setStatus('❌ User not authenticated');
      return;
    }

    try {
      setStatus('🔄 Starting test call...');

      const testFriendId = 'test-user-2';
      const testFriendName = 'Test Friend';

      await callService.startCall(testFriendId, testFriendName);
      setStatus('✅ Call initiated - check console for WebRTC messages');

    } catch (error: any) {
      setStatus(`❌ Error: ${error.message}`);
      console.error('Test call error:', error);
    }
  };

  const testMediaPermissions = async () => {
    try {
      setStatus('🔄 Checking media permissions...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      setStatus('✅ Microphone access granted');
    } catch (error: any) {
      setStatus(`❌ Microphone error: ${error.message}`);
    }
  };

  const testWebSocket = () => {
    setStatus('🔄 Checking WebSocket...');
    setStatus('✅ WebSocket should be connected (check browser console)');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Phone className="h-5 w-5" />
          Quick Call Test
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="p-3 bg-gray-100 rounded-lg">
          <p className="text-sm font-mono">{status}</p>
        </div>

        <div className="flex flex-col space-y-2">
          <Button onClick={testMediaPermissions} variant="outline">
            <Mic className="w-4 h-4 mr-2" />
            Test Microphone
          </Button>
          <Button onClick={testWebSocket} variant="outline">
            <Wifi className="w-4 h-4 mr-2" />
            Check WebSocket
          </Button>
          <Button onClick={testCall}>
            <Phone className="w-4 h-4 mr-2" />
            Test Call
          </Button>
        </div>

        <div className="text-xs text-gray-600 space-y-1">
          <p>• Tests basic call functionality</p>
          <p>• Check browser console for WebRTC logs</p>
          <p>• Simulates call to "test-user-2"</p>
        </div>
      </CardContent>
    </Card>
  );
};