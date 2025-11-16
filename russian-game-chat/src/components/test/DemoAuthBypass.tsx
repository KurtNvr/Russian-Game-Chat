// src/components/test/DemoAuthBypass.tsx
'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth-store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, TestTube } from 'lucide-react';

export const DemoAuthBypass: React.FC = () => {
  const { setUser } = useAuthStore();

  const setupDemoUser = () => {
    const demoUser = {
      id: 'demo-user-1',
      username: 'demo-user',
      email: 'demo@test.com',
      roles: ['USER'],
      status: 'ONLINE',
      avatar: null,
      createdAt: new Date().toISOString()
    };

    setUser(demoUser);
    localStorage.setItem('token', 'demo-token-' + Date.now());
    localStorage.setItem('demoMode', 'true');

    console.log('🔐 Demo user set:', demoUser);
    window.location.reload();
  };

  return (
    <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-purple-800">
          <TestTube className="h-5 w-5" />
          Development Demo Mode
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p className="text-purple-700 text-sm">
            For testing voice calls without full authentication. This creates a temporary demo user session.
          </p>
          <Button
            onClick={setupDemoUser}
            className="w-full bg-purple-600 hover:bg-purple-700"
            size="lg"
          >
            <User className="w-4 h-4 mr-2" />
            Enable Demo Mode for Testing
          </Button>
          <div className="text-xs text-purple-600 space-y-1">
            <p>• Creates temporary user session</p>
            <p>• Perfect for WebRTC infrastructure testing</p>
            <p>• Some social features may be limited</p>
            <p>• For full functionality, please register normally</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};