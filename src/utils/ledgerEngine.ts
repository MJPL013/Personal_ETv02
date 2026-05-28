import type { TransactionMaster, TransactionSplit } from './transactionStore';

export interface FriendBalance {
  name: string;
  balance: number; // positive: they owe user, negative: user owes them
}

export interface FriendLedgerItem {
  splitId: string;
  masterId: string;
  date: string;
  description: string;
  category: string;
  subTag: string;
  amount: number; // amount this friend owed/repaid in this split
  mode: string;
}

/**
 * Calculates net balances for all configured friends
 */
export function getFriendBalances(
  splits: TransactionSplit[],
  masterTxns: TransactionMaster[],
  friendsList: string[]
): FriendBalance[] {
  const balances: { [name: string]: number } = {};
  
  // Initialize
  friendsList.forEach(f => {
    balances[f] = 0;
  });

  const masterMap = new Map<string, TransactionMaster>();
  masterTxns.forEach((m) => {
    masterMap.set(m.Transaction_ID, m);
  });

  splits.forEach((split) => {
    try {
      const master = masterMap.get(split.Master_TXN_ID);
      if (!master) return;

      const owedBy = JSON.parse(split.Owed_By) as { [name: string]: number };
      const payer = master.Payer || 'Self';

      if (payer === 'Self') {
        // If User paid, friends owe User what is listed in owedBy for their names
        Object.entries(owedBy).forEach(([name, share]) => {
          if (name !== 'Self' && friendsList.includes(name)) {
            balances[name] = parseFloat((balances[name] + share).toFixed(2));
          }
        });
      } else if (friendsList.includes(payer)) {
        // If a Friend paid, User owes that Friend whatever "Self" owed in this split
        const selfShare = owedBy['Self'] || 0;
        balances[payer] = parseFloat((balances[payer] - selfShare).toFixed(2));
      }
    } catch (e) {
      console.error('Failed to parse split Owed_By JSON', e);
    }
  });

  return Object.entries(balances).map(([name, balance]) => ({
    name,
    balance
  }));
}

/**
 * Gets a detailed transaction ledger for a specific friend
 */
export function getFriendTransactions(
  splits: TransactionSplit[],
  masterTxns: TransactionMaster[],
  friendName: string
): FriendLedgerItem[] {
  const ledgerItems: FriendLedgerItem[] = [];
  const masterMap = new Map<string, TransactionMaster>();
  
  masterTxns.forEach((m) => {
    masterMap.set(m.Transaction_ID, m);
  });

  splits.forEach((split) => {
    try {
      const master = masterMap.get(split.Master_TXN_ID);
      if (!master) return;

      const owedBy = JSON.parse(split.Owed_By) as { [name: string]: number };
      const payer = master.Payer || 'Self';

      if (payer === 'Self' && owedBy[friendName] !== undefined) {
        ledgerItems.push({
          splitId: split.Split_ID,
          masterId: split.Master_TXN_ID,
          date: master.Date,
          description: master.Global_Description,
          category: split.Parent_Category,
          subTag: split.Sub_Tag,
          amount: owedBy[friendName],
          mode: master.Mode
        });
      } else if (payer === friendName && owedBy['Self'] !== undefined) {
        ledgerItems.push({
          splitId: split.Split_ID,
          masterId: split.Master_TXN_ID,
          date: master.Date,
          description: master.Global_Description,
          category: split.Parent_Category,
          subTag: split.Sub_Tag,
          amount: -owedBy['Self'],
          mode: master.Mode
        });
      }
    } catch (e) {
      console.error('Failed to parse split Owed_By JSON', e);
    }
  });

  // Sort by date descending
  return ledgerItems.sort((a, b) => b.date.localeCompare(a.date));
}
