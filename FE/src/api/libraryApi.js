import { api } from './http.js';

export async function fetchCollegeLibrary() {
  const { data } = await api.get('/data/student-tasks.json', {
    label: 'College library',
    skipUnauthorizedHandler: true,
  });
  if (!Array.isArray(data)) throw new Error('The college library has an invalid format.');
  const text = (value, fallback = '') =>
    typeof value === 'string' && value.trim() ? value.trim() : fallback;

  return data.map((item, index) => {
    if (!item || typeof item !== 'object' || !text(item.title)) {
      throw new Error(`Library template ${index + 1} is missing a valid title.`);
    }
    const course = text(item.course, 'General');
    const category = text(item.category, 'College');
    return {
      externalId: index + 1,
      title: text(item.title),
      description: text(item.description),
      status: 'todo',
      priority: ['low', 'medium', 'high', 'urgent'].includes(item.priority) ? item.priority : 'medium',
      category,
      course,
      tags: [...new Set([course, category])],
    };
  });
}
