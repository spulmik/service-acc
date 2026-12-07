// Пользователи портала Битрикс24 (user.get через вебхук на бэкенде).

export async function getUsers() {
  const response = await fetch("/api/bitrix/users", {
    method: "GET",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка получения пользователей Bitrix24: HTTP ${response.status}`,
    );
  }

  return data?.users || [];
}
