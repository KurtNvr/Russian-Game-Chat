// src/app/app/servers/[serverId]/page.tsx
'use client';

import { ServerSidebar } from '@/components/layout/server-sidebar';
import { ChannelSidebar } from '@/components/layout/channel-sidebar';
import { VoiceChannelPanel } from '@/components/voice/VoiceChannelPanel';
import { ChatArea } from '@/components/chat/chat-area';

interface ServerPageProps {
  params: {
    serverId: string;
  };
}

export default function ServerPage({ params }: ServerPageProps) {
  return (
    <div className="flex h-full">
      {/* Server Sidebar */}
      <ServerSidebar serverId={params.serverId} />

      {/* Channel Sidebar */}
      <ChannelSidebar serverId={params.serverId} />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        <ChatArea />
      </div>

      {/* Voice Channel Panel - всегда отображается */}
      <VoiceChannelPanel serverId={params.serverId} />
    </div>
  );
}