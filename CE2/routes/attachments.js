import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
    parseUpload,
    listAttachments,
    removeAttachment,
    downloadAttachment,
    verifyUploadTarget,
    createAttachment,
    handleAttachmentError
} from '../controllers/attachmentsController.js';

export { parseUpload };

export const attachmentsRouter = Router({ mergeParams: true });
attachmentsRouter.get('/', requireAuth, listAttachments);
attachmentsRouter.delete('/:attachmentId', requireAuth, removeAttachment);
attachmentsRouter.get('/:attachmentId/download', requireAuth, downloadAttachment);
attachmentsRouter.post('/', requireAuth, verifyUploadTarget, parseUpload, createAttachment);
attachmentsRouter.use(handleAttachmentError);
