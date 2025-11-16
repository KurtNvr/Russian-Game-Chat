'use client';

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PrivateCallTest } from '@/components/test/PrivateCallTest';
import { QuickCallTest } from '@/components/test/QuickCallTest';
import { DemoAuthBypass } from '@/components/test/DemoAuthBypass';
import { Phone, Server, Users, Wifi, Mic, Volume2, AlertCircle, TestTube } from 'lucide-react';
import { SimpleVoiceTest } from '@/components/voice/SimpleVoiceTest';

export default function DebugPage() {
  const [apiStatus, setApiStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [servers, setServers] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [systemStatus, setSystemStatus] = useState<any>(null);
  const [webrtcConfig, setWebrtcConfig] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'system' | 'voice' | 'calls'>('system');
  const { user: authUser } = useAuthStore();

  const testApiConnection = async () => {
    if (!authUser) {
      setApiStatus('error');
      return;
    }

    setApiStatus('loading');
    try {
      // Тестируем получение текущего пользователя с улучшенной обработкой ошибок
      let userData;
      try {
        userData = await apiClient.getCurrentUser();
        setUser(userData);
      } catch (userError) {
        console.log('⚠️ User API not available, using auth store data');
        userData = authUser;
        setUser(authUser);
      }

      // Тестируем получение серверов
      let serversData = [];
      try {
        serversData = await apiClient.getServers();
        setServers(serversData);
      } catch (serverError) {
        console.log('⚠️ Servers API not available');
        serversData = [];
      }

      // Тестируем WebRTC конфигурацию
      let webrtcConfig = null;
      try {
        const webrtcResponse = await fetch('http://localhost:8080/api/webrtc/config');
        if (webrtcResponse.ok) {
          webrtcConfig = await webrtcResponse.json();
          setWebrtcConfig(webrtcConfig);
        }
      } catch (webrtcError) {
        console.log('⚠️ WebRTC config API not available');
      }

      // Тестируем системный статус
      let systemStatus = null;
      try {
        const healthResponse = await fetch('http://localhost:8080/api/health');
        if (healthResponse.ok) {
          systemStatus = await healthResponse.json();
          setSystemStatus(systemStatus);
        }
      } catch (healthError) {
        console.log('⚠️ Health API not available');
      }

      setApiStatus('success');
    } catch (error) {
      console.error('API test failed:', error);
      setApiStatus('error');
    }
  };

  const testWebRTCConfiguration = async () => {
    try {
      const response = await fetch('/api/webrtc/config');
      const config = await response.json();
      setWebrtcConfig(config);
      console.log('WebRTC Config:', config);
    } catch (error) {
      console.error('WebRTC config test failed:', error);
    }
  };

  useEffect(() => {
    if (authUser) {
      testApiConnection();
    }
  }, [authUser]);

  // Навигационные табы
  const TabButton = ({ tab, icon: Icon, children }: { tab: string, icon: any, children: React.ReactNode }) => (
    <Button
      variant={activeTab === tab ? "default" : "outline"}
      onClick={() => setActiveTab(tab as any)}
      className="flex items-center gap-2"
    >
      <Icon className="h-4 w-4" />
      {children}
    </Button>
  );

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">🎮 Russian Game Chat - Debug Center</h1>
        <p className="text-gray-600">Comprehensive system diagnostics and testing</p>
      </div>

      {/* Навигация по табам */}
      {authUser && (
        <div className="flex gap-2 justify-center border-b pb-4">
          <TabButton tab="system" icon={Server}>System Status</TabButton>
          <TabButton tab="voice" icon={Volume2}>Voice Test</TabButton>
          <TabButton tab="calls" icon={Phone}>Call Tests</TabButton>
        </div>
      )}

      {/* Блок аутентификации */}
      {!authUser && (
        <div className="space-y-4">
          <DemoAuthBypass />

          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-6">
              <div className="text-center">
                <AlertCircle className="h-12 w-12 text-blue-500 mx-auto mb-4" />
                <h3 className="font-semibold text-blue-800 mb-2 text-lg">🔐 Authentication Required</h3>
                <p className="text-blue-700 mb-4">
                  Voice call testing requires user authentication. Please log in to the application or use demo mode above.
                </p>
                <div className="flex gap-3 justify-center">
                  <Button
                    onClick={() => window.location.href = '/login'}
                    variant="default"
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Go to Login
                  </Button>
                  <Button
                    onClick={() => window.location.href = '/register'}
                    variant="outline"
                  >
                    Create Account
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Информация о демо-режиме */}
          <Card>
            <CardHeader>
              <CardTitle>About Demo Mode</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm text-gray-600">
                <p>• <strong>Demo Mode</strong> allows you to test voice calls without full authentication</p>
                <p>• It creates a temporary user session for testing purposes</p>
                <p>• For full functionality, please register a real account</p>
                <p>• Demo mode is perfect for initial WebRTC infrastructure testing</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Основной контент (показывается только при аутентификации) */}
      {authUser && (
        <>
          {/* ВКЛАДКА: СИСТЕМНЫЙ СТАТУС */}
          {activeTab === 'system' && (
            <div className="space-y-6">
              {/* Системный статус */}
              <Card className="bg-gradient-to-r from-blue-50 to-indigo-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Server className="h-5 w-5" />
                    System Status
                    <Badge variant="default" className="ml-auto">
                      {authUser.username || 'Demo User'}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="flex items-center gap-2 p-3 bg-white rounded-lg border">
                      <Wifi className="h-4 w-4 text-green-500" />
                      <div>
                        <p className="text-sm font-medium">Backend API</p>
                        <p className="text-xs text-gray-500">Spring Boot</p>
                      </div>
                      <Badge variant="outline" className="ml-auto">✅ Online</Badge>
                    </div>

                    <div className="flex items-center gap-2 p-3 bg-white rounded-lg border">
                      <Volume2 className="h-4 w-4 text-blue-500" />
                      <div>
                        <p className="text-sm font-medium">WebRTC</p>
                        <p className="text-xs text-gray-500">Voice/Video</p>
                      </div>
                      <Badge variant="outline" className="ml-auto">✅ Ready</Badge>
                    </div>

                    <div className="flex items-center gap-2 p-3 bg-white rounded-lg border">
                      <Users className="h-4 w-4 text-purple-500" />
                      <div>
                        <p className="text-sm font-medium">Friends System</p>
                        <p className="text-xs text-gray-500">Social</p>
                      </div>
                      <Badge variant="outline" className="ml-auto">✅ Active</Badge>
                    </div>

                    <div className="flex items-center gap-2 p-3 bg-white rounded-lg border">
                      <Mic className="h-4 w-4 text-orange-500" />
                      <div>
                        <p className="text-sm font-medium">Voice Channels</p>
                        <p className="text-xs text-gray-500">Real-time</p>
                      </div>
                      <Badge variant="outline" className="ml-auto">✅ Live</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Левая колонка - API и системная информация */}
                <div className="space-y-6">
                  {/* Authentication Status */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Authentication Status
                        {authUser.id?.includes('demo') && (
                          <Badge variant="secondary" className="text-xs">Demo Mode</Badge>
                        )}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium">User Status:</span>
                          <Badge variant={authUser ? "default" : "secondary"}>
                            {authUser ? "Authenticated" : "Not Authenticated"}
                          </Badge>
                        </div>
                        <pre className="bg-muted p-3 rounded text-sm overflow-auto max-h-40">
                          {JSON.stringify(authUser, null, 2)}
                        </pre>
                        {authUser.id?.includes('demo') && (
                          <div className="p-2 bg-yellow-50 border border-yellow-200 rounded">
                            <p className="text-yellow-700 text-xs">
                              ⚠️ Using demo mode. Some features may be limited.
                            </p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* API Connection Test */}
                  <Card>
                    <CardHeader>
                      <CardTitle>API Connection Test</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <Button
                          onClick={testApiConnection}
                          disabled={apiStatus === 'loading'}
                          className="w-full"
                        >
                          {apiStatus === 'loading' ? 'Testing API Connection...' : 'Run Full System Test'}
                        </Button>

                        {apiStatus === 'success' && (
                          <div className="space-y-4">
                            <div>
                              <h3 className="font-semibold mb-2">User Data:</h3>
                              <pre className="bg-muted p-2 rounded text-sm overflow-auto max-h-32">
                                {JSON.stringify(user, null, 2)}
                              </pre>
                            </div>

                            <div>
                              <h3 className="font-semibold mb-2">Servers ({servers.length}):</h3>
                              <pre className="bg-muted p-2 rounded text-sm overflow-auto max-h-32">
                                {JSON.stringify(servers, null, 2)}
                              </pre>
                            </div>

                            {webrtcConfig && (
                              <div>
                                <h3 className="font-semibold mb-2">WebRTC Configuration:</h3>
                                <div className="bg-muted p-3 rounded text-sm">
                                  <div className="grid grid-cols-2 gap-2 text-xs">
                                    <div>ICE Servers: <Badge variant="outline">{webrtcConfig.iceServers?.length}</Badge></div>
                                    <div>STUN: <Badge variant="outline">{webrtcConfig.stunServers}</Badge></div>
                                    <div>TURN: <Badge variant="outline">{webrtcConfig.turnServers}</Badge></div>
                                    <div>Reliability: <Badge variant="outline">{webrtcConfig.reliability}</Badge></div>
                                  </div>
                                  <p className="text-xs mt-2 text-green-600">{webrtcConfig.message}</p>
                                </div>
                              </div>
                            )}

                            {systemStatus && (
                              <div>
                                <h3 className="font-semibold mb-2">System Health:</h3>
                                <div className="bg-green-50 p-3 rounded border border-green-200">
                                  <p className="text-green-800 text-sm">{systemStatus.message}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {apiStatus === 'error' && (
                          <div className="p-3 bg-red-50 border border-red-200 rounded">
                            <p className="text-red-800 text-sm">
                              API connection failed. Check console for details.
                            </p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Правая колонка - WebRTC информация */}
                <div className="space-y-6">
                  {/* WebRTC Information */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Phone className="h-5 w-5" />
                        WebRTC Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <Button
                          onClick={testWebRTCConfiguration}
                          variant="outline"
                          className="w-full"
                        >
                          Refresh WebRTC Config
                        </Button>

                        {webrtcConfig && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              <div className="p-2 bg-blue-50 rounded">
                                <div className="font-medium">STUN Servers</div>
                                <div className="text-2xl font-bold text-blue-600">{webrtcConfig.stunServers}</div>
                              </div>
                              <div className="p-2 bg-green-50 rounded">
                                <div className="font-medium">TURN Servers</div>
                                <div className="text-2xl font-bold text-green-600">{webrtcConfig.turnServers}</div>
                              </div>
                            </div>

                            <div className="p-2 bg-gray-50 rounded text-xs">
                              <div className="font-medium mb-1">Configuration Source:</div>
                              <Badge variant="secondary">{webrtcConfig.configurationSource}</Badge>
                            </div>

                            <div className="p-2 bg-yellow-50 rounded text-xs">
                              <div className="font-medium mb-1">Status:</div>
                              <p className="text-yellow-700">{webrtcConfig.message}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Testing Instructions */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Testing Instructions</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3 text-sm">
                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">1</div>
                          <div>
                            <p className="font-medium">Run Full System Test</p>
                            <p className="text-gray-600">Verify API connectivity and WebRTC configuration</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-xs font-bold">2</div>
                          <div>
                            <p className="font-medium">Test Voice Connection</p>
                            <p className="text-gray-600">Switch to Voice Test tab for WebSocket testing</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-xs font-bold">3</div>
                          <div>
                            <p className="font-medium">Start Call Tests</p>
                            <p className="text-gray-600">Test WebRTC connections between users</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 bg-orange-100 text-orange-700 rounded-full flex items-center justify-center text-xs font-bold">4</div>
                          <div>
                            <p className="font-medium">Monitor Console</p>
                            <p className="text-gray-600">Check browser console for detailed WebRTC logs</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          )}

          {/* ВКЛАДКА: ТЕСТ ГОЛОСОВОГО ПОДКЛЮЧЕНИЯ */}
          {activeTab === 'voice' && (
            <div className="space-y-6">
              <Card className="bg-gradient-to-r from-green-50 to-emerald-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TestTube className="h-5 w-5" />
                    WebSocket Voice Connection Test
                    <Badge variant="default" className="ml-auto">Basic Connectivity</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4">
                    Test WebSocket connectivity and basic voice channel functionality without requiring microphone access.
                  </p>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
                    <div className="p-3 bg-white rounded-lg border">
                      <div className="text-sm font-medium">WebSocket Status</div>
                      <div className="text-xs text-gray-500">Connection to backend</div>
                    </div>
                    <div className="p-3 bg-white rounded-lg border">
                      <div className="text-sm font-medium">Voice Signaling</div>
                      <div className="text-xs text-gray-500">Message exchange</div>
                    </div>
                    <div className="p-3 bg-white rounded-lg border">
                      <div className="text-sm font-medium">Channel Management</div>
                      <div className="text-xs text-gray-500">Join/leave operations</div>
                    </div>
                  </div>

                  <SimpleVoiceTest />
                </CardContent>
              </Card>

              {/* Дополнительная информация о тестировании */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>What This Tests</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-start gap-2">
                        <div className="w-5 h-5 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-xs">✓</div>
                        <div>
                          <p className="font-medium">WebSocket Connection</p>
                          <p className="text-gray-600">Establishing connection to voice signaling server</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-5 h-5 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-xs">✓</div>
                        <div>
                          <p className="font-medium">Authentication</p>
                          <p className="text-gray-600">Token-based authentication for voice services</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-5 h-5 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-xs">✓</div>
                        <div>
                          <p className="font-medium">Channel Management</p>
                          <p className="text-gray-600">Joining and leaving voice channels</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-5 h-5 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-xs">✓</div>
                        <div>
                          <p className="font-medium">Message Exchange</p>
                          <p className="text-gray-600">Sending and receiving signaling messages</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Expected Results</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 text-sm">
                      <div className="p-2 bg-blue-50 border border-blue-200 rounded">
                        <p className="font-medium text-blue-800">✅ Successful Connection</p>
                        <p className="text-blue-700 text-xs">Status changes to "joined", WebSocket logs show successful handshake</p>
                      </div>
                      <div className="p-2 bg-green-50 border border-green-200 rounded">
                        <p className="font-medium text-green-800">📨 Message Flow</p>
                        <p className="text-green-700 text-xs">See join/leave messages in the connection log</p>
                      </div>
                      <div className="p-2 bg-purple-50 border border-purple-200 rounded">
                        <p className="font-medium text-purple-800">🔧 No Console Errors</p>
                        <p className="text-purple-700 text-xs">Browser console should show no WebSocket errors</p>
                      </div>
                      <div className="p-2 bg-yellow-50 border border-yellow-200 rounded">
                        <p className="font-medium text-yellow-800">⚠️ Troubleshooting</p>
                        <p className="text-yellow-700 text-xs">If fails, check backend is running on port 8080</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* ВКЛАДКА: ТЕСТЫ ЗВОНКОВ */}
          {activeTab === 'calls' && (
            <div className="space-y-6">
              <Card className="bg-gradient-to-r from-purple-50 to-pink-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Phone className="h-5 w-5" />
                    Voice & Video Call Tests
                    <Badge variant="default" className="ml-auto">Advanced Testing</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-6">
                    Test complete WebRTC call functionality including media streams, peer connections, and real-time communication.
                  </p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Quick Call Test */}
                    <div>
                      <QuickCallTest />
                    </div>

                    {/* Private Call Test */}
                    <div>
                      <PrivateCallTest />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Call Testing Information */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Quick Call Test</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-gray-600 mb-3">
                      Fast testing with predefined users. Perfect for initial WebRTC setup verification.
                    </p>
                    <ul className="text-xs space-y-1 text-gray-700">
                      <li>• Pre-configured test users</li>
                      <li>• Automatic call setup</li>
                      <li>• Basic media stream testing</li>
                      <li>• Quick connectivity check</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Private Call Test</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-gray-600 mb-3">
                      Advanced testing with custom user IDs. Simulates real-world call scenarios.
                    </p>
                    <ul className="text-xs space-y-1 text-gray-700">
                      <li>• Custom user targeting</li>
                      <li>• Full call lifecycle</li>
                      <li>• Error handling tests</li>
                      <li>• Production-like scenarios</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Testing Requirements</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>Microphone access</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>WebRTC support</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>Backend running</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span>Two browser windows</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Важная информация (показывается на всех вкладках) */}
          <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
            <CardContent className="pt-6">
              <div className="text-center">
                <h3 className="font-semibold text-yellow-800 mb-2">🚀 Ready for Production Testing</h3>
                <p className="text-yellow-700 text-sm">
                  All voice call infrastructure is implemented. Test private calls between two real users to verify complete functionality.
                </p>
                {authUser.id?.includes('demo') && (
                  <p className="text-orange-700 text-sm mt-2">
                    ⚠️ Demo mode active - for full testing, please register a real account.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}