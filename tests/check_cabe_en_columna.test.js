const test = require('node:test');
const assert = require('node:assert');
const { pool } = require('../src/db/pool');

test.after(() => pool.end());

test('todo valor permitido por un CHECK cabe en su columna VARCHAR', async () => {
  const { rows } = await pool.query(`
    SELECT t.relname AS tabla, a.attname AS columna, a.atttypmod - 4 AS maximo, m[1] AS valor
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = c.conkey[1]
    CROSS JOIN LATERAL regexp_matches(pg_get_constraintdef(c.oid), '''([^'']*)''::', 'g') m
    WHERE c.contype = 'c' AND array_length(c.conkey, 1) = 1
      AND a.atttypid = 'varchar'::regtype AND length(m[1]) > a.atttypmod - 4`);
  assert.deepStrictEqual(rows, []);
});
