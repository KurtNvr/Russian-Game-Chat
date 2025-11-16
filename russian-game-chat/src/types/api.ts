export interface User {
  id: number;
  username: string;
  email: string;
  status: 'ONLINE' | 'OFFLINE' | 'AWAY' | 'BUSY';
  avatarUrl?: string;
  createdAt: string;
}

export interface Server {
  id: string;
  name: string;
  description?: string;
  owner: User;
  channels: Channel[];
  members: User[];
  createdAt: string;
  iconUrl?: string;
}

export interface Channel {
  id: string;
  name: string;
  type: 'TEXT' | 'VOICE';
  serverId: string;
  position: number;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  content: string;
  sender: User;
  channelId: string;
  timestamp: string;
  messageType: 'TEXT' | 'SYSTEM';
  attachments?: string[];
}

export interface AuthRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  type: string;
  id: number;
  username: string;
  email: string;
  roles: string[];
}

export interface CreateServerRequest {
  name: string;
  description?: string;
}

export interface CreateChannelRequest {
  name: string;
  type: 'TEXT' | 'VOICE';
  serverId: string;
}