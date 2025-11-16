import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';

interface WebRTCConfig {
  iceServers: RTCIceServer[];
  iceTransportPolicy: RTCIceTransportPolicy;
  bundlePolicy: RTCBundlePolicy;
  rtcpMuxPolicy: RTCRtcpMuxPolicy;
  iceCandidatePoolSize: number;
  connectionTimeout: number;
  forceRelay: boolean;
  usingPublicTurn: boolean;
  configurationSource: string;
  reliability: string;
  message: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

export const useWebRTCConfig = () => {
  const [config, setConfig] = useState<WebRTCConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchWebRTCConfig = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/webrtc/config`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch WebRTC config: ${response.statusText}`);
      }

      const data = await response.json();

      // Transform the configuration for WebRTC API
      const webRTCConfig: WebRTCConfig = {
        iceServers: data.iceServers,
        iceTransportPolicy: data.iceTransportPolicy as RTCIceTransportPolicy,
        bundlePolicy: data.bundlePolicy as RTCBundlePolicy,
        rtcpMuxPolicy: data.rtcpMuxPolicy as RTCRtcpMuxPolicy,
        iceCandidatePoolSize: data.iceCandidatePoolSize,
        connectionTimeout: data.connectionTimeout,
        forceRelay: data.forceRelay,
        usingPublicTurn: data.usingPublicTurn,
        configurationSource: data.configurationSource,
        reliability: data.reliability,
        message: data.message
      };

      setConfig(webRTCConfig);

      toast({
        title: 'WebRTC Config Loaded',
        description: `✅ ${data.message}`,
      });

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);

      toast({
        title: 'WebRTC Config Error',
        description: errorMessage,
        variant: 'destructive',
      });

      // Fallback to public servers configuration
      setConfig(getFallbackConfig());
    } finally {
      setLoading(false);
    }
  };

  const getFallbackConfig = (): WebRTCConfig => {
    return {
      iceServers: [
        {
          urls: [
            'stun:stun.l.google.com:19302',
            'stun:stun1.l.google.com:19302',
            'stun:stun2.l.google.com:19302',
            'stun:stun3.l.google.com:19302',
            'stun:stun4.l.google.com:19302'
          ]
        },
        {
          urls: 'turn:openrelay.metered.ca:80',
          username: 'openrelayproject',
          credential: 'openrelayproject'
        },
        {
          urls: 'turn:openrelay.metered.ca:443',
          username: 'openrelayproject',
          credential: 'openrelayproject'
        }
      ],
      iceTransportPolicy: 'all',
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require',
      iceCandidatePoolSize: 10,
      connectionTimeout: 30000,
      forceRelay: false,
      usingPublicTurn: true,
      configurationSource: 'fallback',
      reliability: 'high',
      message: 'Using fallback public TURN servers'
    };
  };

  useEffect(() => {
    fetchWebRTCConfig();
  }, []);

  const refreshConfig = () => {
    fetchWebRTCConfig();
  };

  return {
    config: config || getFallbackConfig(),
    loading,
    error,
    refreshConfig
  };
};