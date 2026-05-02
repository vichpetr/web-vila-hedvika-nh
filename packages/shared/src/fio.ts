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
  const url = `https://www.fio.cz/ib_api/rest/last/${token}/transactions.json`;
  const response = await fetch(url);
  
  if (response.status === 409) {
    throw new Error("Fio API Rate Limit (wait 30s)");
  }
  
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("Invalid Fio API Token");
    }
    throw new Error(`Fio API Error: ${response.statusText} (${response.status})`);
  }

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
}
