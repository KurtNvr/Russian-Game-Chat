'use client';

import { useCallback } from 'react';
import { useFileStore } from '@/stores/file-store';
import { fileUploadService } from '@/lib/file-upload-service';
import { FileAttachment } from '@/types/files';
import { useVoiceNotifications } from './use-voice-notifications';

export const useFileUpload = () => {
  const {
    startUpload,
    updateUploadProgress,
    completeUpload,
    failUpload,
    addFile,
    addMessageFile
  } = useFileStore();

  const { error: showError } = useVoiceNotifications();

  const uploadFile = useCallback(async (
    file: File,
    options?: {
      channelId?: string;
      messageId?: string;
      onProgress?: (progress: number) => void;
    }
  ): Promise<FileAttachment | null> => {
    const fileId = `upload-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    try {
      startUpload(fileId, file);

      const uploadedFile = await fileUploadService.uploadFile(
        file,
        (progress) => {
          updateUploadProgress(fileId, progress);
          options?.onProgress?.(progress);
        }
      );

      completeUpload(fileId, uploadedFile);

      // Добавляем файл в соответствующие хранилища
      if (options?.channelId) {
        addFile(options.channelId, uploadedFile);
      }
      if (options?.messageId) {
        addMessageFile(options.messageId, uploadedFile);
      }

      return uploadedFile;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      failUpload(fileId, errorMessage);
      showError(`Ошибка загрузки файла: ${errorMessage}`);
      return null;
    }
  }, [startUpload, updateUploadProgress, completeUpload, failUpload, addFile, addMessageFile, showError]);

  const uploadFiles = useCallback(async (
    files: File[],
    options?: {
      channelId?: string;
      messageId?: string;
      onProgress?: (fileId: string, progress: number) => void;
    }
  ): Promise<FileAttachment[]> => {
    const uploadPromises = files.map(file =>
      uploadFile(file, {
        ...options,
        onProgress: (progress) => {
          options?.onProgress?.(file.name, progress);
        }
      })
    );

    const results = await Promise.all(uploadPromises);
    return results.filter((file): file is FileAttachment => file !== null);
  }, [uploadFile]);

  const deleteFile = useCallback(async (fileId: string): Promise<void> => {
    try {
      await fileUploadService.deleteFile(fileId);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Delete failed';
      showError(`Ошибка удаления файла: ${errorMessage}`);
      throw error;
    }
  }, [showError]);

  return {
    uploadFile,
    uploadFiles,
    deleteFile
  };
};