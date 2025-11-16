'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { callService } from '@/lib/webrtc/CallService';
import { signalingService } from '@/lib/webrtc/SignalingService';
import { useCallStore } from '@/stores/call-store';
import { useAuthStore } from '@/stores/auth-store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Phone, Mic, Volume2, Wifi, Server, Users, MessageCircle } from 'lucide-react';

export const PrivateCallTest: React.FC = () => {
  const { user } = useAuthStore();
  const { currentCall } = useCallStore();
  const [status, setStatus] = useState<string>('🔍 Initializing test environment...');
  const [logs, setLogs] = useState<string[]>([]);
  const [targetUserId, setTargetUserId] = useState<string>('demo-user-2');
  const [targetUsername, setTargetUsername] = useState<string>('Demo Friend');
  const [wsStatus, setWsStatus] = useState<string>('disconnected');
  const logsEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [logs]);

  useEffect(() => {
    // Мониторим WebSocket соединение
    const updateWsStatus = () => {
      setWsStatus(signalingService.getConnectionState());
    };

    signalingService.on('connected', () => {
      setWsStatus('connected');
      addLog('✅ WebSocket signaling connected');
    });

    signalingService.on('disconnected', () => {
      setWsStatus('disconnected');
      addLog('❌ WebSocket signaling disconnected');
    });

    signalingService.on('error', (error) => {
      addLog(`❌ WebSocket error: ${error.message}`);
    });

    // Мониторим события звонков
    signalingService.on('incoming-call', (data) => {
      addLog(`📞 INCOMING CALL from ${data.from} (callId: ${data.callId})`);
    });

    signalingService.on('call-accepted', (data) => {
      addLog(`✅ CALL ACCEPTED by ${data.from}`);
    });

    signalingService.on('call-rejected', (data) => {
      addLog(`❌ CALL REJECTED by ${data.from}: ${data.reason}`);
    });

    signalingService.on('call-ended', (data) => {
      addLog(`📞 CALL ENDED by ${data.from}`);
    });

    signalingService.on('ice-candidate', (data) => {
      addLog(`🧊 ICE candidate from ${data.from}`);
    });

    // Мониторим изменения состояния звонка
    if (currentCall) {
      setStatus(`📞 Call: ${currentCall.status} with ${currentCall.friendName}`);

      switch (currentCall.status) {
        case 'calling':
          addLog(`🔄 Calling ${currentCall.friendName}...`);
          break;
        case 'incoming':
          addLog(`📞 Incoming call from ${currentCall.friendName}`);
          break;
        case 'active':
          addLog(`✅ Call connected with ${currentCall.friendName}`);
          break;
        case 'ended':
          addLog(`📞 Call ended with ${currentCall.friendName}`);
          break;
        case 'rejected':
          addLog(`❌ Call rejected by ${currentCall.friendName}`);
          break;
      }
    }

    return () => {
      // Cleanup listeners
      signalingService.off('connected', updateWsStatus);
      signalingService.off('disconnected', updateWsStatus);
    };
  }, [currentCall]);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev.slice(-14), `${timestamp}: ${message}`]);
    setStatus(message);
    console.log(`[PrivateCallTest] ${message}`);
  };

  const testFullCallFlow = async () => {
    if (!targetUserId || !targetUsername) {
      addLog('❌ Please enter target user ID and username');
      return;
    }

    try {
      addLog('🔄 Step 1: Checking WebSocket connection...');

      if (wsStatus !== 'connected') {
        addLog('🔄 WebSocket not connected, attempting to connect...');
        await signalingService.connect();
      }

      addLog('✅ WebSocket: ' + wsStatus);

      addLog('🔄 Step 2: Checking WebRTC configuration...');
      const configResponse = await fetch('/api/webrtc/config');
      if (!configResponse.ok) throw new Error('WebRTC config unavailable');
      const config = await configResponse.json();
      addLog(`✅ WebRTC: ${config.iceServers?.length || 0} ICE servers`);

      addLog('🔄 Step 3: Testing media permissions...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const tracks = stream.getTracks();
      tracks.forEach(track => track.stop());
      addLog(`✅ Microphone: ${tracks.length} track(s) available`);

      addLog('🔄 Step 4: Starting test call...');
      addLog(`📞 Calling ${targetUsername} (${targetUserId})...`);

      await callService.startCall(targetUserId, targetUsername);
      addLog('✅ Call offer sent - waiting for signaling...');

    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
      console.error('Test call error:', error);
    }
  };

  const testMediaDevices = async () => {
    try {
      addLog('🔄 Checking media devices...');
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter(d => d.kind === 'audioinput');
      const audioOutputs = devices.filter(d => d.kind === 'audiooutput');

      addLog(`🎤 Audio inputs: ${audioInputs.length}`);
      addLog(`🔊 Audio outputs: ${audioOutputs.length}`);

      audioInputs.forEach((device, index) => {
        addLog(`   ${index + 1}. ${device.label || 'Unknown microphone'}`);
      });

      if (audioInputs.length > 0) {
        addLog('✅ Media devices detected and accessible');
      } else {
        addLog('❌ No audio input devices found');
      }
    } catch (error: any) {
      addLog(`❌ Failed to enumerate media devices: ${error.message}`);
    }
  };

  const testWebSocketConnection = async () => {
    try {
      addLog('🔄 Testing WebSocket connection...');

      if (wsStatus === 'connected') {
        addLog('✅ WebSocket already connected');
        return;
      }

      addLog('🔄 Connecting to signaling server...');
      await signalingService.connect();

      // Test message
      setTimeout(() => {
        if (wsStatus === 'connected') {
          addLog('✅ WebSocket connection test passed');
        } else {
          addLog('❌ WebSocket connection failed');
        }
      }, 1000);

    } catch (error: any) {
      addLog(`❌ WebSocket connection error: ${error.message}`);
    }
  };

  const simulateIncomingCall = () => {
    addLog('🔄 Simulating incoming call...');

    // Создаем mock входящий звонок для тестирования UI
    useCallStore.getState().setCallState({
      callId: 'test-call-' + Date.now(),
      friendId: 'demo-user-2',
      friendName: 'Demo Friend',
      status: 'incoming',
      isInitiator: false,
      localStream: null,
      remoteStream: null,
      startTime: Date.now()
    });

    addLog('📞 Incoming call simulation created - check call interface');
  };

  const clearCall = () => {
    useCallStore.getState().resetCall();
    addLog('🗑️ Call state cleared');
  };

  const clearLogs = () => {
    setLogs([]);
    addLog('📋 Logs cleared');
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Phone className="h-6 w-6" />
          Private Call Test
          {currentCall && (
            <Badge variant={
              currentCall.status === 'active' ? 'default' :
              currentCall.status === 'calling' ? 'secondary' :
              currentCall.status === 'incoming' ? 'destructive' : 'outline'
            }>
              {currentCall.status.toUpperCase()}
            </Badge>
          )}
          <Badge variant={wsStatus === 'connected' ? 'default' : 'secondary'} className="ml-auto">
            WS: {wsStatus}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Статус */}
        <div className="p-3 bg-gray-50 rounded-lg border">
          <p className="text-sm font-mono">{status}</p>
        </div>

        {/* Поля ввода для тестового пользователя */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-xs font-medium">Target User ID</label>
            <Input
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              placeholder="demo-user-2"
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">Target Username</label>
            <Input
              value={targetUsername}
              onChange={(e) => setTargetUsername(e.target.value)}
              placeholder="Demo Friend"
              className="h-8 text-xs"
            />
          </div>
        </div>

        {/* Логи */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-xs font-medium">Debug Logs</label>
            <Button onClick={clearLogs} variant="outline" size="sm" className="h-6 text-xs">
              Clear
            </Button>
          </div>
          <div className="p-3 bg-black text-green-400 rounded-lg border font-mono text-xs h-32 overflow-y-auto">
            {logs.length === 0 ? (
              <div className="text-gray-500">No logs yet. Run tests to see output...</div>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="leading-5">{log}</div>
              ))
            )}
            <div ref={logsEndRef} />
          </div>
        </div>

        {/* Кнопки тестирования */}
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={testMediaDevices} variant="outline" size="sm">
            <Mic className="w-4 h-4 mr-2" />
            Test Devices
          </Button>
          <Button onClick={testWebSocketConnection} variant="outline" size="sm">
            <Wifi className="w-4 h-4 mr-2" />
            Test WS
          </Button>
          <Button onClick={simulateIncomingCall} variant="outline" size="sm">
            <MessageCircle className="w-4 h-4 mr-2" />
            Simulate Call
          </Button>
          <Button onClick={clearCall} variant="outline" size="sm">
            Clear Call
          </Button>
          <Button onClick={testFullCallFlow} className="col-span-2 bg-blue-600 hover:bg-blue-700">
            <Phone className="w-4 h-4 mr-2" />
            Start Test Call
          </Button>
        </div>

        {/* Информация о системе */}
        <div className="grid grid-cols-4 gap-2 text-xs text-gray-600">
          <div className="flex items-center gap-1">
            <Server className="w-3 h-3" />
            <span>Backend</span>
          </div>
          <div className="flex items-center gap-1">
            <Wifi className="w-3 h-3" />
            <span>WebRTC</span>
          </div>
          <div className="flex items-center gap-1">
            <Volume2 className="w-3 h-3" />
            <span>TURN</span>
          </div>
          <div className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            <span>Signaling</span>
          </div>
        </div>

        <div className="text-xs text-gray-500 space-y-1 border-t pt-2">
          <p><strong>Тестируем:</strong> Полный цикл приватного звонка через WebRTC</p>
          <p><strong>Требуется:</strong> Два пользователя для реального тестирования</p>
          <p><strong>Проверка:</strong> WebSocket → ICE servers → Media devices → Signaling</p>
        </div>
      </CardContent>
    </Card>
  );
};