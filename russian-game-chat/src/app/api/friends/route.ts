import { NextRequest, NextResponse } from 'next/server'

// Mock data
const mockFriends = [
  { id: '1', username: 'Alex', status: 'online', avatar: 'A' },
  { id: '2', username: 'Maria', status: 'online', avatar: 'M' },
  { id: '3', username: 'John', status: 'idle', avatar: 'J' },
  { id: '4', username: 'Sarah', status: 'dnd', avatar: 'S' },
  { id: '5', username: 'Mike', status: 'offline', avatar: 'M' }
]

export async function GET(request: NextRequest) {
  try {
    // Твоя логика здесь
    return NextResponse.json({ success: true, data: {} })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    )
  }
}


export async function POST(request: NextRequest) {
  try {
    // Твоя логика здесь
    return NextResponse.json({ success: true, data: {} })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    )
  }
}