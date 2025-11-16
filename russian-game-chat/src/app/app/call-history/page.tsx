'use client';

import React from 'react';
import { CallHistory } from '@/components/voice/CallHistory';
import { DiscordLayout } from '@/components/layout/discord-layout';

export default function CallHistoryPage() {
    return (
        <DiscordLayout>
            <div className="flex-1 p-6">
                <div className="max-w-4xl mx-auto">
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold text-white mb-2">История звонков</h1>
                        <p className="text-gray-400">
                            Просматривайте историю ваших голосовых и видео звонков
                        </p>
                    </div>

                    <CallHistory />
                </div>
            </div>
        </DiscordLayout>
    );
}