#!/usr/bin/env node
/* Validate lesson modules: unique ids, required fields, quiz answers, known scenes, glossary keys. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = path.join(root, '_src');
const files = [
  '20_lessons.html', '20a_unit1.html', '21a_unit2.html', '21b_unit3.html',
  '21c_unit4.html', '21d_unit5.html', '21e_unit6.html', '22_lessons_all.html',
];
const code = files.map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
const ctx = { LESSONS: null, TERMS: null, UNIT1: null, UNIT2: null, UNIT3: null, UNIT4: null, UNIT5: null, UNIT6: null };
vm.createContext(ctx);
vm.runInContext(code + '\nthis.LESSONS = LESSONS; this.TERMS = TERMS;', ctx);

const scenes = new Set(['machine', 'cycle', 'datacenter', 'neuromorphic', 'pim', 'quantum', 'photonic', 'thermo', 'analog', 'dashboard']);
const errors = [];
const ids = new Set();
const titles = new Map();

if (!Array.isArray(ctx.LESSONS) || ctx.LESSONS.length !== 24) {
  errors.push(`expected 24 lessons, got ${ctx.LESSONS && ctx.LESSONS.length}`);
}

for (const lesson of ctx.LESSONS || []) {
  for (const key of ['id', 'scene', 'unit', 'title', 'goal', 'try']) {
    if (!lesson[key]) errors.push(`${lesson.id || '?'}: missing ${key}`);
  }
  if (ids.has(lesson.id)) errors.push(`duplicate lesson id ${lesson.id}`);
  ids.add(lesson.id);
  titles.set(lesson.title, (titles.get(lesson.title) || 0) + 1);
  if (!scenes.has(lesson.scene)) errors.push(`${lesson.id}: unknown scene ${lesson.scene}`);
  if (!Array.isArray(lesson.sections) || lesson.sections.length < 2) errors.push(`${lesson.id}: needs at least two sections`);
  if (!Array.isArray(lesson.quiz) || lesson.quiz.length < 2) errors.push(`${lesson.id}: needs two quiz questions`);
  for (const [i, q] of (lesson.quiz || []).entries()) {
    if (!q.q || !Array.isArray(q.a) || q.a.length < 2) errors.push(`${lesson.id} quiz ${i}: malformed`);
    if (q.correct < 0 || q.correct >= (q.a || []).length) errors.push(`${lesson.id} quiz ${i}: correct index out of range`);
  }
  const text = [lesson.goal, lesson.try, ...(lesson.sections || []).map(s => s.t)].join(' ');
  for (const m of text.matchAll(/\{([a-z]+)\}/g)) {
    if (!ctx.TERMS[m[1]]) errors.push(`${lesson.id}: unknown glossary term {${m[1]}}`);
  }
}

for (const [title, n] of titles) {
  if (n > 1) errors.push(`duplicate lesson title: ${title}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`lessons ok: ${ctx.LESSONS.length}`);
