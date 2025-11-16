import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CallState {
    callId: string | null;
    friendId: string | null;
    friendName: string | null;
    status: 'idle' | 'calling' | 'incoming' | 'active' | 'ended' | 'rejected';
    isInitiator: boolean;
    localStream: MediaStream | null;
    remoteStream: MediaStream | null;
    startTime: number | null;
    endTime: number | null;
    offer?: RTCSessionDescriptionInit;
}

interface CallStore {
    currentCall: CallState | null;
    callHistory: Array<{
        id: string;
        friendId: string;
        friendName: string;
        startTime: number;
        endTime: number;
        duration: number;
        initiated: boolean;
        status: string;
    }>;

    // Actions
    setCallState: (call: Partial<CallState>) => void;
    updateCallState: (updates: Partial<CallState>) => void;
    resetCall: () => void;
    addCallToHistory: (call: CallStore['callHistory'][0]) => void;
    getCallDuration: () => number;
    clearCallHistory: () => void;
}

export const useCallStore = create<CallStore>()(
    persist(
        (set, get) => ({
            currentCall: null,
            callHistory: [],

            setCallState: (call) => {
                const currentCall = get().currentCall;
                set({
                    currentCall: {
                        callId: null,
                        friendId: null,
                        friendName: null,
                        status: 'idle',
                        isInitiator: false,
                        localStream: null,
                        remoteStream: null,
                        startTime: null,
                        endTime: null,
                        ...currentCall,
                        ...call
                    }
                });
            },

            updateCallState: (updates) => {
                const currentCall = get().currentCall;
                if (currentCall) {
                    const newState = {
                        ...currentCall,
                        ...updates
                    };

                    set({ currentCall: newState });

                    // Добавляем в историю при завершении
                    if (updates.status === 'ended' || updates.status === 'rejected') {
                        const startTime = currentCall.startTime || Date.now();
                        const endTime = Date.now();
                        const duration = endTime - startTime;

                        get().addCallToHistory({
                            id: currentCall.callId!,
                            friendId: currentCall.friendId!,
                            friendName: currentCall.friendName!,
                            startTime,
                            endTime,
                            duration,
                            initiated: currentCall.isInitiator,
                            status: updates.status
                        });
                    }
                }
            },

            resetCall: () => {
                set({ currentCall: null });
            },

            addCallToHistory: (call) => {
                set(state => ({
                    callHistory: [call, ...state.callHistory.slice(0, 49)] // Храним последние 50 звонков
                }));
            },

            getCallDuration: () => {
                const currentCall = get().currentCall;
                if (!currentCall?.startTime) return 0;
                return Date.now() - currentCall.startTime;
            },

            clearCallHistory: () => {
                set({ callHistory: [] });
            }
        }),
        {
            name: 'call-storage',
            partialize: (state) => ({ callHistory: state.callHistory })
        }
    )
);