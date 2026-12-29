// First content of a new website: the starting articles. Pictures, videos, team members
// and client testimonials are left empty on purpose – they must be real, so they are
// added by the admin.
import { ARTICLES } from './articles.js';

export function seedContent(db) {
  for (const a of ARTICLES) db.insert('content', { kind: 'posts', ...a });
}
