'use client';

import React from 'react';
import { FileAttachment as FileAttachmentType } from '@/types/files';
import { FileAttachment } from '@/components/ui/file-attachment';

interface MessageAttachmentsProps {
  attachments: FileAttachmentType[];
  messageId: string;
  canDelete?: boolean;
}

export const MessageAttachments: React.FC<MessageAttachmentsProps> = ({
  attachments,
  messageId,
  canDelete = false
}) => {
  if (!attachments || attachments.length === 0) {
    return null;
  }

  const handleRemoveAttachment = (fileId: string) => {
    // TODO: Implement attachment removal from message
    console.log(`Remove attachment ${fileId} from message ${messageId}`);
  };

  return (
    <div className="mt-2 space-y-2">
      {attachments.map((file) => (
        <FileAttachment
          key={file.id}
          file={file}
          onRemove={canDelete ? handleRemoveAttachment : undefined}
          showRemove={canDelete}
          compact
        />
      ))}
    </div>
  );
};