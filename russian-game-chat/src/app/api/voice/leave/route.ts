import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Mock implementation
    return NextResponse.json({
      success: true,
      message: 'Left voice channel successfully'
    });
  } catch (error) {
    console.error('Error leaving voice channel:', error);
    return NextResponse.json(
      { error: 'Failed to leave voice channel' },
      { status: 500 }
    );
  }
}