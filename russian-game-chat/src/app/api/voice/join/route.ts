import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { channelId } = await request.json();

    // Mock response for testing
    const mockChannel = {
      id: channelId,
      name: 'General Voice',
      description: 'General voice channel',
      serverId: 'server-1',
      userLimit: 10,
      participantCount: 3
    };

    const mockParticipants = [
      {
        userId: 'user-1',
        username: 'User1',
        isMuted: false,
        isDeafened: false,
        isSpeaking: false,
        joinedAt: new Date().toISOString()
      },
      {
        userId: 'user-2',
        username: 'User2',
        isMuted: true,
        isDeafened: false,
        isSpeaking: false,
        joinedAt: new Date().toISOString()
      }
    ];

    return NextResponse.json({
      success: true,
      channel: mockChannel,
      participants: mockParticipants
    });
  } catch (error) {
    console.error('Error joining voice channel:', error);
    return NextResponse.json(
      { error: 'Failed to join voice channel' },
      { status: 500 }
    );
  }
}