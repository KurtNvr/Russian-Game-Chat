import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { WebSocketProvider } from '@/components/providers/websocket-provider';
import { MessageSyncInitializer } from '@/components/providers/message-sync-initializer';
import { VoiceInitializer } from '@/components/providers/voice-initializer';
import { NotificationInitializer } from '@/components/providers/notification-initializer';
import { CallProvider } from '@/components/providers/call-provider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Russian Game Chat',
  description: 'Discord-like chat application',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body className={inter.className}>
        <WebSocketProvider>
          <MessageSyncInitializer>
            <VoiceInitializer>
              <NotificationInitializer>
                <CallProvider>
                  {children}
                </CallProvider>
              </NotificationInitializer>
            </VoiceInitializer>
          </MessageSyncInitializer>
        </WebSocketProvider>
      </body>
    </html>
  );
}