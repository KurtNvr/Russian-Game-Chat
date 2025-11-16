'use client';

import React, { useRef, useState, useCallback } from 'react';
import { useFileStore } from '@/stores/file-store';
import { fileUploadService } from '@/lib/file-upload-service';
import { Upload, X, File, Image, Video, Music, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileUploadProps {
  channelId?: string;
  messageId?: string;
  onFilesUploaded?: (files: any[]) => void;
  maxFiles?: number;
  className?: string;
  disabled?: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  channelId,
  messageId,
  onFilesUploaded,
  maxFiles = 10,
  className,
  disabled = false
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<string[]>([]);

  const {
    startUpload,
    updateUploadProgress,
    completeUpload,
    failUpload,
    cancelUpload,
    addFile,
    addMessageFile,
    uploads
  } = useFileStore();

  const handleFileSelect = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files).slice(0, maxFiles);
    const newQueue: string[] = [];

    for (const file of fileArray) {
      const fileId = `upload-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      newQueue.push(fileId);

      try {
        startUpload(fileId, file);

        const uploadedFile = await fileUploadService.uploadFile(
          file,
          (progress) => updateUploadProgress(fileId, progress)
        );

        completeUpload(fileId, uploadedFile);

        // Добавляем файл в стор
        if (channelId) {
          addFile(channelId, uploadedFile);
        }
        if (messageId) {
          addMessageFile(messageId, uploadedFile);
        }

        onFilesUploaded?.([uploadedFile]);

      } catch (error) {
        console.error('Upload failed:', error);
        failUpload(fileId, error instanceof Error ? error.message : 'Upload failed');
      }
    }

    setUploadQueue(prev => [...prev, ...newQueue]);
  }, [channelId, messageId, maxFiles, startUpload, updateUploadProgress, completeUpload, failUpload, addFile, addMessageFile, onFilesUploaded]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (disabled) return;

    const files = e.dataTransfer.files;
    handleFileSelect(files);
  }, [disabled, handleFileSelect]);

  const handleClick = useCallback(() => {
    if (disabled) return;
    fileInputRef.current?.click();
  }, [disabled]);

  const cancelUploadHandler = useCallback((fileId: string) => {
    cancelUpload(fileId);
    setUploadQueue(prev => prev.filter(id => id !== fileId));
  }, [cancelUpload]);

  const getFileIcon = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();

    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '')) {
      return <Image className="w-4 h-4" />;
    } else if (['mp4', 'webm', 'ogg', 'mov'].includes(extension || '')) {
      return <Video className="w-4 h-4" />;
    } else if (['mp3', 'wav', 'ogg', 'flac'].includes(extension || '')) {
      return <Music className="w-4 h-4" />;
    } else if (['pdf', 'txt', 'doc', 'docx'].includes(extension || '')) {
      return <FileText className="w-4 h-4" />;
    } else {
      return <File className="w-4 h-4" />;
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={cn("file-upload", className)}>
      {/* Drag & Drop Area */}
      <div
        className={cn(
          "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
          isDragging
            ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
            : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500",
          disabled && "opacity-50 cursor-not-allowed"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Перетащите файлы сюда или нажмите для выбора
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
          Максимум {maxFiles} файлов, до 50MB каждый
        </p>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={(e) => handleFileSelect(e.target.files)}
          className="hidden"
          disabled={disabled}
          accept="image/*,video/*,audio/*,.pdf,.txt,.doc,.docx,.zip,.rar"
        />
      </div>

      {/* Upload Progress */}
      {uploadQueue.length > 0 && (
        <div className="mt-4 space-y-2">
          {uploadQueue.map((fileId) => {
            const upload = uploads.get(fileId);
            if (!upload) return null;

            return (
              <div
                key={fileId}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border"
              >
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  {getFileIcon(upload.fileId)}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {upload.fileId.replace('upload-', '')}
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-1">
                      <div
                        className={cn(
                          "h-2 rounded-full transition-all duration-300",
                          upload.status === 'uploading' && "bg-blue-500",
                          upload.status === 'completed' && "bg-green-500",
                          upload.status === 'error' && "bg-red-500"
                        )}
                        style={{ width: `${upload.progress}%` }}
                      />
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {upload.status === 'uploading' && `${upload.progress}%`}
                      {upload.status === 'completed' && 'Завершено'}
                      {upload.status === 'error' && upload.error}
                    </div>
                  </div>
                </div>

                {upload.status === 'uploading' && (
                  <button
                    onClick={() => cancelUploadHandler(fileId)}
                    className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};