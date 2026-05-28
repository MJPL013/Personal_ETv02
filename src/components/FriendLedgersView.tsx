import React, { useState, useEffect } from 'react';
import { 
  Users, 
  ArrowUpRight, 
  ArrowDownLeft, 
  IndianRupee, 
  X, 
  Calendar, 
  CreditCard, 
  Plus,
  TrendingUp
} from 'lucide-react';
import type { TransactionMaster, TransactionSplit } from '../utils/transactionStore';
import { 
  getFriends, 
  saveFriends,
  getTransactionsMaster, 
  getTransactionSplits, 
  saveTransaction
} from '../utils/transactionStore';
import type { FriendBalance, FriendLedgerItem } from '../utils/ledgerEngine';
import { 
  getFriendBalances, 
  getFriendTransactions
} from '../utils/ledgerEngine';
import { ToastMessage } from './ToastMessage';

export const FriendLedgersView: React.FC = () => {
  // Config state
  const [transactionsMaster, setTransactionsMaster] = useState<TransactionMaster[]>([]);
  const [transactionSplits, setTransactionSplits] = useState<TransactionSplit[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const [newFriendName, setNewFriendName] = useState('');
  const [showFriendManager, setShowFriendManager] = useState(false);

  // Computed state
  const [friendBalances, setFriendBalances] = useState<FriendBalance[]>([]);
  const [totalOwedToMe, setTotalOwedToMe] = useState(0);
  const [totalOwedByMe, setTotalOwedByMe] = useState(0);

  // Modal states
  const [selectedFriendLedger, setSelectedFriendLedger] = useState<string | null>(null);
  const [ledgerItems, setLedgerItems] = useState<FriendLedgerItem[]>([]);
  
  const [selectedFriendSettle, setSelectedFriendSettle] = useState<string | null>(null);
  const [settleAmount, setSettleAmount] = useState<number>(0);
  const [settleDate, setSettleDate] = useState(new Date().toISOString().substring(0, 10));
  const [settleMode, setSettleMode] = useState('Cash');

  // Notifications
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Initial load
  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    const masters = getTransactionsMaster();
    const splits = getTransactionSplits();
    const configuredFriends = getFriends();

    setTransactionsMaster(masters);
    setTransactionSplits(splits);
    setFriends(configuredFriends);

    const computedBalances = getFriendBalances(splits, masters, configuredFriends);
    setFriendBalances(computedBalances);

    // Compute totals
    let owedToMe = 0;
    let owedByMe = 0;
    computedBalances.forEach((item) => {
      if (item.balance > 0) {
        owedToMe += item.balance;
      } else if (item.balance < 0) {
        owedByMe += Math.abs(item.balance);
      }
    });

    setTotalOwedToMe(parseFloat(owedToMe.toFixed(2)));
    setTotalOwedByMe(parseFloat(owedByMe.toFixed(2)));
  };

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFriendName.trim();
    if (!name) return;

    if (friends.some((friend) => friend.toLowerCase() === name.toLowerCase())) {
      setErrorMsg('Friend already exists.');
      return;
    }

    const updated = [...friends, name];
    setFriends(updated);
    saveFriends(updated);
    setNewFriendName('');
    setSuccessMsg(`${name} added to Friends Catalog.`);

    const computedBalances = getFriendBalances(transactionSplits, transactionsMaster, updated);
    setFriendBalances(computedBalances);
  };

  const handleDeleteFriend = (name: string) => {
    const updated = friends.filter((friend) => friend !== name);
    setFriends(updated);
    saveFriends(updated);
    setSuccessMsg(`${name} removed from Friends Catalog.`);

    const computedBalances = getFriendBalances(transactionSplits, transactionsMaster, updated);
    setFriendBalances(computedBalances);
  };

  // Open ledger modal
  const handleOpenLedger = (friendName: string) => {
    const items = getFriendTransactions(transactionSplits, transactionsMaster, friendName);
    setLedgerItems(items);
    setSelectedFriendLedger(friendName);
  };

  // Open settle modal
  const handleOpenSettle = (friendName: string, currentBalance: number) => {
    // Default settle amount to current balance (only if positive, representing they owe us)
    setSettleAmount(currentBalance > 0 ? currentBalance : Math.abs(currentBalance));
    setSettleDate(new Date().toISOString().substring(0, 10));
    setSettleMode('Cash');
    setSelectedFriendSettle(friendName);
  };

  // Handle settlement transaction submit
  const handleSettleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (!selectedFriendSettle) return;
    if (settleAmount <= 0) {
      setErrorMsg('Settlement amount must be greater than zero.');
      return;
    }

    const currentBalance = friendBalances.find(f => f.name === selectedFriendSettle)?.balance || 0;

    try {
      const isAliceRepayingUser = currentBalance >= 0; // if they owe us, they pay us
      const payer = isAliceRepayingUser ? selectedFriendSettle : 'Self';
      const paidTo = isAliceRepayingUser ? 'Self' : selectedFriendSettle;
      const description = isAliceRepayingUser 
        ? `Settlement: ${selectedFriendSettle} repaid User` 
        : `Settlement: User repaid ${selectedFriendSettle}`;

      const debit = isAliceRepayingUser ? 0 : settleAmount;
      const credit = isAliceRepayingUser ? settleAmount : 0;

      const masterRecord = {
        Date: settleDate,
        Global_Description: description,
        Payer: payer,
        Paid_To: paidTo,
        Debit: debit,
        Credit: credit,
        Total_Amount: settleAmount,
        Mode: settleMode
      };

      const splitsRecord = [
        {
          Amount: settleAmount,
          Parent_Category: 'Settlement',
          Sub_Tag: 'Repayment',
          Owed_By: JSON.stringify(
            isAliceRepayingUser 
              ? { Self: settleAmount } 
              : { [selectedFriendSettle]: settleAmount }
          )
        }
      ];

      saveTransaction(masterRecord, splitsRecord);

      setSuccessMsg(`Successfully logged settlement of ₹${settleAmount.toFixed(2)} with ${selectedFriendSettle}!`);
      setSelectedFriendSettle(null);
      refreshData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to record settlement.');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* View Title */}
      <div>
        <h3 className="font-headline font-bold text-3xl text-slate-50">Friend Ledgers</h3>
        <p className="text-slate-400 text-sm mt-1">
          Track outstanding debts, inspect audit logs, and record repayments with peers.
        </p>
      </div>

      {successMsg && <ToastMessage type="success" message={successMsg} onClose={() => setSuccessMsg('')} />}
      {errorMsg && <ToastMessage type="error" message={errorMsg} onClose={() => setErrorMsg('')} />}

      {/* SECTION 1: Net Balance overview cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Owed to Me */}
        <div className="glass-card rounded-2xl p-6 border border-white/5 flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl"></div>
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <ArrowUpRight className="h-4 w-4 text-emerald-400" />
              Owed to You
            </span>
            <div className="text-3xl font-bold font-headline text-emerald-400">₹{totalOwedToMe.toFixed(2)}</div>
          </div>
          <div className="p-3 bg-emerald-950/40 border border-emerald-900/30 rounded-xl text-emerald-400">
            <IndianRupee className="h-6 w-6" />
          </div>
        </div>

        {/* Card 2: Owed by Me */}
        <div className="glass-card rounded-2xl p-6 border border-white/5 flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-2xl"></div>
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <ArrowDownLeft className="h-4 w-4 text-red-400" />
              You Owe Friends
            </span>
            <div className="text-3xl font-bold font-headline text-red-400">₹{totalOwedByMe.toFixed(2)}</div>
          </div>
          <div className="p-3 bg-red-950/40 border border-red-900/30 rounded-xl text-red-400">
            <IndianRupee className="h-6 w-6" />
          </div>
        </div>

        {/* Card 3: Net Outstanding */}
        <div className="glass-card rounded-2xl p-6 border border-white/5 flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full blur-2xl"></div>
          {(() => {
            const net = totalOwedToMe - totalOwedByMe;
            return (
              <>
                <div className="space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    Net Balance
                  </span>
                  <div className={`text-3xl font-bold font-headline ${net >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {net >= 0 ? '+' : '-'}₹{Math.abs(net).toFixed(2)}
                  </div>
                </div>
                <div className="p-3 bg-slate-800 border border-white/5 rounded-xl text-slate-300">
                  <Users className="h-6 w-6" />
                </div>
              </>
            );
          })()}
        </div>
      </section>

      {/* SECTION 2: Friend ledger grid */}
      <section className="space-y-6">
        <div className="flex flex-col min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between gap-3">
          <h4 className="font-headline font-semibold text-lg text-slate-50 flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Peers Directory
          </h4>
          <button
            type="button"
            onClick={() => setShowFriendManager((value) => !value)}
            className="w-full min-[420px]:w-auto px-4 py-2.5 rounded-xl bg-primary/10 border border-primary/20 hover:bg-primary/20 text-primary text-xs font-bold transition-colors flex items-center justify-center gap-2"
          >
            <Users className="h-4 w-4" />
            {showFriendManager ? 'Hide Friends' : 'View / Add Friends'}
          </button>
        </div>

        {showFriendManager && (
          <div className="glass-card rounded-2xl p-5 md:p-6 border border-white/5 space-y-6 overflow-hidden">
            <div className="flex flex-col min-[420px]:flex-row min-[420px]:justify-between min-[420px]:items-center gap-4">
              <div className="flex items-center gap-2 min-w-0">
                <Users className="h-5 w-5 text-primary" />
                <h5 className="font-headline font-semibold text-slate-100">Friends Catalog</h5>
              </div>

              <form onSubmit={handleAddFriend} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 w-full min-[420px]:w-auto">
                <input
                  type="text"
                  value={newFriendName}
                  onChange={(e) => setNewFriendName(e.target.value)}
                  placeholder="Name..."
                  className="min-w-0 px-3 py-2 text-xs rounded-lg glass-input text-slate-50 focus:outline-none w-full min-[420px]:w-36"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 gap-3 max-h-56 overflow-y-auto pr-1">
              {friends.length === 0 ? (
                <div className="col-span-full py-4 text-center text-slate-500 text-xs italic">
                  No friends configured.
                </div>
              ) : (
                friends.map((friend) => (
                  <div
                    key={friend}
                    className="min-w-0 bg-white/5 rounded-xl p-2.5 border border-white/5 hover:border-white/10 transition-all flex items-center justify-between gap-2 group"
                  >
                    <span className="min-w-0 truncate text-xs font-medium text-slate-200">{friend}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteFriend(friend)}
                      className="text-slate-500 hover:text-red-400 shrink-0"
                      title="Remove Friend"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {friendBalances.length === 0 ? (
            <div className="col-span-full py-8 text-center text-slate-500 text-sm italic glass-card rounded-2xl border border-white/5">
              No friends set up yet. Use "View / Add Friends" above to add friends to your directory.
            </div>
          ) : (
            friendBalances.map((item) => (
              <div 
                key={item.name} 
                className="glass-card rounded-2xl p-6 border border-white/5 hover:border-white/10 transition-all duration-300 flex flex-col justify-between space-y-6"
              >
                {/* Profile Header */}
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-primary to-primary-light flex items-center justify-center text-white font-bold text-lg shadow-sm">
                    {item.name.substring(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <h5 className="font-headline font-bold text-lg text-slate-50">{item.name}</h5>
                    <div className="text-xs text-slate-400">
                      {item.balance > 0 && (
                        <span className="text-emerald-400 font-semibold">Owes you ₹{item.balance.toFixed(2)}</span>
                      )}
                      {item.balance < 0 && (
                        <span className="text-red-400 font-semibold">You owe them ₹{Math.abs(item.balance).toFixed(2)}</span>
                      )}
                      {item.balance === 0 && (
                        <span className="text-slate-500 italic">Settled</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Action footer */}
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 pt-4 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => handleOpenLedger(item.name)}
                    className="min-w-0 px-3 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-slate-200 text-xs font-semibold transition-colors"
                  >
                    View Ledger
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSettle(item.name, item.balance)}
                    className="min-w-0 px-3 py-2 rounded-xl bg-primary/10 border border-primary/20 hover:bg-primary/20 text-primary text-xs font-semibold transition-colors"
                  >
                    Settle Balance
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* SECTION 3: Detailed Ledger Audit Modal */}
      {selectedFriendLedger && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl glass-panel rounded-2xl p-6 md:p-8 space-y-6 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-white/5 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/25 text-primary-light flex items-center justify-center font-bold">
                  {selectedFriendLedger.substring(0, 1).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-headline font-bold text-xl text-slate-50">{selectedFriendLedger}'s Ledger</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Audit log of all shared line items</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFriendLedger(null)}
                className="p-1 rounded-lg hover:bg-white/5 text-slate-400 hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Audit log Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-slate-500 uppercase tracking-wider font-semibold">
                    <th className="py-3 px-2">Date</th>
                    <th className="py-3 px-2">Description</th>
                    <th className="py-3 px-2">Category</th>
                    <th className="py-3 px-2 text-right">Their Share</th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerItems.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500 italic">
                        No transactions recorded with this friend.
                      </td>
                    </tr>
                  ) : (
                    ledgerItems.map((item) => (
                      <tr key={item.splitId} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-2 text-slate-400 font-mono">{item.date}</td>
                        <td className="py-3.5 px-2 font-medium text-slate-200">
                          {item.description}
                          <div className="text-[10px] text-slate-500 mt-0.5">Paid via {item.mode}</div>
                        </td>
                        <td className="py-3.5 px-2">
                          <span className="px-2 py-0.5 rounded bg-white/5 text-slate-300 text-[10px]">
                            {item.category} • {item.subTag}
                          </span>
                        </td>
                        <td className={`py-3.5 px-2 text-right font-bold font-mono ${item.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {item.amount >= 0 ? '+' : '-'}₹{Math.abs(item.amount).toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-white/5 pt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedFriendLedger(null)}
                className="px-5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold transition-colors"
              >
                Close Ledger
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: Settle Balance Dialog Modal */}
      {selectedFriendSettle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/80 backdrop-blur-sm animate-fade-in">
          <form 
            onSubmit={handleSettleSubmit} 
            className="w-full max-w-md glass-panel rounded-2xl p-5 md:p-8 space-y-6 overflow-hidden"
          >
            <div className="flex justify-between items-center border-b border-white/5 pb-4">
              <div>
                <h4 className="font-headline font-bold text-xl text-slate-50">Record Settlement</h4>
                <p className="text-xs text-slate-400 mt-0.5">Record a repayment with {selectedFriendSettle}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFriendSettle(null)}
                className="p-1 rounded-lg hover:bg-white/5 text-slate-400 hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Settle fields */}
            <div className="space-y-4">
              {/* Repayment Amount */}
              <div className="space-y-1">
                <label className="text-xs font-semibold tracking-wide text-slate-400">Settlement Amount (₹)</label>
                <div className="relative">
                  <IndianRupee className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="number"
                    step="0.01"
                    required
                    min="0.01"
                    value={settleAmount || ''}
                    onChange={(e) => setSettleAmount(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-4">
                {/* Date */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold tracking-wide text-slate-400">Settlement Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="date"
                      required
                      value={settleDate}
                      onChange={(e) => setSettleDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl text-xs glass-input text-slate-50 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Mode */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold tracking-wide text-slate-400">Repayment Mode</label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <select
                      value={settleMode}
                      onChange={(e) => setSettleMode(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl text-xs glass-input text-slate-50 focus:outline-none appearance-none"
                    >
                      <option value="Cash" className="bg-obsidian-900 text-slate-50">Cash</option>
                      <option value="UPI" className="bg-obsidian-900 text-slate-50">UPI</option>
                      <option value="Bank Transfer" className="bg-obsidian-900 text-slate-50">Bank Transfer</option>
                      <option value="Other" className="bg-obsidian-900 text-slate-50">Other</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-white/5 pt-4 grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedFriendSettle(null)}
                className="w-full px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-full px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-md glow-primary"
              >
                Record Settlement
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
