// Bitrix24 REST через входящий вебхук

const REQUEST_TIMEOUT_MS = 15000;

// Bitrix отдаёт списки по 50 записей на страницу; ограничиваем число
// страниц, чтобы не зациклиться на очень большом портале.
const MAX_PAGES = 20;

function webhookBase(env) {
  const raw = String(env.BITRIX_WEBHOOK_URL || "").trim();

  if (!raw) return "";

  let url;

  try {
    url = new URL(raw);
  } catch {
    return "";
  }

  if (url.protocol !== "https:" || url.username || url.password) {
    return "";
  }

  url.search = "";
  url.hash = "";

  if (!url.pathname.endsWith("/")) {
    url.pathname += "/";
  }

  return url.toString();
}

export async function bitrixCall(env, method, params = {}) {
  const base = webhookBase(env);

  if (!base) {
    throw new Error(
      "BITRIX_WEBHOOK_URL не задан или некорректен (https-URL входящего вебхука)",
    );
  }

  const response = await fetch(new URL(method, base), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(params),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data || data.error) {
    throw new Error(
      data?.error_description ||
        data?.error ||
        `Bitrix24 HTTP ${response.status}`,
    );
  }

  return data;
}

// Список целиком, постранично (start — смещение следующей страницы).
async function bitrixListAll(env, method, params = {}) {
  const items = [];
  let start = 0;

  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await bitrixCall(env, method, { ...params, start });
    const batch = Array.isArray(data.result) ? data.result : [];

    items.push(...batch);

    if (typeof data.next !== "number" || batch.length === 0) {
      break;
    }

    start = data.next;
  }

  return items;
}

// // Группы портала (рабочие группы и проекты) — sonet_group.get.
// export async function getBitrixGroups(env) {
//   const groups = await bitrixListAll(env, "sonet_group.get", {
//     ORDER: { NAME: "ASC" },
//   });

//   return groups.map((group) => ({
//     id: Number(group.ID),
//     name: String(group.NAME || ""),
//     active: group.ACTIVE === "Y",
//     closed: group.CLOSED === "Y",
//     opened: group.OPENED === "Y",
//     visible: group.VISIBLE === "Y",
//     project: group.PROJECT === "Y",
//     ownerId: Number(group.OWNER_ID) || null,
//     numberOfMembers: Number(group.NUMBER_OF_MEMBERS) || 0,
//   }));
// }

// Пользователи портала — user.get. ADMIN_MODE=true (вебхук от админа):
// без него по умолчанию возвращаются только сотрудники и экстранет-
// пользователи из групп, в которых состоит текущий пользователь, —
// гости чужих коллабов в список не попадают. ACTIVE — boolean.
export async function getBitrixUsers(env) {
  const users = await bitrixListAll(env, "user.get", {
    ORDER: { LAST_NAME: "ASC" },
    ADMIN_MODE: true,
  });

  return users
    .map((user) => ({
      id: Number(user.ID),
      name: String(user.NAME || ""),
      lastName: String(user.LAST_NAME || ""),
      email: String(user.EMAIL || ""),
      online: String(user.IS_ONLINE || ""),
      workPosition: String(user.WORK_POSITION || ""),
      active: user.ACTIVE === true || user.ACTIVE === "Y",
      userType: String(user.USER_TYPE || "employee"),
    }))
    // Онлайн — выше. Сортируем сами: ORDER по IS_ONLINE порталом не
    // поддерживается; sort стабилен — внутри групп остаётся LAST_NAME ASC.
    .sort((a, b) => Number(b.online === "Y") - Number(a.online === "Y"));
}

// Дерево чатов портала: родители — рабочие группы/проекты из
// socialnetwork.api.workgroup.list (shouldSelectDialogId), ветки —
// im.v2.Recent.load.json с filter[parentId]. im.v2.* — внутренний
// недокументированный API мессенджера: принимает form-urlencoded,
// отвечает в формате контроллера {status, data, errors}, путь к
// массиву чатов может меняться между версиями портала.

