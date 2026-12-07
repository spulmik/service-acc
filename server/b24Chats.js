// Выбранные чаты Битрикс24 (таблица b24_chats).
// Храним chat_id + parent_chat_id + name — сохранённый набор для модалки
// создания/приглашения сотрудника. Сам список чатов тянется из портала
// через вебхук (workgroup.list + im.v2.Recent.load), здесь — лишь выбор,
// чтобы не обращаться к Битрикс24 каждый раз.
import { query, getPool } from "./db.js";

// Список сохранённых чатов.
export async function listB24Chats() {
  const { rows } = await query(
    "SELECT chat_id, parent_chat_id, name FROM b24_chats ORDER BY parent_chat_id, name",
  );

  return rows.map((r) => ({
    id: Number(r.chat_id),
    parentChatId: Number(r.parent_chat_id),
    name: r.name,
  }));
}

// Заменить набор выбранных чатов (в транзакции).
export async function saveB24Chats(chats) {
  const byId = new Map();

  for (const chat of Array.isArray(chats) ? chats : []) {
    const id = Number(chat?.id);
    const name = String(chat?.name || "").trim();

    if (!Number.isInteger(id) || id <= 0 || !name) {
      continue;
    }

    const parent = Number(chat?.parentChatId);

    byId.set(id, {
      id,
      parentChatId: Number.isInteger(parent) && parent > 0 ? parent : 0,
      name,
    });
  }

  const items = [...byId.values()];
  const client = await getPool().connect();

  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM b24_chats");

    for (const chat of items) {
      await client.query(
        "INSERT INTO b24_chats (chat_id, parent_chat_id, name) VALUES ($1, $2, $3)",
        [chat.id, chat.parentChatId, chat.name],
      );
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  return items;
}
