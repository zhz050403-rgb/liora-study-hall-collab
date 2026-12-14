// Produce a reader-sized payload from the canonical course. The full course remains
// available for cross-week searches, review, and as a fallback during a rollout.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function* weekPacks(publicDir) {
  const read = rel => JSON.parse(readFileSync(join(publicDir, 'data-chunks', rel), 'utf8'));
  for (const id of ['accounting','economics','mathematics','computing','english']) {
    const {terms, generalFiles, examReview, ...meta} = read('courses/'+id+'.json');
    const rooms = read('rooms/'+id+'.json');
    const overview = terms.map(({weeks,...term}) => ({
      ...term, weeks: weeks.map(({num,title,outline,diagramCount}) => ({num,title,outline,diagramCount}))
    }));
    for (const term of terms) for (const week of term.weeks) {
      const key = term.id+'-'+week.num;
      const sample = id==='accounting' && key==='term1-1';
      const model = sample ? null : rooms[term.id+':'+week.num];
      if (meta.id!==id || !/^term[12]x?-\d+$/.test(key) || (!sample && !model)) {
        throw new Error('Invalid week: '+id+'/'+key);
      }
      yield [id+'/'+key+'.json', JSON.stringify({
        course:{...meta,terms:overview}, term:term.id, week, model,
        lessons:sample ? read('accounting-week1/lessons.json') : undefined
      })];
    }
  }
}
