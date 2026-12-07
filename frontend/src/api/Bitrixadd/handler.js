// Приглашение в Битрикс24: создание пользователя + добавление в чаты
// одним запросом (гостю группа экстранета передаётся сразу при создании).
export async function inviteb24(userData) {
    const response = await fetch("/api/bitrix/invite", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Ошибка приглашения пользователя: HTTP ${response.status}`,
    );
  }

  return data;
    
}