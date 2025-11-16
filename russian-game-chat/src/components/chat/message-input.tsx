'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useChatStore } from '@/stores/chat-store';
import { useWebSocket } from '@/hooks/use-websocket';
import { useAuthStore } from '@/stores/auth-store';
import { useFileStore } from '@/stores/file-store';
import { useFileUpload } from '@/hooks/use-file-upload';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FileAttachment } from '@/components/ui/file-attachment';
import { FileUpload } from '@/components/ui/file-upload';
import { Paperclip, Send, X, Image, FileText, Music, Video } from 'lucide-react';
import { FileAttachment as FileAttachmentType } from '@/types/files';
import { cn } from '@/lib/utils';

interface MessageInputProps {
  onTypingStart: () => void;
  onTypingStop: () => void;
  disabled?: boolean;
}

export function MessageInput({ onTypingStart, onTypingStop, disabled }: MessageInputProps) {
  const [message, setMessage] = useState('');
  const [attachments, setAttachments] = useState<FileAttachmentType[]>([]);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { currentChannel } = useChatStore();
  const { user } = useAuthStore();
  const { sendChatMessage, isConnected } = useWebSocket();
  const { removeFile } = useFileStore();
  const { uploadFiles } = useFileUpload();

  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Автоматическое изменение высоты textarea
  const adjustTextareaHeight = useCallback(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setMessage(value);
    adjustTextareaHeight();

    // Управление индикатором печатания
    if (value.trim() && !disabled && currentChannel) {
      onTypingStart();

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        onTypingStop();
      }, 3000);
    }
  };

  // Обработчик загрузки файлов
  const handleFilesUploaded = useCallback(async (files: FileAttachmentType[]) => {
    setAttachments(prev => [...prev, ...files]);
    setShowFileUpload(false);
  }, []);

  // Обработчик выбора файлов через input
  const handleFileInputChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !currentChannel) return;

    setIsUploading(true);
    try {
      const uploadedFiles = await uploadFiles(Array.from(files), {
        channelId: currentChannel.id,
        onProgress: (fileId, progress) => {
          console.log(`Upload progress for ${fileId}: ${progress}%`);
        }
      });

      handleFilesUploaded(uploadedFiles);
    } catch (error) {
      console.error('File upload failed:', error);
    } finally {
      setIsUploading(false);
      // Сбрасываем input
      e.target.value = '';
    }
  }, [currentChannel, uploadFiles, handleFilesUploaded]);

  // Drag & Drop обработчики
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && currentChannel) {
      setIsDragging(true);
    }
  }, [disabled, currentChannel]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (disabled || !currentChannel) return;

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      const uploadedFiles = await uploadFiles(files, {
        channelId: currentChannel.id
      });

      handleFilesUploaded(uploadedFiles);
    } catch (error) {
      console.error('File upload failed:', error);
    } finally {
      setIsUploading(false);
    }
  }, [disabled, currentChannel, uploadFiles, handleFilesUploaded]);

  // Удаление прикрепленного файла
  const handleRemoveAttachment = useCallback((fileId: string) => {
    setAttachments(prev => prev.filter(file => file.id !== fileId));
    removeFile(fileId);
  }, [removeFile]);

  // Отправка сообщения
  const handleSendMessage = useCallback(async () => {
    if ((!message.trim() && attachments.length === 0) || !currentChannel || !user || disabled || !isConnected) return;

    try {
      // Останавливаем индикатор печатания
      onTypingStop();

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Создаем временное сообщение для мгновенного отображения
      const tempMessage = {
        id: `temp-${Date.now()}`,
        content: message.trim(),
        authorId: user.id,
        authorName: user.username,
        channelId: currentChannel.id,
        timestamp: new Date(),
        user: {
          id: user.id,
          username: user.username,
          avatar: user.avatar
        },
        attachments: attachments.length > 0 ? attachments : undefined
      };

      // Добавляем сообщение в store для мгновенного отображения
      useChatStore.getState().addMessage(tempMessage);

      // Отправляем сообщение через WebSocket
      await sendChatMessage(currentChannel.id, message.trim(), attachments);

      // Очищаем поле ввода и прикрепленные файлы
      setMessage('');
      setAttachments([]);
      setShowFileUpload(false);

      // Сбрасываем высоту textarea
      adjustTextareaHeight();
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  }, [
    message,
    attachments,
    currentChannel,
    user,
    disabled,
    isConnected,
    sendChatMessage,
    onTypingStop,
    adjustTextareaHeight
  ]);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleBlur = () => {
    onTypingStop();
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  // Закрытие панели загрузки файлов при клике вне компонента
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (showFileUpload && !(e.target as Element).closest('.file-upload-container')) {
        setShowFileUpload(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showFileUpload]);

  if (!currentChannel) {
    return null;
  }

  return (
    <div
      className="p-4 relative"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="absolute inset-0 bg-blue-500 bg-opacity-20 border-2 border-blue-500 border-dashed rounded-lg z-10 flex items-center justify-center">
          <div className="text-center text-blue-500">
            <FileText className="h-12 w-12 mx-auto mb-2" />
            <p className="font-semibold">Перетащите файлы сюда</p>
          </div>
        </div>
      )}

      {/* Прикрепленные файлы */}
      {attachments.length > 0 && (
        <div className="mb-3 space-y-2 max-h-32 overflow-y-auto">
          {attachments.map((file) => (
            <FileAttachment
              key={file.id}
              file={file}
              onRemove={handleRemoveAttachment}
              showRemove
              compact
            />
          ))}
        </div>
      )}

      {/* Панель загрузки файлов */}
      {showFileUpload && (
        <div className="mb-3 file-upload-container">
          <FileUpload
            channelId={currentChannel.id}
            onFilesUploaded={handleFilesUploaded}
            maxFiles={5}
            disabled={disabled || !isConnected}
          />
        </div>
      )}

      {/* Поле ввода сообщения */}
      <div className={cn(
        "flex gap-2 items-end bg-gray-700 rounded-lg border transition-colors",
        isDragging ? "border-blue-500" : "border-gray-600 focus-within:border-blue-500"
      )}>
        {/* Кнопка прикрепления файлов */}
        <div className="relative">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowFileUpload(!showFileUpload)}
            disabled={disabled || !isConnected}
            className={cn(
              "m-2 h-10 w-10 p-0 transition-colors",
              showFileUpload
                ? "text-blue-500 bg-blue-500/20"
                : "text-gray-400 hover:text-white hover:bg-gray-600"
            )}
            title="Прикрепить файлы"
          >
            <Paperclip className="h-5 w-5" />
          </Button>

          {/* Input для прямого выбора файлов */}
          <input
            type="file"
            multiple
            onChange={handleFileInputChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={disabled || !isConnected}
            accept="image/*,video/*,audio/*,.pdf,.txt,.doc,.docx,.zip,.rar"
            title=""
          />
        </div>

        {/* Текстовое поле */}
        <div className="flex-1 relative">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={handleInputChange}
            onKeyDown={handleKeyPress}
            onBlur={handleBlur}
            placeholder={
              attachments.length > 0
                ? "Добавьте текст к файлам..."
                : `Написать сообщение в #${currentChannel.name}...`
            }
            className="min-h-[44px] max-h-[120px] resize-none border-0 bg-transparent text-white placeholder-gray-400 focus:outline-none focus:ring-0 px-4 py-3"
            rows={1}
            disabled={disabled || !isConnected || isUploading}
          />
        </div>

        {/* Кнопка отправки */}
        <Button
          onClick={handleSendMessage}
          disabled={
            (!message.trim() && attachments.length === 0) ||
            disabled ||
            !isConnected ||
            isUploading
          }
          className={cn(
            "m-2 h-10 px-4 transition-colors",
            (message.trim() || attachments.length > 0) && !disabled && isConnected && !isUploading
              ? "bg-blue-500 hover:bg-blue-600"
              : "bg-gray-600 text-gray-400"
          )}
        >
          {isUploading ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Информационная строка */}
      <div className="flex justify-between items-center mt-2">
        <div className="flex items-center gap-4 text-xs text-gray-400">
          {!isConnected && (
            <div className="flex items-center gap-1 text-red-400">
              <div className="w-2 h-2 bg-red-400 rounded-full"></div>
              Нет подключения к серверу
            </div>
          )}

          {isUploading && (
            <div className="flex items-center gap-1 text-blue-400">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
              Загрузка файлов...
            </div>
          )}

          {attachments.length > 0 && (
            <div className="flex items-center gap-1">
              <Paperclip className="h-3 w-3" />
              {attachments.length} файл(ов) прикреплено
            </div>
          )}
        </div>

        <div className="text-xs text-gray-500">
          Enter для отправки, Shift+Enter для новой строки
        </div>
      </div>
    </div>
  );
}