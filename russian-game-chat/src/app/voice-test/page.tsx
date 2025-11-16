'use client';

import React from 'react';
import { SimpleVoiceTest } from '@/components/voice/SimpleVoiceTest';

export default function VoiceTestPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Voice Connection Test</h1>
      <p className="text-gray-600 mb-4">
        Use this page to test WebSocket connectivity and voice channel functionality
      </p>

      <div className="grid gap-6">
        <SimpleVoiceTest />

        <div className="p-4 border rounded-lg bg-blue-50">
          <h3 className="font-bold mb-2">Testing Instructions:</h3>
          <ol className="list-decimal list-inside space-y-1 text-sm">
            <li>Make sure Spring Boot backend is running on port 8080</li>
            <li>Click "Join Channel" to test WebSocket connection</li>
            <li>Check console for WebSocket connection logs</li>
            <li>Status should change to "joined" if successful</li>
            <li>Use "Leave Channel" to disconnect</li>
          </ol>
        </div>
      </div>
    </div>
  );
}