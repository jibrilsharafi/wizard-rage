// Rewrites the index of docs/decisions/README.md from the titles of the other files: npm run decisions
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const DIR = new URL('../docs/decisions/', import.meta.url);
const MARK = '## Index\n';
const read = async name => (await readFile(new URL(name, DIR), 'utf8')).replaceAll('\r\n', '\n');
// The way GitHub names the place of a title
const anchor = title => title.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replaceAll(' ', '-');

/** Every file with its title and its decisions, each with its text. */
export async function decisions() {
  const files = (await readdir(DIR)).filter(f => f.endsWith('.md') && f !== 'README.md').sort();
  return Promise.all(
    files.map(async file => {
      const text = await read(file);
      return {
        file,
        title: text.match(/^# (.+)/)[1],
        list: text
          .split(/^### /m)
          .slice(1)
          .map(part => ({ title: part.slice(0, part.indexOf('\n')), text: part })),
      };
    }),
  );
}

/** The readme as it is, and as it must be. */
export async function index() {
  const now = await read('README.md'),
    all = await decisions();
  const list = all.map(
    ({ file, title, list }) =>
      `\n### [${title}](${file})\n\n${list.map(d => `- [${d.title}](${file}#${anchor(d.title)})\n`).join('')}`,
  );
  return { now, next: now.slice(0, now.indexOf(MARK)) + MARK + list.join('') };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { next } = await index();
  await writeFile(new URL('README.md', DIR), next);
}
