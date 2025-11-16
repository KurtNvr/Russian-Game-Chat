import { useWebRTCConfig } from '@/hooks/useWebRTCConfig';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

export class WebRTCService {
  private peerConnection: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private config: any;

  constructor() {
    // Configuration will be set when initializing
  }

  async initialize() {
    try {
      // Get WebRTC configuration from backend
      const response = await fetch(`${API_BASE_URL}/webrtc/config`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        const config = await response.json();
        this.config = config;

        // Create peer connection with configuration
        this.peerConnection = new RTCPeerConnection({
          iceServers: config.iceServers,
          iceTransportPolicy: config.iceTransportPolicy,
          bundlePolicy: config.bundlePolicy,
          rtcpMuxPolicy: config.rtcpMuxPolicy,
          iceCandidatePoolSize: config.iceCandidatePoolSize,
        });

        this.setupEventListeners();
        console.log('✅ WebRTC service initialized with config:', config);
      } else {
        throw new Error('Failed to fetch WebRTC configuration');
      }
    } catch (error) {
      console.error('❌ Failed to initialize WebRTC service:', error);
      // Use fallback configuration
      this.config = this.getFallbackConfig();
      this.peerConnection = new RTCPeerConnection({
          iceServers: this.config.iceServers,
      });
      this.setupEventListeners();
      console.log('✅ WebRTC service initialized with fallback config');
    }
  }

  private getFallbackConfig() {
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
  }

  private setupEventListeners() {
    if (!this.peerConnection) return;

    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        console.log('ICE candidate:', event.candidate);
        // Send ICE candidate to remote peer via signaling
        this.sendICECandidate(event.candidate);
      }
    };

    this.peerConnection.oniceconnectionstatechange = () => {
      console.log('ICE connection state:', this.peerConnection?.iceConnectionState);

      switch (this.peerConnection?.iceConnectionState) {
        case 'connected':
          console.log('✅ WebRTC connection established');
          break;
        case 'disconnected':
          console.log('⚠️ WebRTC connection disconnected');
          break;
        case 'failed':
          console.log('❌ WebRTC connection failed');
          break;
        case 'closed':
          console.log('🔒 WebRTC connection closed');
          break;
      }
    };

    this.peerConnection.ontrack = (event) => {
      console.log('Remote track received:', event.track);
      this.remoteStream = event.streams[0];

      // Trigger event for UI updates
      this.onRemoteStream?.(this.remoteStream);
    };

    this.peerConnection.onnegotiationneeded = async () => {
      console.log('Negotiation needed');
      await this.createOffer();
    };
  }

  async startLocalStream(constraints: MediaStreamConstraints = {
    audio: true,
    video: true
  }) {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);

      // Add tracks to peer connection
      this.localStream.getTracks().forEach(track => {
        this.peerConnection?.addTrack(track, this.localStream!);
      });

      return this.localStream;
    } catch (error) {
      console.error('❌ Failed to get local media stream:', error);
      throw error;
    }
  }

  async createOffer() {
    if (!this.peerConnection) throw new Error('Peer connection not initialized');

    try {
      const offer = await this.peerConnection.createOffer();
      await this.peerConnection.setLocalDescription(offer);

      console.log('✅ Offer created:', offer);
      return offer;
    } catch (error) {
      console.error('❌ Failed to create offer:', error);
      throw error;
    }
  }

  async setRemoteDescription(description: RTCSessionDescriptionInit) {
    if (!this.peerConnection) throw new Error('Peer connection not initialized');

    try {
      await this.peerConnection.setRemoteDescription(description);
      console.log('✅ Remote description set');
    } catch (error) {
      console.error('❌ Failed to set remote description:', error);
      throw error;
    }
  }

  async createAnswer() {
    if (!this.peerConnection) throw new Error('Peer connection not initialized');

    try {
      const answer = await this.peerConnection.createAnswer();
      await this.peerConnection.setLocalDescription(answer);

      console.log('✅ Answer created:', answer);
      return answer;
    } catch (error) {
      console.error('❌ Failed to create answer:', error);
      throw error;
    }
  }

  async addICECandidate(candidate: RTCIceCandidateInit) {
    if (!this.peerConnection) throw new Error('Peer connection not initialized');

    try {
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      console.log('✅ ICE candidate added');
    } catch (error) {
      console.error('❌ Failed to add ICE candidate:', error);
      throw error;
    }
  }

  // Signaling methods (to be implemented with your WebSocket service)
  private sendICECandidate(candidate: RTCIceCandidate) {
    // Implement with your WebSocket service
    console.log('Send ICE candidate via signaling:', candidate);
  }

  // Event callbacks
  onRemoteStream?: (stream: MediaStream) => void;
  onConnectionStateChange?: (state: string) => void;

  // Cleanup
  close() {
    this.localStream?.getTracks().forEach(track => track.stop());
    this.peerConnection?.close();
    this.peerConnection = null;
    this.localStream = null;
    this.remoteStream = null;

    console.log('🔒 WebRTC service closed');
  }

  getStats() {
    return {
      iceConnectionState: this.peerConnection?.iceConnectionState,
      connectionState: this.peerConnection?.connectionState,
      signalingState: this.peerConnection?.signalingState,
      config: this.config,
      localStream: !!this.localStream,
      remoteStream: !!this.remoteStream
    };
  }
}

export const webRTCService = new WebRTCService();