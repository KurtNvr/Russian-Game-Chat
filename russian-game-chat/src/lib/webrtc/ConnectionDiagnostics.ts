export class ConnectionDiagnostics {
  public static async testIceServers(iceServers: RTCIceServer[]): Promise<{
    server: string;
    type: 'stun' | 'turn' | 'both';
    working: boolean;
    candidates: number;
    relayCandidates: number;
  }[]> {
    const results = [];

    for (const server of iceServers) {
      const urls = Array.isArray(server.urls) ? server.urls : [server.urls];

      for (const url of urls) {
        try {
          console.log(`🔍 Testing ICE server: ${url}`);

          const config = {
            iceServers: [{
              urls: url,
              username: server.username,
              credential: server.credential
            }]
          };

          const pc = new RTCPeerConnection(config);
          const candidates: RTCIceCandidate[] = [];
          let relayCandidates = 0;

          pc.onicecandidate = (event) => {
            if (event.candidate) {
              candidates.push(event.candidate);
              if (event.candidate.candidate.includes('relay')) {
                relayCandidates++;
              }
            }
          };

          // Создаем offer чтобы запустить сбор кандидатов
          await pc.createOffer();
          await new Promise(resolve => setTimeout(resolve, 3000));

          const working = candidates.length > 0;
          const type = url.includes('turn:') ? 'turn' :
                      url.includes('stun:') ? 'stun' : 'both';

          results.push({
            server: url,
            type,
            working,
            candidates: candidates.length,
            relayCandidates
          });

          pc.close();

        } catch (error) {
          results.push({
            server: url,
            type: url.includes('turn:') ? 'turn' : 'stun',
            working: false,
            candidates: 0,
            relayCandidates: 0
          });
        }
      }
    }

    return results;
  }

  public static async runComprehensiveTest(): Promise<void> {
    console.log('🎯 Running comprehensive WebRTC diagnostics...');

    const iceServers = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      {
        urls: 'turn:openrelay.metered.ca:80',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      }
    ];

    const results = await this.testIceServers(iceServers);

    console.log('📊 ICE Server Test Results:');
    results.forEach(result => {
      const status = result.working ? '✅' : '❌';
      console.log(`${status} ${result.server}`);
      console.log(`   Type: ${result.type}, Candidates: ${result.candidates}, Relay: ${result.relayCandidates}`);
    });

    // Проверка медиа устройств
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter(d => d.kind === 'audioinput');
      console.log(`🎤 Audio input devices: ${audioInputs.length}`);
    } catch (error) {
      console.error('❌ Failed to enumerate media devices:', error);
    }
  }
}