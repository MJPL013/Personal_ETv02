import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Calendar, 
  IndianRupee, 
  CreditCard, 
  Plus, 
  Trash2, 
  Users, 
  Percent, 
  Hash, 
  X,
  ShoppingBag,
  TrendingUp
} from 'lucide-react';
import type { Category } from '../utils/configStore';
import { getCategories } from '../utils/configStore';
import { getFriends, saveFriends, saveTransaction, getVendors, deleteTransaction, getTransactionsMaster, getTransactionSplits } from '../utils/transactionStore';
import { ToastMessage } from './ToastMessage';

const PAYMENT_MODES = ['Credit Card', 'UPI', 'Cash', 'Bank Transfer', 'Other'];

interface SplitAllocation {
  [personName: string]: number; // amount owed by this person
}

interface LineItemInput {
  id: string;
  amount: number;
  parentCategory: string;
  subTag: string;
  splitMode: 'equally' | 'exact' | 'percentage';
  participants: string[]; // List of names (including 'Self')
  customAllocations: { [personName: string]: number }; // percentage or exact amount input strings
  owedBy: SplitAllocation;
}

interface LogExpenseViewProps {
  editingTxnId: string | null;
  setEditingTxnId: (id: string | null) => void;
}

export const LogExpenseView: React.FC<LogExpenseViewProps> = ({ editingTxnId, setEditingTxnId }) => {
  // Global configured states
  const [categories, setCategories] = useState<Category[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const [vendors, setVendors] = useState<string[]>([]);

  // Redesign fields
  const [txnType, setTxnType] = useState<'Expense' | 'Income' | 'Repayment'>('Expense');
  const [payer, setPayer] = useState('Self');
  const [paidTo, setPaidTo] = useState('');
  const [repaymentFriend, setRepaymentFriend] = useState('');
  const [useAdvancedSplits, setUseAdvancedSplits] = useState(false);

  // Receipt meta states
  const [date, setDate] = useState(new Date().toISOString().substring(0, 10));
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [globalDescription, setGlobalDescription] = useState('');

  // Line items state
  const [lineItems, setLineItems] = useState<LineItemInput[]>(() => {
    const cats = getCategories();
    const defaultParent = cats[0]?.parent || '';
    const defaultSub = cats[0]?.subTags[0] || '';
    const itemId = Math.random().toString(36).substring(2, 9);
    return [
      {
        id: itemId,
        amount: 0,
        parentCategory: defaultParent,
        subTag: defaultSub,
        splitMode: 'equally',
        participants: ['Self'],
        customAllocations: { Self: 0 },
        owedBy: { Self: 0 }
      }
    ];
  });
  const [activeSplitModalItem, setActiveSplitModalItem] = useState<string | null>(null);
  const [newModalFriendName, setNewModalFriendName] = useState('');

  // Status flags
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showVendorSuggestions, setShowVendorSuggestions] = useState(false);

  // Load configuration and editing transaction details if editingTxnId is set
  useEffect(() => {
    setCategories(getCategories());
    const fr = getFriends();
    setFriends(fr);
    if (fr.length > 0) {
      setRepaymentFriend(fr[0]);
    }
    setVendors(getVendors());

    if (editingTxnId) {
      const masters = getTransactionsMaster();
      const matchMaster = masters.find(m => m.Transaction_ID === editingTxnId);
      if (matchMaster) {
        let detectedType: 'Expense' | 'Income' | 'Repayment' = 'Expense';
        const splits = getTransactionSplits();
        const matchSplits = splits.filter(s => s.Master_TXN_ID === editingTxnId);
        
        if (matchSplits.length > 0) {
          const firstCat = matchSplits[0].Parent_Category;
          if (firstCat === 'Settlement') {
            detectedType = 'Repayment';
          } else if (firstCat === 'Income') {
            detectedType = 'Income';
          }
        }
        
        setTxnType(detectedType);
        setDate(matchMaster.Date);
        setTotalAmount(matchMaster.Total_Amount);
        setPaymentMode(matchMaster.Mode);
        setGlobalDescription(matchMaster.Global_Description);
        
        if (detectedType === 'Repayment') {
          setPayer(matchMaster.Payer);
          if (matchMaster.Payer === 'Self') {
            setRepaymentFriend(matchMaster.Paid_To);
          } else {
            setRepaymentFriend(matchMaster.Payer);
          }
        } else if (detectedType === 'Income') {
          setPayer(matchMaster.Payer);
          setPaidTo(matchMaster.Paid_To);
        } else {
          setPayer(matchMaster.Payer);
          setPaidTo(matchMaster.Paid_To);
          
          if (matchSplits.length > 0) {
            const mappedLineItems: LineItemInput[] = matchSplits.map(s => {
              let parsedOwedBy = {};
              try {
                parsedOwedBy = JSON.parse(s.Owed_By);
              } catch (e) {}
              
              let splitMode: 'equally' | 'exact' | 'percentage' = 'equally';
              const keys = Object.keys(parsedOwedBy);
              const values = Object.values(parsedOwedBy) as number[];
              if (keys.length > 1) {
                const firstVal = values[0];
                const allEqual = values.every(v => v === firstVal);
                if (!allEqual) {
                  splitMode = 'exact';
                }
              }
              
              return {
                id: s.Split_ID || Math.random().toString(36).substring(2, 9),
                amount: s.Amount,
                parentCategory: s.Parent_Category,
                subTag: s.Sub_Tag,
                splitMode: splitMode,
                participants: keys.length > 0 ? keys : ['Self'],
                customAllocations: parsedOwedBy,
                owedBy: parsedOwedBy
              };
            });
            setLineItems(mappedLineItems);
            setUseAdvancedSplits(mappedLineItems.length > 1);
          }
        }
      }
    }
  }, [editingTxnId]);

  const handleCancelEdit = () => {
    setEditingTxnId(null);
    setTotalAmount(0);
    setGlobalDescription('');
    setPaidTo('');
    setTxnType('Expense');
    setPayer('Self');
    setUseAdvancedSplits(false);
    
    const cats = getCategories();
    const defaultParent = cats[0]?.parent || '';
    const defaultSub = cats[0]?.subTags[0] || '';
    setLineItems([
      {
        id: Math.random().toString(36).substring(2, 9),
        amount: 0,
        parentCategory: defaultParent,
        subTag: defaultSub,
        splitMode: 'equally',
        participants: ['Self'],
        customAllocations: { Self: 0 },
        owedBy: { Self: 0 }
      }
    ]);
  };

  // Recalculate Owed_By splits whenever line items amount, split mode, or participants change
  const computeSplits = (
    amount: number,
    mode: 'equally' | 'exact' | 'percentage',
    participants: string[],
    customAllocations: { [name: string]: number }
  ): SplitAllocation => {
    const allocations: SplitAllocation = {};
    if (participants.length === 0 || amount <= 0) return allocations;

    if (mode === 'equally') {
      const perPerson = parseFloat((amount / participants.length).toFixed(2));
      let sum = 0;
      participants.forEach((p, idx) => {
        if (idx === participants.length - 1) {
          // Adjust last person to absorb any floating point rounding remainder
          allocations[p] = parseFloat((amount - sum).toFixed(2));
        } else {
          allocations[p] = perPerson;
          sum += perPerson;
        }
      });
    } else if (mode === 'exact') {
      participants.forEach((p) => {
        allocations[p] = customAllocations[p] || 0;
      });
    } else if (mode === 'percentage') {
      let sum = 0;
      participants.forEach((p, idx) => {
        const pct = customAllocations[p] || 0;
        const itemShare = parseFloat(((amount * pct) / 100).toFixed(2));
        
        if (idx === participants.length - 1) {
          allocations[p] = parseFloat((amount - sum).toFixed(2));
        } else {
          allocations[p] = itemShare;
          sum += itemShare;
        }
      });
    }

    return allocations;
  };

  const handleModalAddFriend = (itemId: string) => {
    const name = newModalFriendName.trim();
    if (!name) return;

    const item = lineItems.find(i => i.id === itemId);
    if (!item) return;

    if (friends.some(f => f.toLowerCase() === name.toLowerCase())) {
      const existingName = friends.find(f => f.toLowerCase() === name.toLowerCase()) || name;
      if (!item.participants.includes(existingName)) {
        const updated = [...item.participants, existingName];
        const custom = { ...item.customAllocations, [existingName]: 0 };
        handleUpdateLineItem(itemId, {
          participants: updated,
          customAllocations: custom
        });
      }
      setNewModalFriendName('');
      return;
    }

    const updatedFriends = [...friends, name];
    setFriends(updatedFriends);
    saveFriends(updatedFriends);

    const updatedParticipants = [...item.participants, name];
    const custom = { ...item.customAllocations, [name]: 0 };
    handleUpdateLineItem(itemId, {
      participants: updatedParticipants,
      customAllocations: custom
    });
    setNewModalFriendName('');
  };

  const handleAddLineItem = () => {
    const defaultParent = categories[0]?.parent || '';
    const defaultSub = categories[0]?.subTags[0] || '';
    const itemId = Math.random().toString(36).substring(2, 9);
    
    setLineItems((prev) => [
      ...prev,
      {
        id: itemId,
        amount: 0,
        parentCategory: defaultParent,
        subTag: defaultSub,
        splitMode: 'equally',
        participants: ['Self'],
        customAllocations: { Self: 0 },
        owedBy: { Self: 0 }
      }
    ]);
  };

  const handleRemoveLineItem = (id: string) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateLineItem = (id: string, updates: Partial<LineItemInput>) => {
    setLineItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        
        const merged = { ...item, ...updates };

        // If amount, splitMode, participants, or customAllocations changed, recompute owedBy
        const amount = merged.amount;
        const mode = merged.splitMode;
        const participants = merged.participants;
        const custom = merged.customAllocations;

        merged.owedBy = computeSplits(amount, mode, participants, custom);

        return merged;
      })
    );
  };

  const collapseToBasicSplit = () => {
    const firstItem = lineItems[0];
    const defaultParent = firstItem?.parentCategory || categories[0]?.parent || '';
    const defaultSub = firstItem?.subTag || categories.find(c => c.parent === defaultParent)?.subTags[0] || '';

    setLineItems([
      {
        id: firstItem?.id || Math.random().toString(36).substring(2, 9),
        amount: totalAmount,
        parentCategory: defaultParent,
        subTag: defaultSub,
        splitMode: 'equally',
        participants: ['Self'],
        customAllocations: { Self: 0 },
        owedBy: { Self: totalAmount }
      }
    ]);
  };

  const handleToggleAdvancedSplits = () => {
    setUseAdvancedSplits((current) => {
      const next = !current;
      if (!next) {
        collapseToBasicSplit();
      }
      return next;
    });
  };

  // Sum of all line item amounts
  const allocatedTotal = lineItems.reduce((acc, item) => acc + item.amount, 0);
  const remainingAmount = parseFloat((totalAmount - allocatedTotal).toFixed(2));
  const filteredVendorSuggestions = vendors
    .filter((vendor) => vendor.toLowerCase().includes(paidTo.toLowerCase()))
    .slice(0, 6);
  const isSubmitDisabled = totalAmount <= 0 || (txnType === 'Expense' && remainingAmount !== 0);
  const submitLabel = editingTxnId
    ? 'Update Transaction'
    : txnType === 'Income'
      ? 'Save Income'
      : txnType === 'Repayment'
        ? 'Save Repayment'
        : 'Save Transaction';
  const primaryLineItem = lineItems[0];
  const selectedPrimaryParent = categories.find(c => c.parent === primaryLineItem?.parentCategory);
  const primarySubTags = selectedPrimaryParent?.subTags || [];

  // Handle transaction submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (totalAmount <= 0) {
      setErrorMessage('Total amount must be greater than zero.');
      return;
    }

    if (txnType === 'Expense') {
      if (remainingAmount !== 0) {
        setErrorMessage(`All receipt funds must be allocated. Remaining balance: ₹${remainingAmount}`);
        return;
      }

      if (!paidTo.trim()) {
        setErrorMessage('Please specify whom you paid (Paid To / Store).');
        return;
      }

      if (!globalDescription.trim()) {
        setErrorMessage('Please provide a general description.');
        return;
      }

      // Validate splits allocations sum per line item
      for (let i = 0; i < lineItems.length; i++) {
        const item = lineItems[i];
        if (item.amount <= 0) {
          setErrorMessage(`Line item ${i + 1} amount must be greater than zero.`);
          return;
        }
        
        const participantsSum = Object.values(item.owedBy).reduce((a, b) => a + b, 0);
        if (parseFloat(participantsSum.toFixed(2)) !== item.amount) {
          setErrorMessage(
            `Line item ${i + 1} splits sum (₹${participantsSum.toFixed(2)}) must equal line item amount (₹${item.amount.toFixed(2)}).`
          );
          return;
        }

        if (item.splitMode === 'percentage') {
          const pctSum = item.participants.reduce((sum, p) => sum + (item.customAllocations[p] || 0), 0);
          if (pctSum !== 100) {
            setErrorMessage(`Line item ${i + 1} percentage splits must sum to exactly 100%. Currently: ${pctSum}%`);
            return;
          }
        }
      }
    } else if (txnType === 'Repayment') {
      if (!repaymentFriend.trim()) {
        setErrorMessage('Please specify the friend name involved in this repayment.');
        return;
      }
    } else if (txnType === 'Income') {
      if (!globalDescription.trim()) {
        setErrorMessage('Please describe the source of this income (e.g. Salary, Gift).');
        return;
      }
    }

    try {
      let finalPayer = payer;
      let finalPaidTo = paidTo.trim();
      let finalDescription = globalDescription.trim();
      let splitsRecords: any[] = [];
      let debit = 0;
      let credit = 0;

      if (txnType === 'Expense') {
        debit = payer === 'Self' ? totalAmount : 0;
        credit = 0;
        splitsRecords = lineItems.map((item) => ({
          Amount: item.amount,
          Parent_Category: item.parentCategory,
          Sub_Tag: item.subTag,
          Owed_By: JSON.stringify(item.owedBy)
        }));
      } else if (txnType === 'Repayment') {
        const trimmedFriend = repaymentFriend.trim();
        finalPayer = payer === 'Self' ? 'Self' : trimmedFriend;
        finalPaidTo = payer === 'Self' ? trimmedFriend : 'Self';
        finalDescription = payer === 'Self' 
          ? `Settlement: User repaid ${trimmedFriend}` 
          : `Settlement: ${trimmedFriend} repaid User`;
        
        debit = payer === 'Self' ? totalAmount : 0;
        credit = payer === 'Self' ? 0 : totalAmount;
        
        splitsRecords = [{
          Amount: totalAmount,
          Parent_Category: 'Settlement',
          Sub_Tag: 'Repayment',
          Owed_By: JSON.stringify(payer === 'Self' ? { [trimmedFriend]: totalAmount } : { Self: totalAmount })
        }];

        // Auto-save friend to local list if it's new
        if (!friends.some(f => f.toLowerCase() === trimmedFriend.toLowerCase())) {
          const updatedFriends = [...friends, trimmedFriend];
          setFriends(updatedFriends);
          saveFriends(updatedFriends);
        }
      } else if (txnType === 'Income') {
        finalPaidTo = 'Self';
        debit = 0;
        credit = totalAmount;
        splitsRecords = [{
          Amount: totalAmount,
          Parent_Category: 'Income',
          Sub_Tag: 'Deposit',
          Owed_By: JSON.stringify({ Self: totalAmount })
        }];
      }

      // Map to database schema
      const masterRecord = {
        Date: date,
        Global_Description: finalDescription,
        Payer: finalPayer,
        Paid_To: finalPaidTo,
        Debit: debit,
        Credit: credit,
        Total_Amount: totalAmount,
        Mode: paymentMode
      };

      if (editingTxnId) {
        // Delete old record from LocalStorage & Google Sheets first, then save with original ID
        deleteTransaction(editingTxnId);
        saveTransaction(masterRecord, splitsRecords, editingTxnId);
        setSuccessMessage('Transaction updated successfully!');
        setEditingTxnId(null);
      } else {
        saveTransaction(masterRecord, splitsRecords);
        setSuccessMessage('Transaction logged successfully into LocalStorage Database!');
      }
      
      // Reset forms
      setTotalAmount(0);
      setGlobalDescription('');
      setPaidTo('');
      setLineItems([
        {
          id: Math.random().toString(36).substring(2, 9),
          amount: 0,
          parentCategory: categories[0]?.parent || '',
          subTag: categories[0]?.subTags[0] || '',
          splitMode: 'equally',
          participants: ['Self'],
          customAllocations: { Self: 0 },
          owedBy: { Self: 0 }
        }
      ]);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save transaction.');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* View Title */}
      <div>
        <h3 className="font-headline font-bold text-3xl text-slate-50">
          {editingTxnId 
            ? 'Edit Transaction' 
            : txnType === 'Expense' 
              ? 'Log New Expense' 
              : txnType === 'Income' 
                ? 'Receive Income' 
                : 'Record Repayment'}
        </h3>
        <p className="text-slate-400 text-sm mt-1">
          {editingTxnId
            ? `Modify the details of this logged transaction (${editingTxnId}).`
            : txnType === 'Expense' 
              ? 'Record a transaction, divide it into line items, and allocate splits between your peers.' 
              : txnType === 'Income' 
                ? 'Log salary, gifts, or other credit inflows directly into your cash book.' 
                : 'Record a debt repayment or transfer with a friend to clear outstanding balances.'}
        </p>
      </div>

      {successMessage && <ToastMessage type="success" message={successMessage} onClose={() => setSuccessMessage('')} />}
      {errorMessage && <ToastMessage type="error" message={errorMessage} onClose={() => setErrorMessage('')} />}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* SECTION 1: Master Receipt metadata */}
        <section className="glass-card rounded-2xl p-5 md:p-8 border border-white/5 space-y-6 overflow-hidden">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <h4 className="font-headline font-semibold text-lg text-slate-50 flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Receipt Details
            </h4>

            {/* Transaction Type Selector */}
            <div className="grid grid-cols-3 rounded-xl bg-slate-900 border border-white/5 p-1 select-none text-[11px] font-bold w-full md:w-auto md:min-w-80">
              {(['Expense', 'Income', 'Repayment'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setTxnType(type);
                    setErrorMessage('');
                    setSuccessMessage('');
                    setUseAdvancedSplits(false);
                    collapseToBasicSplit();
                    if (type === 'Expense') {
                      setPayer('Self');
                      setPaidTo('');
                    } else if (type === 'Income') {
                      setPayer('External');
                      setPaidTo('Self');
                    } else if (type === 'Repayment') {
                      setPayer('Self');
                      setPaidTo('');
                      if (friends.length > 0) setRepaymentFriend(friends[0]);
                    }
                  }}
                  title={type}
                  aria-label={type}
                  className={`min-w-0 px-2.5 py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                    txnType === type
                      ? 'bg-primary/20 text-primary-light font-extrabold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {type === 'Expense' && <ShoppingBag className="h-3.5 w-3.5" />}
                  {type === 'Income' && <TrendingUp className="h-3.5 w-3.5" />}
                  {type === 'Repayment' && <Users className="h-3.5 w-3.5" />}
                  {txnType === type && <span className="hidden min-[360px]:inline">{type}</span>}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Conditional fields based on txnType */}
            {txnType === 'Expense' && (
              <>
                {/* Paid By */}
                <div className="space-y-1 relative">
                  <label className="text-xs font-semibold tracking-wide text-slate-400">Paid By</label>
                  <select
                    value={payer}
                    onChange={(e) => setPayer(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none appearance-none"
                  >
                    <option value="Self" className="bg-obsidian-900 text-slate-50">Self (User)</option>
                    {friends.map(f => (
                      <option key={f} value={f} className="bg-obsidian-900 text-slate-50">{f}</option>
                    ))}
                  </select>
                </div>

                {/* Paid To / Store */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold tracking-wide text-slate-400">Paid To / Store</label>
                  <input
                    type="text"
                    required
                    value={paidTo}
                    onChange={(e) => {
                      setPaidTo(e.target.value);
                      setShowVendorSuggestions(true);
                    }}
                    onFocus={() => setShowVendorSuggestions(true)}
                    onBlur={() => window.setTimeout(() => setShowVendorSuggestions(false), 120)}
                    placeholder="e.g. Costco, Swiggy..."
                    list="vendor-suggestions"
                    className="w-full px-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none"
                  />
                  <datalist id="vendor-suggestions">
                    {vendors.map(v => (
                      <option key={v} value={v} />
                    ))}
                  </datalist>
                  {showVendorSuggestions && filteredVendorSuggestions.length > 0 && (
                    <div className="absolute z-30 mt-2 w-full rounded-xl border border-white/10 bg-obsidian-900 shadow-2xl overflow-hidden">
                      {filteredVendorSuggestions.map((vendor) => (
                        <button
                          key={vendor}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setPaidTo(vendor);
                            setShowVendorSuggestions(false);
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-primary/15 transition-colors"
                        >
                          {vendor}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-1 md:col-span-2 lg:col-span-2">
                  <label className="text-xs font-semibold tracking-wide text-slate-400">Description</label>
                  <input
                    type="text"
                    required
                    value={globalDescription}
                    onChange={(e) => setGlobalDescription(e.target.value)}
                    placeholder="e.g. Weekly Groceries, dinner out..."
                    className="w-full px-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none"
                  />
                </div>

                {!useAdvancedSplits && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold tracking-wide text-slate-400">Main Category</label>
                      <select
                        value={primaryLineItem?.parentCategory || ''}
                        onChange={(e) => {
                          const parent = e.target.value;
                          const subList = categories.find(c => c.parent === parent)?.subTags || [];
                          if (primaryLineItem) {
                            handleUpdateLineItem(primaryLineItem.id, {
                              parentCategory: parent,
                              subTag: subList[0] || ''
                            });
                          }
                        }}
                        className="w-full px-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none appearance-none"
                      >
                        {categories.map((category) => (
                          <option key={category.parent} value={category.parent} className="bg-obsidian-900 text-slate-50">
                            {category.parent}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold tracking-wide text-slate-400">Sub Tag / Item</label>
                      <select
                        value={primaryLineItem?.subTag || ''}
                        onChange={(e) => {
                          if (primaryLineItem) {
                            handleUpdateLineItem(primaryLineItem.id, { subTag: e.target.value });
                          }
                        }}
                        className="w-full px-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none appearance-none"
                      >
                        {primarySubTags.map((tag) => (
                          <option key={tag} value={tag} className="bg-obsidian-900 text-slate-50">{tag}</option>
                        ))}
                        {primarySubTags.length === 0 && (
                          <option value="" className="bg-obsidian-900 text-slate-50">None</option>
                        )}
                      </select>
                    </div>
                  </>
                )}
              </>
            )}

            {txnType === 'Repayment' && (
              <>
                {/* Who paid/transferred */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold tracking-wide text-slate-400">Who Paid?</label>
                  <select
                    value={payer === 'Self' ? 'Self' : 'Other'}
                    onChange={(e) => setPayer(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none appearance-none"
                  >
                    <option value="Self" className="bg-obsidian-900 text-slate-50">Me (I repaid friend)</option>
                    <option value="Other" className="bg-obsidian-900 text-slate-50">Other (Friend repaid me)</option>
                  </select>
                </div>

                {/* Friend Name */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold tracking-wide text-slate-400">Friend Name</label>
                  <input
                    type="text"
                    required
                    value={repaymentFriend}
                    onChange={(e) => setRepaymentFriend(e.target.value)}
                    placeholder="Enter or select a friend..."
                    list="repayment-friend-suggestions"
                    className="w-full px-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none"
                  />
                  <datalist id="repayment-friend-suggestions">
                    {friends.map(f => (
                      <option key={f} value={f} />
                    ))}
                  </datalist>
                </div>

                {/* Repayment description (optional) */}
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-semibold tracking-wide text-slate-400">Description (Optional)</label>
                  <input
                    type="text"
                    value={globalDescription}
                    onChange={(e) => setGlobalDescription(e.target.value)}
                    placeholder="e.g. UPI Repayment, trip settlement..."
                    className="w-full px-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none"
                  />
                </div>
              </>
            )}

            {txnType === 'Income' && (
              <>
                {/* Income Source */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold tracking-wide text-slate-400">Payer / Source</label>
                  <input
                    type="text"
                    required
                    value={payer}
                    onChange={(e) => setPayer(e.target.value)}
                    placeholder="e.g. Salary, Company, Parent..."
                    className="w-full px-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1 md:col-span-3">
                  <label className="text-xs font-semibold tracking-wide text-slate-400">Description / Memo</label>
                  <input
                    type="text"
                    required
                    value={globalDescription}
                    onChange={(e) => setGlobalDescription(e.target.value)}
                    placeholder="e.g. Monthly Payroll Deposit..."
                    className="w-full px-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none"
                  />
                </div>
              </>
            )}

            {/* Total Amount */}
            <div className="space-y-1">
              <label className="text-xs font-semibold tracking-wide text-slate-400">
                {txnType === 'Expense' ? 'Total Receipt Amount (₹)' : txnType === 'Income' ? 'Amount Received (₹)' : 'Repayment Amount (₹)'}
              </label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="number"
                  step="0.01"
                  required
                  min="0.01"
                  value={totalAmount || ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setTotalAmount(val);
                    if (lineItems.length <= 1) {
                      setLineItems(prev => prev.map((item, idx) => {
                        if (idx === 0) {
                          const updatedAmount = val;
                          const updatedOwedBy = computeSplits(updatedAmount, item.splitMode, item.participants, item.customAllocations);
                          return { ...item, amount: updatedAmount, owedBy: updatedOwedBy };
                        }
                        return item;
                      }));
                    }
                  }}
                  placeholder="0.00"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none"
                />
              </div>
            </div>

            {/* Date */}
            <div className="space-y-1">
              <label className="text-xs font-semibold tracking-wide text-slate-400">Transaction Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none"
                />
              </div>
            </div>
            
            {/* Payment Mode */}
            <div className="space-y-1">
              <label className="text-xs font-semibold tracking-wide text-slate-400">Payment Mode</label>
              <div className="relative">
                <CreditCard className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm glass-input text-slate-50 focus:outline-none appearance-none"
                >
                  {PAYMENT_MODES.map(mode => (
                    <option key={mode} value={mode} className="bg-obsidian-900 text-slate-50">{mode}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {txnType === 'Expense' && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-white/5 bg-white/5 p-4">
              <div>
                <h5 className="font-headline font-semibold text-slate-100">Advanced split categorization</h5>
                <p className="text-xs text-slate-400 mt-0.5">
                  Use this when one receipt needs multiple line items, categories, or split rules.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleAdvancedSplits}
                className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  useAdvancedSplits
                    ? 'bg-primary/20 border border-primary/30 text-primary-light'
                    : 'bg-obsidian-800 border border-white/5 text-slate-200 hover:bg-obsidian-800/80'
                }`}
              >
                {useAdvancedSplits ? 'Hide Advanced Split' : 'Open Advanced Split'}
              </button>
            </div>
          )}

          {/* Save Button for Repayment/Income and basic Expense */}
          {(txnType !== 'Expense' || !useAdvancedSplits) && (
            <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
              {editingTxnId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-obsidian-800 border border-white/5 hover:bg-obsidian-800/80 text-slate-50 text-xs font-bold transition-all duration-300"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitDisabled}
                className="w-full sm:w-auto sm:min-w-64 px-8 py-3.5 rounded-xl bg-primary hover:bg-primary-hover disabled:bg-slate-800 disabled:opacity-40 text-white font-bold transition-all duration-300 shadow-md glow-primary disabled:glow-none"
              >
                {submitLabel}
              </button>
            </div>
          )}
        </section>

        {/* SECTION 2: Nested Line Item Splits Builder (Only for Expense) */}
        {txnType === 'Expense' && useAdvancedSplits && (
          <section className="glass-card rounded-2xl p-6 md:p-8 border border-white/5 space-y-6">
            <div className="flex justify-between items-center">
              <h4 className="font-headline font-semibold text-lg text-slate-50 flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                Line Item Splits Breakdown
              </h4>

              <button
                type="button"
                onClick={handleAddLineItem}
                className="px-4 py-2 rounded-xl bg-obsidian-800 border border-white/5 hover:bg-obsidian-800/80 text-slate-50 text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Line Item
              </button>
            </div>

            {/* Allocation Progress Bar */}
            <div className="p-4 rounded-xl border border-white/5 bg-white/5 space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-400">Allocation Progress</span>
                <span className={remainingAmount === 0 ? 'text-emerald-400' : 'text-slate-300'}>
                  Allocated: ₹{allocatedTotal.toFixed(2)} / ₹{totalAmount.toFixed(2)}
                  {remainingAmount !== 0 && ` (Unallocated: ₹${remainingAmount})`}
                </span>
              </div>
              
              <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-300 ${
                    allocatedTotal > totalAmount ? 'bg-red-500' : remainingAmount === 0 && totalAmount > 0 ? 'bg-emerald-500' : 'bg-primary'
                  }`}
                  style={{ width: `${Math.min(100, totalAmount > 0 ? (allocatedTotal / totalAmount) * 100 : 0)}%` }}
                ></div>
              </div>
            </div>

            {/* Line Items List */}
            <div className="space-y-4">
              {lineItems.map((item, index) => {
                const selectedParent = categories.find(c => c.parent === item.parentCategory);
                const subTagsList = selectedParent?.subTags || [];

                return (
                  <div 
                    key={item.id} 
                    className="p-5 rounded-2xl border border-white/5 bg-slate-900/40 space-y-4 hover:border-white/10 transition-colors"
                  >
                    <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
                      {/* Item Index Tag */}
                      <div className="h-6 w-6 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center text-xs font-bold shrink-0">
                        {index + 1}
                      </div>

                      {/* Amount */}
                      <div className="space-y-1 w-full lg:w-40">
                        <label className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Line Amount (₹)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.amount || ''}
                          onChange={(e) => handleUpdateLineItem(item.id, { amount: parseFloat(e.target.value) || 0 })}
                          placeholder="0.00"
                          className="w-full px-3 py-1.5 text-sm rounded-lg glass-input text-slate-50 focus:outline-none"
                        />
                      </div>

                      {/* Main Category */}
                      <div className="space-y-1 w-full lg:w-48">
                        <label className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Main Category</label>
                        <select
                          value={item.parentCategory}
                          onChange={(e) => {
                            const parent = e.target.value;
                            const subList = categories.find(c => c.parent === parent)?.subTags || [];
                            handleUpdateLineItem(item.id, { 
                              parentCategory: parent,
                              subTag: subList[0] || '' 
                            });
                          }}
                          className="w-full px-3 py-1.5 text-sm rounded-lg glass-input text-slate-50 focus:outline-none"
                        >
                          {categories.map((c) => (
                            <option key={c.parent} value={c.parent} className="bg-obsidian-900 text-slate-50">{c.parent}</option>
                          ))}
                        </select>
                      </div>

                      {/* Sub Tag */}
                      <div className="space-y-1 w-full lg:w-48">
                        <label className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Sub Tag / Item</label>
                        <select
                          value={item.subTag}
                          onChange={(e) => handleUpdateLineItem(item.id, { subTag: e.target.value })}
                          className="w-full px-3 py-1.5 text-sm rounded-lg glass-input text-slate-50 focus:outline-none"
                        >
                          {subTagsList.map((tag) => (
                            <option key={tag} value={tag} className="bg-obsidian-900 text-slate-50">{tag}</option>
                          ))}
                          {subTagsList.length === 0 && (
                            <option value="" className="bg-obsidian-900 text-slate-50">None</option>
                          )}
                        </select>
                      </div>

                      {/* Splitting Details Summary */}
                      <div className="space-y-1 flex-1 min-w-0">
                        <label className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Splitting Summary</label>
                        <div className="text-xs text-slate-300 truncate py-1.5">
                          {Object.entries(item.owedBy).length === 0 ? (
                            <span className="text-red-400 italic">No split configured</span>
                          ) : (
                            Object.entries(item.owedBy)
                              .map(([name, amount]) => `${name}: ₹${amount.toFixed(2)}`)
                              .join(', ')
                          )}
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex gap-2 shrink-0 pt-4 lg:pt-0 self-end lg:self-center">
                        <button
                          type="button"
                          onClick={() => setActiveSplitModalItem(item.id)}
                          className="px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20 hover:bg-primary/20 text-primary text-xs font-semibold transition-colors flex items-center gap-1.5"
                        >
                          <Users className="h-3.5 w-3.5" />
                          Configure Split
                        </button>
                        <button
                          type="button"
                          disabled={lineItems.length <= 1}
                          onClick={() => handleRemoveLineItem(item.id)}
                          className="p-2 rounded-lg hover:bg-red-950/30 text-slate-500 hover:text-red-400 transition-colors disabled:opacity-50 disabled:hover:bg-transparent"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
              {editingTxnId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-obsidian-800 border border-white/5 hover:bg-obsidian-800/80 text-slate-50 text-xs font-bold transition-all duration-300"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitDisabled}
                className="w-full sm:w-auto sm:min-w-64 px-8 py-3.5 rounded-xl bg-primary hover:bg-primary-hover disabled:bg-slate-800 disabled:opacity-40 text-white font-bold transition-all duration-300 shadow-md glow-primary disabled:glow-none"
              >
                {submitLabel}
              </button>
            </div>
          </section>
        )}
      </form>

      {/* SECTION 3: Splitting Manager Dialog Modal */}
      {activeSplitModalItem && (() => {
        const item = lineItems.find(i => i.id === activeSplitModalItem);
        if (!item) return null;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/80 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-lg glass-panel rounded-2xl p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div>
                  <h4 className="font-headline font-bold text-xl text-slate-50">Configure Splitting</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Item Amount: ₹{item.amount.toFixed(2)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSplitModalItem(null)}
                  className="p-1 rounded-lg hover:bg-white/5 text-slate-400 hover:text-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Step 1: Select Split Mode */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Split Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['equally', 'exact', 'percentage'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        const defaultAllocations: { [n: string]: number } = {};
                        item.participants.forEach(p => {
                          defaultAllocations[p] = mode === 'percentage' ? 100 / item.participants.length : 0;
                        });
                        handleUpdateLineItem(item.id, { 
                          splitMode: mode,
                          customAllocations: defaultAllocations 
                        });
                      }}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                        item.splitMode === mode
                          ? 'bg-primary/20 border-primary text-primary glow-primary'
                          : 'bg-white/5 border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {mode === 'equally' && <Users className="h-3.5 w-3.5" />}
                      {mode === 'exact' && <Hash className="h-3.5 w-3.5" />}
                      {mode === 'percentage' && <Percent className="h-3.5 w-3.5" />}
                      <span className="capitalize">{mode}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Select Participants */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Select Participants</label>
                <div className="flex flex-wrap gap-2.5">
                  {/* Self */}
                  <label className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold select-none cursor-pointer transition-all ${
                    item.participants.includes('Self')
                      ? 'bg-primary/20 border-primary/30 text-primary'
                      : 'bg-obsidian-800 border-transparent text-slate-400 hover:text-slate-200'
                  }`}>
                    <input
                      type="checkbox"
                      checked={item.participants.includes('Self')}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        let updated = [...item.participants];
                        if (checked && !updated.includes('Self')) {
                          updated.push('Self');
                        } else if (!checked) {
                          updated = updated.filter(p => p !== 'Self');
                        }
                        
                        // Enforce at least one participant
                        if (updated.length === 0) return;

                        const custom = { ...item.customAllocations };
                        if (checked) custom.Self = 0;
                        else delete custom.Self;

                        handleUpdateLineItem(item.id, { 
                          participants: updated,
                          customAllocations: custom
                        });
                      }}
                      className="hidden"
                    />
                    Self
                  </label>

                  {/* Friends */}
                  {friends.map((friend) => (
                    <label 
                      key={friend}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold select-none cursor-pointer transition-all ${
                        item.participants.includes(friend)
                          ? 'bg-primary/20 border-primary/30 text-primary'
                          : 'bg-obsidian-800 border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={item.participants.includes(friend)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          let updated = [...item.participants];
                          if (checked && !updated.includes(friend)) {
                            updated.push(friend);
                          } else if (!checked) {
                            updated = updated.filter(p => p !== friend);
                          }
                          
                          if (updated.length === 0) return;

                          const custom = { ...item.customAllocations };
                          if (checked) custom[friend] = 0;
                          else delete custom[friend];

                          handleUpdateLineItem(item.id, { 
                            participants: updated,
                            customAllocations: custom
                          });
                        }}
                        className="hidden"
                      />
                      {friend}
                    </label>
                  ))}

                  {/* Inline Add Friend Form inside Modal */}
                  <div className="flex gap-2 items-center pl-1">
                    <input
                      type="text"
                      value={newModalFriendName}
                      onChange={(e) => setNewModalFriendName(e.target.value)}
                      placeholder="Add new friend..."
                      className="px-3 py-1.5 text-xs rounded-lg glass-input text-slate-50 focus:outline-none w-36"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleModalAddFriend(item.id);
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleModalAddFriend(item.id)}
                      className="p-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all flex items-center justify-center shrink-0"
                      title="Add Friend"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Step 3: Enter Allocations (only for Exact / Percentage) */}
              {(item.splitMode === 'exact' || item.splitMode === 'percentage') && (
                <div className="space-y-3">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    {item.splitMode === 'exact' ? 'Exact Rupee Allocations' : 'Percentage Allocations'}
                  </label>
                  
                  <div className="space-y-2">
                    {item.participants.map((person) => (
                      <div key={person} className="flex items-center justify-between gap-4">
                        <span className="text-sm font-semibold text-slate-300">{person}</span>
                        <div className="relative w-32">
                          {item.splitMode === 'exact' && (
                            <IndianRupee className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                          )}
                          <input
                            type="number"
                            step="any"
                            value={item.customAllocations[person] ?? ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              handleUpdateLineItem(item.id, {
                                customAllocations: {
                                  ...item.customAllocations,
                                  [person]: val
                                }
                              });
                            }}
                            className={`w-full py-2 rounded-lg text-sm text-right glass-input text-slate-50 focus:outline-none ${
                              item.splitMode === 'exact' ? 'pl-7 pr-3' : 'pl-3 pr-7'
                            }`}
                          />
                          {item.splitMode === 'percentage' && (
                            <span className="absolute right-2.5 top-2.5 text-slate-500 text-xs font-bold">%</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Allocation Sum warning */}
                  {(() => {
                    const currentSum = item.participants.reduce((sum, p) => sum + (item.customAllocations[p] || 0), 0);
                    const expected = item.splitMode === 'exact' ? item.amount : 100;
                    const diff = parseFloat((expected - currentSum).toFixed(2));

                    return (
                      <div className={`p-3 rounded-lg border text-xs flex justify-between ${
                        diff === 0 
                          ? 'bg-emerald-950/20 border-emerald-900/30 text-emerald-400' 
                          : 'bg-red-950/20 border-red-900/30 text-red-400'
                      }`}>
                        <span>Current Sum: {currentSum} / {expected}</span>
                        <span>{diff === 0 ? 'Correct' : `Remaining: ${diff}`}</span>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Confirm / Close */}
              <div className="border-t border-white/5 pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    // Quick validations before closing
                    const currentSum = item.participants.reduce((sum, p) => sum + (item.customAllocations[p] || 0), 0);
                    if (item.splitMode === 'percentage' && currentSum !== 100) {
                      alert(`Error: Percentage splits must equal exactly 100%. Currently: ${currentSum}%`);
                      return;
                    }
                    if (item.splitMode === 'exact' && parseFloat(currentSum.toFixed(2)) !== item.amount) {
                      alert(`Error: Exact amounts sum (₹${currentSum.toFixed(2)}) must equal line item amount (₹${item.amount.toFixed(2)})`);
                      return;
                    }
                    setActiveSplitModalItem(null);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors"
                >
                  Apply Split Rules
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
