// Справочник алиасов ролей (таблица roles_plan).
// Название роли → алиас (например, User → u).
// Управление (CRUD) — модалка «Алиасы для ролей» в настройках.

export async function getAllRoleAlias() {
  const response = await fetch("/api/roles-plan", {
    method: "GET",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка получения ролей: HTTP ${response.status}`,
    );
  }

  return data?.alias || [];
}

export async function createRoleAlias(entry) {
  const response = await fetch("/api/roles-plan", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(entry),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка сохранения алиаса: HTTP ${response.status}`,
    );
  }

  return data?.roleAlias;
}

export async function updateRoleAlias(id, entry) {
  const response = await fetch(`/api/roles-plan/${encodeURIComponent(id)}`, {
    method: "PUT",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(entry),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка обновления алиаса: HTTP ${response.status}`,
    );
  }

  return data?.roleAlias;
}

export async function deleteRoleAlias(id) {
  const response = await fetch(`/api/roles-plan/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка удаления алиаса: HTTP ${response.status}`,
    );
  }

  return data;
}