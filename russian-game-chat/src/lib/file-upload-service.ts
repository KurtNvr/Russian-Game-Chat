import { FileAttachment } from '@/types/files';

export class FileUploadService {
  private static instance: FileUploadService;
  private baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

  public static getInstance(): FileUploadService {
    if (!FileUploadService.instance) {
      FileUploadService.instance = new FileUploadService();
    }
    return FileUploadService.instance;
  }

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('auth-token');
    return {
      'Authorization': `Bearer ${token}`,
    };
  }

  async uploadFile(
    file: File,
    onProgress?: (progress: number) => void,
    abortSignal?: AbortSignal
  ): Promise<FileAttachment> {
    // Валидация файла
    this.validateFile(file);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const xhr = new XMLHttpRequest();

      return new Promise((resolve, reject) => {
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const progress = (event.loaded / event.total) * 100;
            onProgress?.(Math.round(progress));
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status === 200) {
            try {
              const response = JSON.parse(xhr.responseText);
              resolve(this.mapResponseToFileAttachment(response, file));
            } catch (error) {
              reject(new Error('Failed to parse response'));
            }
          } else {
            reject(new Error(`Upload failed: ${xhr.statusText}`));
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Upload failed'));
        });

        xhr.addEventListener('abort', () => {
          reject(new Error('Upload cancelled'));
        });

        if (abortSignal) {
          abortSignal.addEventListener('abort', () => {
            xhr.abort();
          });
        }

        xhr.open('POST', `${this.baseUrl}/files/upload`);
        xhr.setRequestHeader('Authorization', this.getAuthHeaders().Authorization as string);
        xhr.send(formData);
      });
    } catch (error) {
      throw new Error(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async uploadFiles(
    files: File[],
    onProgress?: (fileId: string, progress: number) => void
  ): Promise<FileAttachment[]> {
    const uploadPromises = files.map(file =>
      this.uploadFile(file, (progress) => {
        onProgress?.(file.name, progress);
      })
    );

    return Promise.all(uploadPromises);
  }

  private validateFile(file: File): void {
    const maxSize = 50 * 1024 * 1024; // 50MB
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'video/mp4', 'video/webm', 'video/ogg',
      'audio/mpeg', 'audio/wav', 'audio/ogg',
      'application/pdf', 'text/plain',
      'application/zip', 'application/x-rar-compressed'
    ];

    if (file.size > maxSize) {
      throw new Error(`File size too large. Maximum size is ${maxSize / 1024 / 1024}MB`);
    }

    if (!allowedTypes.includes(file.type) && file.type !== '') {
      throw new Error('File type not allowed');
    }
  }

  private mapResponseToFileAttachment(response: any, originalFile: File): FileAttachment {
    const fileType = this.getFileType(originalFile.type);

    return {
      id: response.id || `file-${Date.now()}`,
      name: originalFile.name,
      url: response.url || URL.createObjectURL(originalFile),
      type: fileType,
      size: originalFile.size,
      uploadedAt: new Date().toISOString(),
      uploadedBy: 'current-user', // В реальном приложении из auth store
      thumbnailUrl: response.thumbnailUrl,
      duration: response.duration,
      dimensions: response.dimensions
    };
  }

  private getFileType(mimeType: string): FileAttachment['type'] {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType === 'application/pdf' || mimeType === 'text/plain') return 'document';
    return 'other';
  }

  async deleteFile(fileId: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/files/${fileId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error('Failed to delete file');
      }
    } catch (error) {
      throw new Error(`Delete failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getFileInfo(fileId: string): Promise<FileAttachment> {
    try {
      const response = await fetch(`${this.baseUrl}/files/${fileId}`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error('Failed to get file info');
      }

      return await response.json();
    } catch (error) {
      throw new Error(`Get file info failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

export const fileUploadService = FileUploadService.getInstance();