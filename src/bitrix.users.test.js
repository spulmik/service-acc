// Проверка создания пользователя Битрикс24 и добавления в чаты без похода
// в портал: fetch застаблен. Запуск: node src/bitrix.users.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addBitrixUser,
  addBitrixUserToChats,
  resolveChatWorkgroups,
  inviteGuestsToCollab,
  getBitrixUsers,
} from "./bitrix.js";

const env = {
  BITRIX_WEBHOOK_URL: "https://portal.bitrix24.ru/rest/1/test/",
};

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("getBitrixUsers: ADMIN_MODE=true, ACTIVE boolean, USER_TYPE, онлайн выше", async (t) => {
  let sent = null;

  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.ok(String(url).includes("user.get"));
    sent = JSON.parse(options.body);
    return jsonResponse({
      result: [
        {
          ID: "1",
          NAME: "Иван",
          LAST_NAME: "Иванов",
          EMAIL: "ivanov@energy-team.ru",
          ACTIVE: true,
          IS_ONLINE: "N",
          USER_TYPE: "employee",
        },
        {
          ID: "11059",
          EMAIL: "n.aleksandrova@energy-team.club",
          ACTIVE: true,
          IS_ONLINE: "Y",
          USER_TYPE: "extranet",
        },
      ],
      total: 2,
    });
  });

  const users = await getBitrixUsers(env);

  assert.equal(sent.ADMIN_MODE, true);
  assert.equal(users.length, 2);
  // Портал вернул офлайн первым — сортировка поднимает онлайн наверх.
  assert.equal(users[0].id, 11059);
  assert.equal(users[0].online, "Y");
  assert.equal(users[0].userType, "extranet");
  assert.equal(users[0].active, true);
  assert.equal(users[0].name, "");
  assert.equal(users[0].email, "n.aleksandrova@energy-team.club");
  assert.equal(users[1].id, 1);
  assert.equal(users[1].online, "N");
});

test("addBitrixUser: сотрудник — плоские поля, EXTRANET=N, возвращает id", async (t) => {
  let sent = null;

  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.ok(String(url).includes("user.add"));
    sent = JSON.parse(options.body);
    return jsonResponse({ result: 123 });
  });

  const userId = await addBitrixUser(env, {
    email: "ivanov@energy-team.ru",
    firstName: "Иван",
    lastName: "Иванов",
    middleName: "Иванович",
    position: "Менеджер",
  });

  assert.equal(userId, 123);
  assert.equal(sent.EMAIL, "ivanov@energy-team.ru");
  assert.equal(sent.NAME, "Иван");
  assert.equal(sent.LAST_NAME, "Иванов");
  assert.equal(sent.SECOND_NAME, "Иванович");
  assert.equal(sent.WORK_POSITION, "Менеджер");
  assert.equal(sent.EXTRANET, "N");
});

test("addBitrixUser: минимальный набор и UF_DEPARTMENT", async (t) => {
  let sent = null;

  t.mock.method(globalThis, "fetch", async (url, options) => {
    sent = JSON.parse(options.body);
    return jsonResponse({ result: 124 });
  });

  const userId = await addBitrixUser(env, {
    email: "petrov@energy-team.ru",
    firstName: "Пётр",
    ufDepartment: [1],
  });

  assert.equal(userId, 124);
  assert.equal(sent.EXTRANET, "N");
  assert.equal(sent.LAST_NAME, "");
  assert.ok(!("SECOND_NAME" in sent));
  assert.deepEqual(sent.UF_DEPARTMENT, [1]);
});

test("addBitrixUserToChats: ошибка одного чата не прерывает остальные", async (t) => {
  const calls = [];

  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.ok(String(url).includes("im.chat.user.add"));
    const body = JSON.parse(options.body);
    calls.push(body);

    if (body.CHAT_ID === 53131) {
      return jsonResponse(
        { error: "ACCESS_DENIED", error_description: "Нет доступа к чату" },
        400,
      );
    }

    return jsonResponse({ result: true });
  });

  const result = await addBitrixUserToChats(env, 123, [415, 53131, 47543]);

  assert.deepEqual(result.added, [415, 47543]);
  assert.equal(result.failed.length, 1);
  assert.equal(result.failed[0].chatId, 53131);
  assert.deepEqual(calls[0], { CHAT_ID: 415, USERS: [123] });
});

test("resolveChatWorkgroups: ветка → воркруппа родителя, дедуп, неизвестные chats пропускаются", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.ok(String(url).includes("socialnetwork.api.workgroup.list"));
    return jsonResponse({
      result: {
        workgroups: [
          {
            id: 37,
            name: "ЕТ - Проекты АКЦ. АФ Банк",
            type: "collab",
            dialogId: "chat415",
          },
        ],
      },
    });
  });

  const collabs = await resolveChatWorkgroups(env, [
    { id: 53131, parentChatId: 415 },
    { id: 415, parentChatId: 0 },
    { id: 999, parentChatId: 0 },
  ]);

  assert.deepEqual(collabs, [{ id: 37, name: "ЕТ - Проекты АКЦ. АФ Банк" }]);
});

test("inviteGuestsToCollab: collabId + users[{email}], успех", async (t) => {
  let sent = null;

  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.ok(String(url).includes("intranet.invite.inviteUsersToCollab"));
    sent = JSON.parse(options.body);
    return jsonResponse({ status: "success", data: true, errors: [] });
  });

  await inviteGuestsToCollab(env, 37, ["guest@example.com"]);

  assert.deepEqual(sent, {
    collabId: 37,
    users: [{ email: "guest@example.com" }],
  });
});

test("inviteGuestsToCollab: отказ контроллера COLLAB_INVITE_* — ошибка с текстом", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    jsonResponse({
      status: "error",
      data: null,
      errors: [
        {
          code: "COLLAB_INVITE_PORTAL_DISABLED",
          message: "Приглашение внешних пользователей отключено",
        },
      ],
    }),
  );

  await assert.rejects(
    () => inviteGuestsToCollab(env, 37, ["guest@example.com"]),
    /Приглашение внешних пользователей отключено/,
  );
});
