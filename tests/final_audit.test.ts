import assert from 'node:assert/strict';
import { fuzzyScore, searchCommands } from '../src/shared/commandRegistry';
import {
  inferColumnMapping,
  isContentSafe,
  parseCSVRows,
  validateAndMapRows,
} from '../src/shared/taskImport';
import type { TaskItem } from '../src/types';

console.log('--- 1. Command Registry & Fuzzy Search tests ---');
{
  assert.ok(fuzzyScore('Start Focus Session', 'focus') > 0);
  assert.ok(fuzzyScore('Open Analytics & Heatmap', 'oah') > 0);
  const results = searchCommands('theme');
  assert.ok(results.some((c) => c.id === 'action-toggle-theme'));
}

console.log('--- 2. Task Import CSV, Validation, Security & Duplicate tests ---');
{
  assert.equal(isContentSafe('Title,Priority\n"Task 1",high'), true);
  assert.equal(isContentSafe('<script>alert(1)</script>'), false);

  const csv = [
    'Title,Description,Priority,Due Date,Status,Category,Estimated Minutes,Project',
    '"Study Trees","Binary search trees",high,2026-12-05,todo,Study,45,"CS101"',
    '"",Missing title,low,bad-date,todo,Study,20,"CS101"',
  ].join('\n');

  const rows = parseCSVRows(csv);
  assert.equal(rows.length, 3);
  const mapping = inferColumnMapping(rows[0]);
  assert.equal(mapping[0], 'title');
  assert.equal(mapping[3], 'dueDate');

  const existing: TaskItem[] = [
    { id: 't1', title: 'Study Trees', dueDate: '2026-12-05', completed: false },
  ];
  const parsed = validateAndMapRows(rows.slice(1), mapping, existing);
  assert.equal(parsed[0].valid, true);
  assert.equal(parsed[0].isDuplicate, true);
  assert.equal(parsed[1].valid, false);
  assert.ok(parsed[1].errors.length >= 2);
}

console.log('ALL FINAL AUDIT TESTS PASSED!');
