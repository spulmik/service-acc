// // Дефолтные группы Битрикс24 (таблица b24_groups).
// // Храним только group_id — это группы портала, в которые по умолчанию
// // добавлять пользователей. Сам список групп тянется из портала через
// // вебхук (sonet_group.get), здесь — лишь выбранный набор.
// import { query, getPool } from "./db.js";

// // Список сохранённых group_id.
// export async function listB24Groups() {
//   const { rows } = await query(
//     "SELECT group_id FROM b24_groups ORDER BY group_id",
//   );

//   return rows.map((r) => Number(r.group_id));
// }

// // Заменить набор дефолтных групп выбранным (в транзакции).
// export async function saveB24Groups(groupIds) {
//   const ids = [
//     ...new Set(
//       (Array.isArray(groupIds) ? groupIds : [])
//         .map((v) => Number(v))
//         .filter((n) => Number.isInteger(n) && n > 0),
//     ),
//   ];

//   const client = await getPool().connect();

//   try {
//     await client.query("BEGIN");
//     await client.query("DELETE FROM b24_groups");

//     for (const id of ids) {
//       await client.query(
//         "INSERT INTO b24_groups (group_id) VALUES ($1)",
//         [id],
//       );
//     }

//     await client.query("COMMIT");
//   } catch (err) {
//     await client.query("ROLLBACK");
//     throw err;
//   } finally {
//     client.release();
//   }

//   return ids;
// }