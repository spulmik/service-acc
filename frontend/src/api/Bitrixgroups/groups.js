export async function getBitrixGroups() {
    const response = await fetch("/api/bitrix/groups", {
    method: "GET",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
    });

    const data = await response.json().catch(() => null);
    
    if (!response.ok){
        throw new Error(
            data?.error || `Ошибка получения коллаб: http: ${response.status}`,
        );
    }
    return data?.id.name || [];
}
