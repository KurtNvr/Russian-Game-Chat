export interface FileAttachment {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'video' | 'audio' | 'document' | 'other';
  size: number;
  uploadedAt: string;
  uploadedBy: string;
  messageId?: string;
  channelId?: string;
  thumbnailUrl?: string;
  duration?: number; // для аудио/видео
  dimensions?: { width: number; height: number }; // для изображений
}

export interface UploadProgress {
  fileId: string;
  progress: number;
  status: 'uploading' | 'completed' | 'error';
  error?: string;
}

export interface FileUploadConfig {
  maxFileSize: number; // в байтах
  allowedTypes: string[];
  maxFilesPerMessage: number;
  chunkSize?: number; // для больших файлов
}