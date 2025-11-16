import { create } from 'zustand';
import { FileAttachment, UploadProgress, FileUploadConfig } from '@/types/files';

interface FileState {
  // Файлы по каналам/сообщениям
  files: Map<string, FileAttachment[]>; // channelId -> files
  messageFiles: Map<string, FileAttachment[]>; // messageId -> files

  // Загрузки
  uploads: Map<string, UploadProgress>;

  // Конфигурация
  config: FileUploadConfig;

  // Действия
  addFile: (channelId: string, file: FileAttachment) => void;
  addMessageFile: (messageId: string, file: FileAttachment) => void;
  removeFile: (fileId: string) => void;
  startUpload: (fileId: string, file: File) => void;
  updateUploadProgress: (fileId: string, progress: number) => void;
  completeUpload: (fileId: string, fileData: FileAttachment) => void;
  failUpload: (fileId: string, error: string) => void;
  cancelUpload: (fileId: string) => void;
  getChannelFiles: (channelId: string) => FileAttachment[];
  getMessageFiles: (messageId: string) => FileAttachment[];
  clearUploads: () => void;
}

export const useFileStore = create<FileState>((set, get) => ({
  files: new Map(),
  messageFiles: new Map(),
  uploads: new Map(),
  config: {
    maxFileSize: 50 * 1024 * 1024, // 50MB
    allowedTypes: [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'video/mp4', 'video/webm', 'video/ogg',
      'audio/mpeg', 'audio/wav', 'audio/ogg',
      'application/pdf', 'text/plain',
      'application/zip', 'application/x-rar-compressed'
    ],
    maxFilesPerMessage: 10
  },

  addFile: (channelId: string, file: FileAttachment) => {
    set((state) => {
      const channelFiles = state.files.get(channelId) || [];
      const newFiles = new Map(state.files);
      newFiles.set(channelId, [...channelFiles, file]);
      return { files: newFiles };
    });
  },

  addMessageFile: (messageId: string, file: FileAttachment) => {
    set((state) => {
      const messageFiles = state.messageFiles.get(messageId) || [];
      const newMessageFiles = new Map(state.messageFiles);
      newMessageFiles.set(messageId, [...messageFiles, file]);
      return { messageFiles: newMessageFiles };
    });
  },

  removeFile: (fileId: string) => {
    set((state) => {
      // Удаляем из файлов каналов
      const newFiles = new Map(state.files);
      for (const [channelId, files] of newFiles.entries()) {
        newFiles.set(channelId, files.filter(f => f.id !== fileId));
      }

      // Удаляем из файлов сообщений
      const newMessageFiles = new Map(state.messageFiles);
      for (const [messageId, files] of newMessageFiles.entries()) {
        newMessageFiles.set(messageId, files.filter(f => f.id !== fileId));
      }

      return { files: newFiles, messageFiles: newMessageFiles };
    });
  },

  startUpload: (fileId: string, file: File) => {
    set((state) => {
      const newUploads = new Map(state.uploads);
      newUploads.set(fileId, {
        fileId,
        progress: 0,
        status: 'uploading'
      });
      return { uploads: newUploads };
    });
  },

  updateUploadProgress: (fileId: string, progress: number) => {
    set((state) => {
      const upload = state.uploads.get(fileId);
      if (upload) {
        const newUploads = new Map(state.uploads);
        newUploads.set(fileId, { ...upload, progress });
        return { uploads: newUploads };
      }
      return state;
    });
  },

  completeUpload: (fileId: string, fileData: FileAttachment) => {
    set((state) => {
      const newUploads = new Map(state.uploads);
      newUploads.set(fileId, {
        fileId,
        progress: 100,
        status: 'completed'
      });
      return { uploads: newUploads };
    });
  },

  failUpload: (fileId: string, error: string) => {
    set((state) => {
      const newUploads = new Map(state.uploads);
      newUploads.set(fileId, {
        fileId,
        progress: 0,
        status: 'error',
        error
      });
      return { uploads: newUploads };
    });
  },

  cancelUpload: (fileId: string) => {
    set((state) => {
      const newUploads = new Map(state.uploads);
      newUploads.delete(fileId);
      return { uploads: newUploads };
    });
  },

  getChannelFiles: (channelId: string) => {
    return get().files.get(channelId) || [];
  },

  getMessageFiles: (messageId: string) => {
    return get().messageFiles.get(messageId) || [];
  },

  clearUploads: () => {
    set({ uploads: new Map() });
  }
}));