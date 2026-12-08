export function sampleRoutes(program, count, depth) {
  if (!Number.isInteger(count) || count < 2 || !Number.isInteger(depth) || depth < 1) {
    throw new Error('试播路线数无效');
  }
  const lines = [`program ${program}`];
  for (let level = 0; level < depth; level++) {
    lines.push(`function route_${level}(start: integer): integer`);
    lines.push(`  select visitor_choice_${level}`);
    for (let branch = 0; branch < count; branch++) {
      lines.push(`  case ${branch}`);
      if (level + 1 === depth) {
        lines.push('    wait visitor', '    light(start)');
      } else {
        lines.push(`    route_${level + 1}(start)`);
      }
    }
    lines.push('  end', '  return start', 'end');
  }
  return lines.join('\n');
}