const RECENT_LOAD_LIMIT = 200;

// Первый массив объектов, похожих на чаты (dialogId + parentChatId),
// вместе с путём к нему — путь логируем, чтобы зафиксировать формат.
function findChatsArray(node, path, depth) {
  if (!node || typeof node !== "object" || depth > 8) return null;

  if (Array.isArray(node)) {
    const chats = node.filter(
      (item) =>
        item &&
        typeof item === "object" &&
        "dialogId" in item &&
        "parentChatId" in item,
    );

    if (chats.length) return { path, chats };
  }

  for (const key in node) {
    const found = findChatsArray(node[key], `${path}.${key}`, depth + 1);
    if (found) return found;
  }

  return null;
}

// Ветки одного родительского чата — im.v2.Recent.load.json.
async function bitrixRecentChats(env, parentChatId) {
  const base = webhookBase(env);

  if (!base) {
    throw new Error(
      "BITRIX_WEBHOOK_URL не задан или некорректен (https-URL входящего вебхука)",
    );
  }

  const body = new URLSearchParams({
    limit: String(RECENT_LOAD_LIMIT),
    "filter[recentSection]": "collabDefault",
    "filter[parentId]": String(parentChatId),
    "filter[unread]": "N",
  });

  const response = await fetch(new URL("im.v2.Recent.load.json", base), {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data || data.status === "error") {
    throw new Error(
      data?.errors?.[0]?.message ||
        data?.error_description ||
        `Bitrix24 HTTP ${response.status}`,
    );
  }

  return findChatsArray(data, "$", 0) || { path: null, chats: [] };
}

// Родительские чаты: рабочие группы и проекты, у которых есть чат.
async function bitrixWorkgroupChats(env) {
  const items = [];
  let start = 0;

  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await bitrixCall(env, "socialnetwork.api.workgroup.list", {
      filter: { ACTIVE: "Y", CLOSED: "N" },
      select: ["ID", "NAME", "TYPE"],
      params: { shouldSelectDialogId: "Y" },
      start,
    });

    const batch = Array.isArray(data.result?.workgroups)
      ? data.result.workgroups
      : [];

    for (const item of batch) {
      const id = Number(item.id ?? item.ID);
      const name = String(item.name ?? item.NAME ?? "").trim();
      const type = String(item.type ?? item.TYPE ?? "").toLowerCase();
      const dialogId = String(item.dialogId ?? item.DIALOG_ID ?? "").trim();

      if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        !name ||
        !dialogId.startsWith("chat")
      ) {
        continue;
      }

      items.push({ id, name, type, dialogId });
    }

    if (typeof data.next !== "number" || batch.length === 0) {
      break;
    }

    start = data.next;
  }

  return items;
}

function chatNode(chat) {
  return {
    id: Number(chat.id),
    name: String(chat.name || ""),
    dialogId: String(chat.dialogId || ""),
    parentChatId: Number(chat.parentChatId) || 0,
    type: String(chat.type || ""),
  };
}

