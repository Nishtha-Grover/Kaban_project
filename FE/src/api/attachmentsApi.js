import { api } from './http.js';

export async function listAttachments(taskId, page = 1) {
  const { data } = await api.get(`/api/tasks/${taskId}/attachments?page=${page}`, {
    label: 'Load attachments',
  });
  return data;
}

export async function uploadAttachment(taskId, file, onProgress) {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post(`/api/tasks/${taskId}/attachments`, form, {
    label: 'Upload attachment',
    timeout: 60000,
    onUploadProgress: (event) => {
      if (!onProgress || !event.total) return;
      onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
    },
  });
  return data.attachment;
}

export async function deleteAttachment(taskId, attachmentId) {
  await api.delete(`/api/tasks/${taskId}/attachments/${attachmentId}`, {
    data: {},
    label: 'Remove attachment',
  });
}

export function attachmentDownloadUrl(taskId, attachmentId) {
  return `/api/tasks/${taskId}/attachments/${attachmentId}/download`;
}
