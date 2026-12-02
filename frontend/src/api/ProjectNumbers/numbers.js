// Справочник нумерации проектов (таблица project_number_plan).
// Название проекта → номер (например, АФБ → 01).
// Управление (CRUD) — модалка «Нумерация проектов» в настройках.

export async function getAllProjectNumbers() {
  const response = await fetch("/api/project-numbers", {
    method: "GET",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка получения нумерации: HTTP ${response.status}`,
    );
  }

  return data?.numbers || [];
}

export async function createProjectNumber(entry) {
  const response = await fetch("/api/project-numbers", {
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
      data?.error || `Ошибка сохранения номера: HTTP ${response.status}`,
    );
  }

  return data?.projectNumber;
}

export async function updateProjectNumber(id, entry) {
  const response = await fetch(`/api/project-numbers/${encodeURIComponent(id)}`, {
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
      data?.error || `Ошибка обновления номера: HTTP ${response.status}`,
    );
  }

  return data?.projectNumber;
}

export async function deleteProjectNumber(id) {
  const response = await fetch(`/api/project-numbers/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка удаления номера: HTTP ${response.status}`,
    );
  }

  return data;
}