// Справочник нумерации проектов (таблица project_number_plan).
// Название проекта → номер (например, АФБ → 01). Ведём в своей БД,
// чтобы менять нумерацию через настройки без правки кода.
import { query } from "./db.js";

const SELECT_COLS = "id, name, number";

function validate(data) {
  const name = String(data.name || "").trim();
  const number = String(data.number || "").trim();

  if (!name) {
    throw new Error("Укажите название проекта");
  }

  if (!number) {
    throw new Error("Укажите номер проекта");
  }

  return { name, number };
}

export async function listProjectNumbers() {
  const { rows } = await query(
    `SELECT ${SELECT_COLS} FROM project_number_plan ORDER BY name`,
  );

  return rows;
}

export async function createProjectNumber(data = {}) {
  const { name, number } = validate(data);

  const { rows } = await query(
    `INSERT INTO project_number_plan (name, number)
     VALUES ($1, $2)
     ON CONFLICT (name) DO UPDATE
       SET number = EXCLUDED.number,
           updated_at = now()
     RETURNING ${SELECT_COLS}`,
    [name, number],
  );

  return rows[0];
}

export async function updateProjectNumber(id, data = {}) {
  const { name, number } = validate(data);

  const { rows } = await query(
    `UPDATE project_number_plan
       SET name = $2, number = $3, updated_at = now()
     WHERE id = $1
     RETURNING ${SELECT_COLS}`,
    [id, name, number],
  );

  return rows[0] || null;
}

export async function deleteProjectNumber(id) {
  const { rowCount } = await query(
    "DELETE FROM project_number_plan WHERE id = $1",
    [id],
  );

  return rowCount > 0;
}