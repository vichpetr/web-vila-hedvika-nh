export interface FioTransaction {
  id: string; // column22
  date: string; // column0
  amount: number; // column1
  currency: string; // column14
  senderAccount: string | null; // column2
  senderBank: string | null; // column3
  senderName: string | null; // column7
  variableSymbol: string | null; // column5
}

export async function fetchFioTransactions(token: string): Promise<FioTransaction[]> {
  if (!token || token.trim() === "" || token.includes("*")) {
    throw new Error("Neplatný Fio API Token (pravděpodobně není nastaven nebo je maskován)");
  }

  const cleanToken = token.trim();
  const url = `https://www.fio.cz/ib_api/rest/last/${cleanToken}/transactions.json`;
  
  // Log request (masking most of the token for security)
  const maskedToken = cleanToken.length > 10 
    ? `${cleanToken.slice(0, 4)}...${cleanToken.slice(-4)}`
    : "***";
  console.log(`Fio API Request: https://www.fio.cz/ib_api/rest/last/${maskedToken}/transactions.json`);

  let response;
  try {
    response = await fetch(url);
  } catch (e: any) {
    throw new Error(`Nepodařilo se spojit s Fio bankou: ${e.message}`);
  }
  
  if (response.status === 409) {
    throw new Error("Fio API Limit: Požadavky lze posílat max. jednou za 30 sekund.");
  }
  
  const contentType = response.headers.get("content-type") || "";
  
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("Fio API: Neplatný nebo neaktivní token.");
    }
    throw new Error(`Fio API Error: ${response.statusText} (${response.status})`);
  }

  if (!contentType.includes("application/json")) {
    const text = await response.text();
    console.error("Fio returned non-JSON response:", text.slice(0, 500));
    throw new Error(`Banka vrátila neplatný formát dat (pravděpodobně chybová HTML stránka). Status: ${response.status}. Typ: ${contentType}`);
  }

  try {
    const data = await response.json() as any;
    const transactionList = data.accountStatement?.transactionList?.transaction || [];
    
    // Fio returns single transaction as object, multiple as array
    const transactions = Array.isArray(transactionList) ? transactionList : [transactionList];
    
    if (transactions.length === 0 || (transactions.length === 1 && !transactions[0])) {
      return [];
    }

    return transactions.map((t: any) => ({
      id: t.column22?.value?.toString() || "",
      date: t.column0?.value || "",
      amount: t.column1?.value || 0,
      currency: t.column14?.value || "CZK",
      senderAccount: t.column2?.value || null,
      senderBank: t.column3?.value || null,
      senderName: t.column7?.value || t.column8?.value || null,
      variableSymbol: t.column5?.value?.toString() || null,
    }));
  } catch (e: any) {
    throw new Error(`Chyba při zpracování dat z banky: ${e.message}`);
  }
}
