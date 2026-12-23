// Parse complete blocks before touching the file. Never skip a broken block.
function parse(text) {
  const blocks = [];
  const body = text.replace(/\r\n/g, '\n').trim();
  const fenced = body.match(/^```[^\n]*\n([\s\S]*)\n```$/);
  const lines = (fenced ? fenced[1] : body).split('\n');
  let start, separator;
  for (const [i, line] of lines.entries()) {
    if (/^<{6,}\s*(?:ORIGINAL|SEARCH)\s*$/.test(line)) {
      if (start !== undefined) break;
      start = i + 1;
    } else if (/^={6,}\s*$/.test(line) && start !== undefined && separator === undefined) {
      separator = i;
    } else if (/^>{6,}\s*(?:UPDATED|REPLACE)\s*$/.test(line)) {
      if (separator === undefined) return { error: `Malformed block ${blocks.length + 1}` };
      const original = lines.slice(start, separator).join('\n');
      if (!original.trim()) return { error: `Empty ORIGINAL in block ${blocks.length + 1}` };
      blocks.push({ original, updated: lines.slice(separator + 1, i).join('\n') });
      start = separator = undefined;
    } else if (start === undefined && line.trim()) {
      return { error: `Unexpected text at line ${i + 1}; expected ORIGINAL for block ${blocks.length + 1}` };
    }
  }
  if (start !== undefined) return { error: `Incomplete block ${blocks.length + 1}` };
  if (!blocks.length) return { error: 'No valid patch segments found' };
  return { blocks };
}

const escape = str => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\n/g, '\\r?\\n');

module.exports = async function patch({ text, filename }, ctx) {
  const { blocks, error } = parse(text);
  if (error) return `Not patched: ${error}`;

  const source = await ctx.read(filename);
  if (typeof source !== 'string') return `Not patched: cannot read ${filename} as text`;
  const eol = source.match(/\r?\n/)?.[0] || '\n';
  let content = source;
  for (const [i, { original, updated }] of blocks.entries()) {
    const pattern = new RegExp(escape(original), 'g');
    const replacement = updated.replace(/\n/g, eol);
    if (content.search(pattern) !== -1) {
      content = content.replace(pattern, () => replacement);
      continue;
    }

    // Copied snippets can have extra indentation on the first line. Only
    // relax that prefix for a unique multiline match, retaining file indentation.
    const indent = original.match(/^[ \t]+(?=\S)/)?.[0];
    if (indent && original.includes('\n') && updated.startsWith(indent)) {
      const loose = new RegExp('^([ \\t]*)' + escape(original.slice(indent.length)), 'gm');
      const match = loose.exec(content);
      if (match && !loose.test(content)) {
        content = content.replace(loose, (_, prefix) => prefix + replacement.slice(indent.length));
        continue;
      }
    }
    return `Not patched: block ${i + 1}/${blocks.length} ORIGINAL not found in ${filename}: ${JSON.stringify(original.slice(0, 120))}. Re-read the file and retry all blocks.`;
  }

  if (content === source) return 'Not patched: no changes';
  if (await ctx.write(filename, content) === false) return `Not patched: write failed for ${filename}`;
  return 'patched';
};