import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, FileText, Image, X, Music, File } from 'lucide-react';

interface FileAttachmentProps {
  file: {
    id: string;
    filename: string;
    url: string;
    size: number;
    type: string;
    originalName: string;
  };
  onRemove?: (fileId: string) => void;
  removable?: boolean;
}

export const FileAttachment: React.FC<FileAttachmentProps> = ({
  file,
  onRemove,
  removable = false
}) => {
  const getFileIcon = () => {
    if (file.type.startsWith('image/')) {
      return <Image className="h-8 w-8 text-blue-500" />;
    } else if (file.type.startsWith('audio/')) {
      return <Music className="h-8 w-8 text-green-500" />;
    } else if (file.type.startsWith('video/')) {
      return <File className="h-8 w-8 text-purple-500" />;
    } else {
      return <FileText className="h-8 w-8 text-gray-500" />;
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDownload = () => {
    window.open(file.url, '_blank');
  };

  const handleRemove = () => {
    if (onRemove) {
      onRemove(file.id);
    }
  };

  return (
    <Card className="max-w-md border border-gray-600 bg-gray-750">
      <CardContent className="p-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            <div className="flex-shrink-0">
              {getFileIcon()}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate text-white">
                {file.originalName}
              </p>
              <p className="text-xs text-gray-400">
                {formatFileSize(file.size)}
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-1 h-6 text-xs px-2"
                onClick={handleDownload}
              >
                <Download className="h-3 w-3 mr-1" />
                Скачать
              </Button>
            </div>
          </div>

          {removable && onRemove && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRemove}
              className="h-8 w-8 p-0 flex-shrink-0 text-gray-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};