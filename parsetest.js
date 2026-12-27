// Local check of the question parser only (the TypeScript is stripped just enough to run).
const fs = require('fs');
let src = fs.readFileSync('/workspace/ww-new/supabase/functions/chat/index.ts', 'utf8');
const start = src.indexOf('const DIGITS');
const end = src.indexOf('async function query(');
let chunk = src.slice(start, end);
chunk = chunk
  .replace(/: Record<string, string>/g, '').replace(/: Record<string, number>/g, '')
  .replace(/: string\[\]/g, '')
  .replace(/: number \| null/g, '')
  .replace(/: Parsed/g, '')
  .replace(/: string/g, '').replace(/\): boolean/g, ')')
  .replace(/\blet m: RegExpExecArray \| null;/g, 'let m;')
  .replace(/const parsed: Parsed =/g, 'const parsed =').replace(/new Set<string>\(\)/g, 'new Set()')
  .replace(/\btype Parsed = \{[^}]*\};/g, '');
const factory = new Function(chunk + '\nreturn { parseQuestion, describe };');
const { parseQuestion, describe } = factory();

const tests = [
  'SUV under 1.2 million',
  'عايز عربية SUV تحت 1.2 مليون',
  'seven seats under 2 million',
  'electric car under 1.5 million',
  'toyota corolla',
  'under 300000',
  'automatic hybrid under 3 million',
  'pickup truck',
  'عربية عائلية 7 مقاعد تحت 2 مليون',
  'car over 5 million',
];
for (const t of tests) {
  console.log(JSON.stringify(t), '=>', describe(parseQuestion(t)), JSON.stringify(parseQuestion(t)));
}
