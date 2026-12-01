// Bitrix24 REST через входящий вебхук
// URL вебхука (BITRIX_WEBHOOK_URL в .env) — секрет, только серверная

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

// Группы портала (рабочие группы и проекты) — sonet_group.get.
export async function getBitrixGroups(env) {
  const groups = await bitrixListAll(env, "sonet_group.get", {
    ORDER: { NAME: "ASC" },
  });

  return groups.map((group) => ({
    id: Number(group.ID),
    name: String(group.NAME || ""),
    active: group.ACTIVE === "Y",
    closed: group.CLOSED === "Y",
    opened: group.OPENED === "Y",
    visible: group.VISIBLE === "Y",
    project: group.PROJECT === "Y",
    ownerId: Number(group.OWNER_ID) || null,
    numberOfMembers: Number(group.NUMBER_OF_MEMBERS) || 0,
  }));
}

// Пользователи портала — user.get.
export async function getBitrixUsers(env) {
  const users = await bitrixListAll(env, "user.get", {
    ORDER: { LAST_NAME: "ASC" },
  });

  return users.map((user) => ({
    id: Number(user.ID),
    name: String(user.NAME || ""),
    lastName: String(user.LAST_NAME || ""),
    email: String(user.EMAIL || ""),
    workPosition: String(user.WORK_POSITION || ""),
    active: user.ACTIVE === "Y",
  }));
}