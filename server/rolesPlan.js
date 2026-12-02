// Справочник алиасов ролей (таблица roles_plan).
// Название роли → алиас (например, User → u).
// чтобы менять алиас через настройки без правки кода.
import { query } from "./db.js";

const SELECT_COLS = "id, name, alias";

function validate(data) {
  const name = String(data.name || "").trim();
  const alias = String(data.alias || "").trim();

  if (!name) {
    throw new Error("Укажите название роли");
  }

  if (!alias) {
    throw new Error("Укажите алиас роли");
  }

  return { name, alias };
}

export async function listRoleAlias() {
  const { rows } = await query(
    `SELECT ${SELECT_COLS} FROM roles_plan ORDER BY name`,
  );

  return rows;
}

export async function createRoleAlias(data = {}) {
  const { name, alias } = validate(data);

  const { rows } = await query(
    `INSERT INTO roles_plan (name, alias)
     VALUES ($1, $2)
     ON CONFLICT (name) DO UPDATE
       SET alias = EXCLUDED.alias,
           updated_at = now()
     RETURNING ${SELECT_COLS}`,
    [name, alias],
  );

  return rows[0];
}

export async function updateRoleAlias(id, data = {}) {
  const { name, alias } = validate(data);

  const { rows } = await query(
    `UPDATE roles_plan
       SET name = $2, alias = $3, updated_at = now()
     WHERE id = $1
     RETURNING ${SELECT_COLS}`,
    [id, name, alias],
  );

  return rows[0] || null;
}

export async function deleteRoleAlias(id) {
  const { rowCount } = await query(
    "DELETE FROM roles_plan WHERE id = $1",
    [id],
  );

  return rowCount > 0;
}