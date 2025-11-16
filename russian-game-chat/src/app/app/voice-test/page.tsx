'use client';

import { VoiceTestPanel } from '@/components/voice/VoiceTestPanel';
import { WebRTCStatus } from '@/components/voice/WebRTCStatus';

export default function VoiceTestPage() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white mb-2">
          WebRTC Voice Call Test
        </h1>
        <p className="text-gray-400">
          Test voice and video calls with public TURN/STUN servers
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main test panel */}
        <div className="lg:col-span-2">
          <VoiceTestPanel />
        </div>

        {/* Status panel */}
        <div className="lg:col-span-1">
          <WebRTCStatus />
        </div>
      </div>
    </div>
  );
}