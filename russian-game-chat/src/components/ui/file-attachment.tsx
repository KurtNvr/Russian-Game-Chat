'use client';

import React, { useState } from 'react';
import { FileAttachment } from '@/types/files';
import { Download, X, Play, Image, FileText, Music, Video } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileAttachmentProps {
  file: FileAttachment;
  onRemove?: (fileId: string) => void;
  showRemove?: boolean;
  className?: string;
  compact?: boolean;
}

export const FileAttachment: React.FC<FileAttachmentProps> = ({
  file,
  onRemove,
  showRemove = false,
  className,
  compact = false
}) => {
  const [imageError, setImageError] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const getFileIcon = () => {
    switch (file.type) {
      case 'image':
        return <Image className="w-4 h-4" />;
      case 'video':
        return <Video className="w-4 h-4" />;
      case 'audio':
        return <Music className="w-4 h-4" />;
      case 'document':
        return <FileText className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = file.url;
    link.download = file.name;
    link.click();
  };

  const handlePreview = () => {
    if (file.type === 'image') {
      setPreviewOpen(true);
    } else if (file.type === 'video' || file.type === 'audio') {
      // Открыть в новом окне или в плеере
      window.open(file.url, '_blank');
    } else {
      handleDownload();
    }
  };

  if (compact) {
    return (
      <div className={cn(
        "flex items-center space-x-2 p-2 bg-gray-100 dark:bg-gray-800 rounded border",
        className
      )}>
        {getFileIcon()}
        <div className="flex-1 min-w-0">
          <div
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline cursor-pointer truncate"
            onClick={handlePreview}
            title={file.name}
          >
            {file.name}
          </div>
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={handleDownload}
            className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            title="Скачать"
          >
            <Download className="w-3 h-3" />
          </button>
          {showRemove && onRemove && (
            <button
              onClick={() => onRemove(file.id)}
              className="p-1 text-gray-500 hover:text-red-500"
              title="Удалить"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={cn(
        "file-attachment bg-gray-50 dark:bg-gray-800 rounded-lg border p-3",
        className
      )}>
        <div className="flex items-start space-x-3">
          {/* Preview */}
          {file.type === 'image' && !imageError ? (
            <div
              className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded cursor-pointer overflow-hidden flex items-center justify-center"
              onClick={() => setPreviewOpen(true)}
            >
              <img
                src={file.thumbnailUrl || file.url}
                alt={file.name}
                className="w-full h-full object-cover"
                onError={() => setImageError(true)}
              />
            </div>
          ) : (
            <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded flex items-center justify-center">
              {getFileIcon()}
            </div>
          )}

          {/* File Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div
                  className="font-medium text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer truncate"
                  onClick={handlePreview}
                  title={file.name}
                >
                  {file.name}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {formatFileSize(file.size)}
                  {file.dimensions && ` • ${file.dimensions.width}x${file.dimensions.height}`}
                  {file.duration && ` • ${Math.floor(file.duration / 60)}:${(file.duration % 60).toString().padStart(2, '0')}`}
                </div>
              </div>

              <div className="flex items-center space-x-2 ml-2">
                <button
                  onClick={handleDownload}
                  className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
                  title="Скачать"
                >
                  <Download className="w-4 h-4" />
                </button>
                {showRemove && onRemove && (
                  <button
                    onClick={() => onRemove(file.id)}
                    className="p-2 text-gray-500 hover:text-red-500 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
                    title="Удалить"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Progress for uploads if needed */}
            {file.uploadedAt && (
              <div className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                Загружено {new Date(file.uploadedAt).toLocaleDateString()}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Image Preview Modal */}
      {previewOpen && file.type === 'image' && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div className="relative max-w-full max-h-full">
            <img
              src={file.url}
              alt={file.name}
              className="max-w-full max-h-full object-contain"
            />
            <button
              onClick={() => setPreviewOpen(false)}
              className="absolute top-4 right-4 p-2 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-75 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="absolute bottom-4 left-4 right-4 text-white text-center">
              <div className="text-sm">{file.name}</div>
              {file.dimensions && (
                <div className="text-xs opacity-75">
                  {file.dimensions.width} × {file.dimensions.height}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};