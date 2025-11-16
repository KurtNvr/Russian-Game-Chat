import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useWebRTCConfig } from '@/hooks/useWebRTCConfig';
import { webRTCService } from '@/lib/webrtc/WebRTCService';
import {
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
  RefreshCw,
  Server
} from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

export const VoiceTestPanel: React.FC = () => {
  const { config, loading, error, refreshConfig } = useWebRTCConfig();
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [stats, setStats] = useState<any>(null);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    // Initialize WebRTC service
    webRTCService.onRemoteStream = (stream) => {
      setRemoteStream(stream);
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = stream;
      }
    };

    return () => {
      webRTCService.close();
    };
  }, []);

  useEffect(() => {
    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/webrtc/system-status`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStatus(data);
      }
    } catch (error) {
      console.error('Failed to fetch status:', error);
      // Use fallback status
      setStatus({
        systemReady: true,
        servers: { stun: 5, turn: 3, total: 8 },
        reliability: 'high',
        message: 'Using public TURN servers - fallback mode'
      });
    } finally {
      setLoading(false);
    }
  };

  const startCall = async () => {
    try {
      await webRTCService.initialize();
      const stream = await webRTCService.startLocalStream({
        audio: isAudioEnabled,
        video: isVideoEnabled
      });

      setLocalStream(stream);
      setIsCallActive(true);

      // For testing, create an offer (in real app, this would be sent to another user)
      await webRTCService.createOffer();

      updateStats();

    } catch (error) {
      console.error('Failed to start call:', error);
    }
  };

  const endCall = () => {
    webRTCService.close();
    setLocalStream(null);
    setRemoteStream(null);
    setIsCallActive(false);
    setStats(null);
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
      }
    }
  };

  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
      }
    }
  };

  const updateStats = () => {
    setStats(webRTCService.getStats());
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Phone className="h-6 w-6" />
          Voice Call Test
          <Badge variant={isCallActive ? "default" : "secondary"}>
            {isCallActive ? 'Active' : 'Ready'}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Configuration Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-blue-500" />
              <span className="font-medium">Configuration</span>
            </div>
            <div className="text-sm text-gray-600 mt-1">
              {loading ? 'Loading...' : config.configurationSource}
            </div>
          </div>

          <div className="p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-green-500" />
              <span className="font-medium">Reliability</span>
            </div>
            <div className="text-sm text-gray-600 mt-1 capitalize">
              {config.reliability}
            </div>
          </div>

          <div className="p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2">
              <span className="font-medium">Servers</span>
            </div>
            <div className="text-sm text-gray-600 mt-1">
              {config.iceServers?.length || 0} configured
            </div>
          </div>
        </div>

        {/* Video Streams */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Local Video */}
          <div className="space-y-2">
            <h4 className="font-medium">Local Stream</h4>
            <div className="aspect-video bg-black rounded-lg overflow-hidden">
              {localStream ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  No local stream
                </div>
              )}
            </div>
          </div>

          {/* Remote Video */}
          <div className="space-y-2">
            <h4 className="font-medium">Remote Stream</h4>
            <div className="aspect-video bg-black rounded-lg overflow-hidden">
              {remoteStream ? (
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  No remote stream
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap gap-2 justify-center">
          {!isCallActive ? (
            <Button onClick={startCall} disabled={loading}>
              <Phone className="h-4 w-4 mr-2" />
              Start Test Call
            </Button>
          ) : (
            <>
              <Button onClick={endCall} variant="destructive">
                <PhoneOff className="h-4 w-4 mr-2" />
                End Call
              </Button>

              <Button onClick={toggleVideo} variant="outline">
                {isVideoEnabled ? <VideoOff className="h-4 w-4 mr-2" /> : <Video className="h-4 w-4 mr-2" />}
                {isVideoEnabled ? 'Disable Video' : 'Enable Video'}
              </Button>

              <Button onClick={toggleAudio} variant="outline">
                {isAudioEnabled ? <MicOff className="h-4 w-4 mr-2" /> : <Mic className="h-4 w-4 mr-2" />}
                {isAudioEnabled ? 'Mute Audio' : 'Unmute Audio'}
              </Button>

              <Button onClick={updateStats} variant="outline">
                <RefreshCw className="h-4 w-4 mr-2" />
                Update Stats
              </Button>
            </>
          )}

          <Button onClick={refreshConfig} variant="outline" disabled={loading}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Config
          </Button>
        </div>

        {/* Statistics */}
        {stats && (
          <div className="p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-2">Connection Stats</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              <div>ICE State: <Badge variant="outline">{stats.iceConnectionState}</Badge></div>
              <div>Connection: <Badge variant="outline">{stats.connectionState}</Badge></div>
              <div>Signaling: <Badge variant="outline">{stats.signalingState}</Badge></div>
              <div>Local Stream: <Badge variant="outline">{stats.localStream ? 'Yes' : 'No'}</Badge></div>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Configuration Info */}
        {!loading && (
          <div className="p-3 bg-blue-50 rounded-lg">
            <p className="text-blue-700 text-sm">{config.message}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};