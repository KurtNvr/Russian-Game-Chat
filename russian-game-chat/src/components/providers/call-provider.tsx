'use client';

import React from 'react';
import { CallInterface } from '@/components/voice/CallInterface';

export const CallProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return (
        <>
            {children}
            <CallInterface />
        </>
    );
};