// Дерево чатов: на каждый родительский чат — один запрос веток (N+1).
// Ошибка веток одного родителя не роняет весь список.
export async function getBitrixChats(env) {
  const workgroups = await bitrixWorkgroupChats(env);
  const chats = [];
  let arrayPathLogged = false;

  for (const group of workgroups) {
    const chatId = Number(group.dialogId.slice(4));

    if (!Number.isSafeInteger(chatId) || chatId <= 0) {
      continue;
    }

    let children = [];

    try {
      const found = await bitrixRecentChats(env, chatId);

      if (!arrayPathLogged && found.path) {
        console.log("[B24 CHATS] Массив чатов в ответе im.v2:", found.path);
        arrayPathLogged = true;
      }

      if (found.chats.length >= RECENT_LOAD_LIMIT) {
        console.warn("[B24 CHATS] Достигнут limit веток, возможны потери:", {
          chatId,
          limit: RECENT_LOAD_LIMIT,
        });
      }

      children = found.chats
        .filter((chat) => Number(chat.parentChatId) === chatId)
        .map(chatNode);
    } catch (error) {
      console.error("[B24 CHATS] Не удалось получить ветки:", {
        chatId,
        name: group.name,
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }

    chats.push({
      id: chatId,
      name: group.name,
      dialogId: group.dialogId,
      type: group.type,
      workgroupId: group.id,
      children,
    });
  }

  return chats;
}

// Создание сотрудника портала — user.add (приглашение уходит на EMAIL).
// EXTRANET=N; портал требует UF_DEPARTMENT (департамент) — без него
// ошибка no_extranet_field. Гости приглашаются отдельно: inviteGuestsToCollab.
export async function addBitrixUser(
  env,
  { email, firstName, lastName, middleName, position, ufDepartment },
) {
  const params = {
    EMAIL: email,
    NAME: firstName,
    LAST_NAME: lastName || "",
    EXTRANET: "N",
  };

  if (middleName) {
    params.SECOND_NAME = middleName;
  }

  if (position) {
    params.WORK_POSITION = position;
  }

  if (Array.isArray(ufDepartment) && ufDepartment.length) {
    params.UF_DEPARTMENT = ufDepartment;
  }

  const data = await bitrixCall(env, "user.add", params);
  const userId = Number(data.result);

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error("user.add не вернул ID пользователя");
  }

  return userId;
}

// Выбранные чаты → их воркруппы (коллабы) для приглашения гостя.
// Ветка относится к воркгруппе своего родителя; родитель — к своей.
export async function resolveChatWorkgroups(env, chats) {
  const workgroups = await bitrixWorkgroupChats(env);
  const byChatId = new Map();

  for (const group of workgroups) {
    const chatId = Number(group.dialogId.slice(4));

    if (Number.isSafeInteger(chatId) && chatId > 0) {
      byChatId.set(chatId, group);
    }
  }

  const byGroupId = new Map();

  for (const chat of chats) {
    const rootChatId =
      Number(chat.parentChatId) > 0 ? Number(chat.parentChatId) : Number(chat.id);
    const group = byChatId.get(rootChatId);

    if (group && !byGroupId.has(group.id)) {
      byGroupId.set(group.id, { id: group.id, name: group.name });
    }
  }

  return [...byGroupId.values()];
}

// Приглашение гостя в коллаб по email — intranet.invite.inviteUsersToCollab
// (внутренний контроллер, как кнопка «Гость» в UI коллаба). collabId — id
// воркруппы. Пользователь портала не создаётся: доступ даёт само приглашение.
// Ответ в формате контроллера {data, errors:[{code, message}]}; отказы —
// коды COLLAB_INVITE_* (настройки портала, модули, права, тариф).
export async function inviteGuestsToCollab(env, collabId, emails) {
  const data = await bitrixCall(env, "intranet.invite.inviteUsersToCollab", {
    collabId,
    users: emails.map((email) => ({ email })),
  });

  const controllerError = Array.isArray(data?.errors) ? data.errors[0] : null;

  if (data?.status === "error" || controllerError) {
    throw new Error(
      controllerError?.message ||
        controllerError?.code ||
        "Приглашение в коллаб отклонено",
    );
  }

  return data?.result ?? data?.data ?? null;
}

// Добавление пользователя в выбранные чаты — im.chat.user.add на каждый чат.
// Ошибка одного чата не прерывает остальные: собираем added/failed.
export async function addBitrixUserToChats(env, userId, chatIds) {
  const added = [];
  const failed = [];

  for (const chatId of chatIds) {
    try {
      await bitrixCall(env, "im.chat.user.add", {
        CHAT_ID: chatId,
        USERS: [userId],
      });
      added.push(chatId);
    } catch (error) {
      failed.push({
        chatId,
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return { added, failed };
}