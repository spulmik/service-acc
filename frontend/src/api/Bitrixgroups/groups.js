// Группы Битрикс24.
// getBitrixGroups — список групп портала через вебхук (sonet_group.get).
// getSavedB24Groups / saveB24Groups — выбранные дефолтные группы (b24_groups).
// getBitrixChats — дерево чатов: родители (workgroup.list) + ветки (im.v2.Recent.load).
// getSavedB24Chats / saveB24Chats — выбранные чаты для модалки сотрудника (b24_chats).

export async function getBitrixGroups() {
  const response = await fetch("/api/bitrix/groups", {
    method: "GET",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка получения групп: HTTP ${response.status}`,
    );
  }

  return data?.groups || [];
}

export async function getBitrixChats() {
  const response = await fetch("/api/bitrix/chats", {
    method: "GET",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка получения чатов: HTTP ${response.status}`,
    );
  }

  return data?.chats || [];
}

export async function getSavedB24Groups() {
  const response = await fetch("/api/b24-groups", {
    method: "GET",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка получения дефолтных групп: HTTP ${response.status}`,
    );
  }

  return data?.groupIds || [];
}

export async function saveB24Groups(groupIds) {
  const response = await fetch("/api/b24-groups", {
    method: "PUT",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ groupIds }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка сохранения групп: HTTP ${response.status}`,
    );
  }

  return data;
}

export async function getSavedB24Chats() {
  const response = await fetch("/api/b24-chats", {
    method: "GET",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка получения выбранных чатов: HTTP ${response.status}`,
    );
  }

  return data?.chats || [];
}

export async function saveB24Chats(chats) {
  const response = await fetch("/api/b24-chats", {
    method: "PUT",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ chats }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка сохранения чатов: HTTP ${response.status}`,
    );
  }

  return data;
}