
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Users, 
  Wallet, 
  X, 
  Sparkles, 
  Share2, 
  Check, 
  RefreshCw, 
  Zap,
  Trash2,
  Settings,
  ShieldCheck,
  Globe,
  Copy,
  Edit3,
  BellRing,
  ChevronRight,
  LayoutGrid,
  ArrowLeft,
  Mail,
  Phone,
  ArrowRightLeft,
  CheckCircle2,
  Circle,
  Download,
  Upload,
  AlertTriangle,
  MessageCircle
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import { GlobalState, Vault, User, Expense, Debt } from './types';

const AVATARS = ['🦊', '🐨', '🦁', '🐯', '🐼', '🦄', '🐲', '🐙'];
const CURRENCIES = [
  { code: '£', name: 'GBP' },
  { code: '₹', name: 'INR' },
  { code: '$', name: 'USD' },
  { code: '€', name: 'EUR' },
  { code: '¥', name: 'JPY' }
];

const CATEGORIES = [
  { name: 'Groceries', icon: '🛒' },
  { name: 'Dining', icon: '🍽️' },
  { name: 'Travel', icon: '✈️' },
  { name: 'Home', icon: '🏠' },
  { name: 'Entertainment', icon: '🍿' }
];

const SplitSmart: React.FC = () => {
  const [globalState, setGlobalState] = useState<GlobalState>(() => {
    const saved = localStorage.getItem('splitsmart_v8');
    if (saved) return JSON.parse(saved);
    const initialVault: Vault = {
      id: 'VLT-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
      name: 'Primary Expense Group',
      members: [{ id: '1', name: 'Me', contact: 'me@example.com', avatar: '🦊', balance: 0 }],
      expenses: [],
      currency: '£',
      createdAt: Date.now()
    };
    return {
      vaults: [initialVault],
      activeVaultId: null,
      globalActiveUserId: '1'
    };
  });

  const [view, setView] = useState<'HOME' | 'VAULT_DETAILS' | 'ADD_EXPENSE' | 'MEMBERS' | 'SETTLE' | 'SETTINGS' | 'CREATE_VAULT' | 'REMINDERS'>('HOME');
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [aiInput, setAiInput] = useState('');
  
  const activeVault = useMemo(() => 
    globalState.vaults.find(v => v.id === globalState.activeVaultId) || null,
    [globalState.vaults, globalState.activeVaultId]
  );

  const [exId, setExId] = useState<string | null>(null);
  const [exTitle, setExTitle] = useState('');
  const [exAmount, setExAmount] = useState('');
  const [exPaidBy, setExPaidBy] = useState('1');
  const [exSplitWith, setExSplitWith] = useState<string[]>([]);
  const [newVaultName, setNewVaultName] = useState('');
  const [newVaultCurrency, setNewVaultCurrency] = useState('£');
  const [newMemName, setNewMemName] = useState('');
  const [newMemContact, setNewMemContact] = useState('');

  const isEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  const isPhone = (val: string) => /^\+?[\d\s\-]{10,}$/.test(val);
  const isContactValid = useMemo(() => isEmail(newMemContact) || isPhone(newMemContact), [newMemContact]);

  useEffect(() => {
    localStorage.setItem('splitsmart_v8', JSON.stringify(globalState));
  }, [globalState]);

  const getVaultDebts = (vault: Vault): Debt[] => {
    const balances: Record<string, number> = {};
    vault.members.forEach(m => balances[m.id] = 0);
    vault.expenses.forEach(exp => {
      const share = exp.amount / (exp.splitWith.length || 1);
      balances[exp.paidBy] += exp.amount;
      exp.splitWith.forEach(uid => { balances[uid] -= share; });
    });
    const debtors = Object.keys(balances).filter(id => balances[id] < -0.01).sort((a,b) => balances[a] - balances[b]);
    const creditors = Object.keys(balances).filter(id => balances[id] > 0.01).sort((a,b) => balances[b] - balances[a]);
    const debts: Debt[] = [];
    let i = 0, j = 0;
    while (i < debtors.length && j < creditors.length) {
      const debtAmount = Math.min(-balances[debtors[i]], balances[creditors[j]]);
      debts.push({ from: debtors[i], to: creditors[j], amount: debtAmount });
      balances[debtors[i]] += debtAmount;
      balances[creditors[j]] -= debtAmount;
      if (balances[debtors[i]] >= -0.01) i++;
      if (balances[creditors[j]] <= 0.01) j++;
    }
    return debts;
  };

  const getMyBalanceInVault = (vault: Vault) => {
    const myInVault = vault.members.find(m => m.name === 'Me');
    if (!myInVault) return 0;
    const debts = getVaultDebts(vault);
    return debts.reduce((sum, d) => 
      d.to === myInVault.id ? sum + d.amount : d.from === myInVault.id ? sum - d.amount : sum, 0
    );
  };

  const globalNetBalance = useMemo(() => 
    globalState.vaults.reduce((sum, v) => sum + getMyBalanceInVault(v), 0),
    [globalState.vaults]
  );

  const globalDebtors = useMemo(() => {
    const list: { name: string; contact: string; amount: number; group: string; currency: string }[] = [];
    globalState.vaults.forEach(v => {
      const debts = getVaultDebts(v);
      const myMember = v.members.find(m => m.name === 'Me');
      if (!myMember) return;
      debts.forEach(d => {
        if (d.to === myMember.id) {
          const fromMember = v.members.find(m => m.id === d.from);
          list.push({
            name: fromMember?.name || 'Unknown',
            contact: fromMember?.contact || '',
            amount: d.amount,
            group: v.name,
            currency: v.currency
          });
        }
      });
    });
    return list;
  }, [globalState.vaults]);

  const createVault = () => {
    if (!newVaultName.trim()) return;
    const newId = 'VLT-' + Math.random().toString(36).substr(2, 6).toUpperCase();
    const newVault: Vault = {
      id: newId,
      name: newVaultName,
      members: [{ id: '1', name: 'Me', contact: 'me@example.com', avatar: '🦊', balance: 0 }],
      expenses: [],
      currency: newVaultCurrency,
      createdAt: Date.now()
    };
    setGlobalState(prev => ({ 
      ...prev, 
      vaults: [...prev.vaults, newVault], 
      activeVaultId: newId 
    }));
    setNewVaultName('');
    setView('VAULT_DETAILS');
  };

  const addMemberToVault = () => {
    if (!activeVault || !newMemName.trim() || !isContactValid) return;
    const newMember: User = {
      id: 'MEM-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
      name: newMemName,
      contact: newMemContact,
      avatar: AVATARS[activeVault.members.length % AVATARS.length],
      balance: 0
    };
    const updatedVaults = globalState.vaults.map(v => v.id === activeVault.id ? { ...v, members: [...v.members, newMember] } : v);
    setGlobalState(prev => ({ ...prev, vaults: updatedVaults }));
    setNewMemName('');
    setNewMemContact('');
  };

  const handleExpenseAction = (data: Omit<Expense, 'id' | 'date'>) => {
    if (!activeVault) return;
    if (data.splitWith.length === 0) {
      alert("Select at least one person to split with.");
      return;
    }
    const updatedVaults = globalState.vaults.map(v => {
      if (v.id !== activeVault.id) return v;
      if (exId) {
        return { ...v, expenses: v.expenses.map(e => e.id === exId ? { ...e, ...data } : e) };
      } else {
        return { ...v, expenses: [{ ...data, id: Date.now().toString(), date: Date.now() }, ...v.expenses] };
      }
    });
    setGlobalState(prev => ({ ...prev, vaults: updatedVaults }));
    resetExpenseForm();
    setView('VAULT_DETAILS');
  };

  const resetExpenseForm = () => {
    setExId(null);
    setExTitle('');
    setExAmount('');
    setExPaidBy('1');
    setExSplitWith([]);
  };

  const toggleSplitMember = (id: string) => {
    setExSplitWith(prev => 
      prev.includes(id) ? prev.filter(mid => mid !== id) : [...prev, id]
    );
  };

  const handleAiCommand = async () => {
    if (!activeVault || !aiInput.trim()) return;
    setIsAiProcessing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [{ text: `Members: ${activeVault.members.map(m => m.name).join(', ')}. Input: "${aiInput}". JSON format: { title: string, amount: number, paidBy: string(name), splitWith: string[](names) }` }]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              amount: { type: Type.NUMBER },
              paidBy: { type: Type.STRING },
              splitWith: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["title", "amount"]
          }
        }
      });
      const res = JSON.parse(response.text || '{}');
      setExTitle(res.title || '');
      setExAmount(res.amount?.toString() || '');
      const payer = activeVault.members.find(m => m.name.toLowerCase() === res.paidBy?.toLowerCase());
      if (payer) setExPaidBy(payer.id);
      const splitIds = res.splitWith?.map((n: string) => activeVault.members.find(m => m.name.toLowerCase().includes(n.toLowerCase()))?.id).filter(Boolean);
      setExSplitWith(splitIds && splitIds.length > 0 ? splitIds : activeVault.members.map(m => m.id));
      setAiInput('');
    } catch (e) {
      alert("AI Analysis Error: Check your input and member names.");
    } finally {
      setIsAiProcessing(false);
    }
  };

  const handleExportData = () => {
    const dataStr = JSON.stringify(globalState, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = 'splitsmart_backup.json';
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleResetApp = () => {
    if (window.confirm("ARE YOU SURE? This will permanently delete all your groups, members, and expense history.")) {
      if (window.confirm("Last chance. Really delete everything?")) {
        localStorage.removeItem('splitsmart_v8');
        window.location.reload();
      }
    }
  };

  const sendPing = (name: string, group: string, amount: string, contact: string, type: 'whatsapp' | 'email') => {
    const msg = `Hi ${name}, just a friendly reminder from SplitSmart AI! You owe ${amount} for expenses in our group "${group}". Could you please settle up when you have a moment? Thanks!`;
    if (type === 'whatsapp') {
      window.open(`https://wa.me/${contact.replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
    } else {
      window.location.href = `mailto:${contact}?subject=Settlement Reminder&body=${encodeURIComponent(msg)}`;
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-white font-sans max-w-md mx-auto relative overflow-hidden safe-padding-top safe-padding-bottom">
      {/* Visual Accents */}
      <div className="absolute top-[-10%] left-[-10%] w-[120%] h-[50%] bg-indigo-600/5 blur-[150px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[100%] h-[40%] bg-fuchsia-600/5 blur-[150px] rounded-full" />

      {/* Persistent Header */}
      <header className="px-6 pt-10 pb-4 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Zap size={22} className="text-white fill-white" />
          </div>
          <h1 className="text-xl font-black tracking-tighter">SplitSmart AI</h1>
        </div>
        <button onClick={() => setView('SETTINGS')} className={`p-2.5 rounded-2xl border transition-all ${view === 'SETTINGS' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
          <Settings size={20} />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-6 pb-36 hide-scrollbar z-10">
        {view === 'HOME' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="p-8 rounded-[3rem] bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/30 border border-slate-800/50 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10"><ShieldCheck size={120} /></div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-2">Aggregate Group Balance</p>
              <h2 className={`text-6xl font-black tracking-tighter ${globalNetBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {globalNetBalance >= 0 ? '+' : '-'}{globalState.vaults[0]?.currency}{Math.abs(globalNetBalance).toFixed(2)}
              </h2>
              <div className="flex items-center gap-2 mt-4">
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 bg-slate-800/50 px-3 py-1.5 rounded-full w-fit">
                  <LayoutGrid size={12} />
                  <span>{globalState.vaults.length} Groups</span>
                </div>
                {globalDebtors.length > 0 && (
                  <button onClick={() => setView('REMINDERS')} className="flex items-center gap-2 text-[10px] font-bold text-indigo-400 bg-indigo-500/10 px-3 py-1.5 rounded-full w-fit animate-pulse">
                    <BellRing size={12} />
                    <span>{globalDebtors.length} Pending Debts</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">Your Expense Groups</h3>
                <button onClick={() => setView('CREATE_VAULT')} className="text-indigo-400 text-[10px] font-black uppercase flex items-center gap-1 bg-indigo-500/10 px-3 py-1.5 rounded-full">
                  <Plus size={12} /> New Group
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {globalState.vaults.map(vault => {
                  const bal = getMyBalanceInVault(vault);
                  return (
                    <button key={vault.id} onClick={() => { setGlobalState(p => ({...p, activeVaultId: vault.id})); setView('VAULT_DETAILS'); }} className="p-6 bg-slate-900/40 hover:bg-slate-900/60 border border-slate-800/50 rounded-[2.5rem] flex items-center justify-between group transition-all active:scale-[0.97] text-left backdrop-blur-sm">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-slate-800 rounded-2xl flex items-center justify-center text-2xl shadow-inner group-hover:scale-105 transition-transform">
                          {AVATARS[globalState.vaults.indexOf(vault) % AVATARS.length]}
                        </div>
                        <div>
                          <p className="text-sm font-bold">{vault.name}</p>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">{vault.members.length} Members</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-black ${bal >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {bal >= 0 ? '+' : '-'}{vault.currency}{Math.abs(bal).toFixed(2)}
                        </p>
                        <p className="text-[8px] text-slate-600 font-black uppercase">Your Net</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {view === 'SETTINGS' && (
          <div className="space-y-8 animate-in slide-in-from-right duration-500">
             <div className="flex items-center gap-4">
               <button onClick={() => setView('HOME')} className="p-2.5 bg-slate-900 rounded-full"><ArrowLeft size={20}/></button>
               <h2 className="text-sm font-black uppercase tracking-widest">Global Settings</h2>
             </div>

             <div className="p-8 bg-slate-900/50 border border-slate-800/50 rounded-[2.5rem] space-y-8 backdrop-blur-md">
                <div className="space-y-4">
                  <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest px-1">Data Management</p>
                  <div className="grid grid-cols-1 gap-3">
                    <button onClick={handleExportData} className="w-full p-5 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between group active:scale-95 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl"><Download size={20}/></div>
                        <span className="text-sm font-bold">Export Backup (.json)</span>
                      </div>
                      <ChevronRight size={16} className="text-slate-600" />
                    </button>
                    <label className="w-full p-5 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between group active:scale-95 transition-all cursor-pointer">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl"><Upload size={20}/></div>
                        <span className="text-sm font-bold">Import Backup</span>
                      </div>
                      <input type="file" className="hidden" accept=".json" onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            try {
                              const imported = JSON.parse(event.target?.result as string);
                              if (imported.vaults) {
                                setGlobalState(imported);
                                alert("Data imported successfully!");
                              }
                            } catch (err) { alert("Invalid backup file."); }
                          };
                          reader.readAsText(file);
                        }
                      }} />
                      <ChevronRight size={16} className="text-slate-600" />
                    </label>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-[10px] font-black uppercase text-rose-500 tracking-widest px-1">Danger Zone</p>
                  <button onClick={handleResetApp} className="w-full p-5 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center gap-4 text-rose-500 active:scale-95 transition-all">
                    <div className="p-3 bg-rose-500/10 rounded-xl"><AlertTriangle size={20}/></div>
                    <div className="text-left">
                      <p className="text-sm font-black">Reset All Data</p>
                      <p className="text-[10px] font-bold opacity-60">This action cannot be undone.</p>
                    </div>
                  </button>
                </div>
             </div>

             <div className="p-8 text-center space-y-2 opacity-30">
                <p className="text-[10px] font-black uppercase tracking-widest">SplitSmart AI v1.2.0</p>
                <p className="text-[8px] font-bold">Designed for local privacy</p>
             </div>
          </div>
        )}

        {view === 'REMINDERS' && (
          <div className="space-y-8 animate-in slide-in-from-right duration-500">
             <div className="flex items-center gap-4">
               <button onClick={() => setView('HOME')} className="p-2.5 bg-slate-900 rounded-full"><ArrowLeft size={20}/></button>
               <h2 className="text-sm font-black uppercase tracking-widest">Global Reminders</h2>
             </div>

             {globalDebtors.length === 0 ? (
                <div className="p-20 text-center space-y-4 opacity-40">
                  <ShieldCheck size={60} className="mx-auto text-emerald-500" />
                  <p className="text-sm font-bold">You are fully settled across all groups!</p>
                </div>
             ) : (
               <div className="space-y-4">
                  <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-3xl text-center">
                    <p className="text-[10px] font-black uppercase text-indigo-400 tracking-widest mb-1">Total Owed To You</p>
                    <p className="text-3xl font-black">{globalState.vaults[0]?.currency}{globalDebtors.reduce((s,d) => s+d.amount, 0).toFixed(2)}</p>
                  </div>

                  {globalDebtors.map((d, i) => (
                    <div key={i} className="p-6 bg-slate-900/60 border border-slate-800/40 rounded-[2.5rem] space-y-5 backdrop-blur-sm">
                       <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center text-2xl">{AVATARS[i % AVATARS.length]}</div>
                            <div>
                              <p className="font-bold">{d.name}</p>
                              <p className="text-[9px] text-slate-500 font-bold uppercase">{d.group}</p>
                            </div>
                          </div>
                          <div className="text-right">
                             <p className="text-xl font-black text-indigo-400">{d.currency}{d.amount.toFixed(2)}</p>
                          </div>
                       </div>
                       
                       <div className="flex gap-2">
                          <button onClick={() => sendPing(d.name, d.group, `${d.currency}${d.amount.toFixed(2)}`, d.contact, 'whatsapp')} className="flex-1 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center gap-2 text-emerald-500 text-[10px] font-black uppercase tracking-widest active:scale-95">
                            <MessageCircle size={16}/> WhatsApp
                          </button>
                          <button onClick={() => sendPing(d.name, d.group, `${d.currency}${d.amount.toFixed(2)}`, d.contact, 'email')} className="flex-1 p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center gap-2 text-indigo-400 text-[10px] font-black uppercase tracking-widest active:scale-95">
                            <Mail size={16}/> Email
                          </button>
                       </div>
                    </div>
                  ))}
               </div>
             )}
          </div>
        )}

        {view === 'VAULT_DETAILS' && activeVault && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right duration-500">
            <div className="flex items-center justify-between mb-2">
              <button onClick={() => setView('HOME')} className="text-indigo-400 text-[10px] font-black uppercase flex items-center gap-1">
                <ArrowLeft size={14}/> All Groups
              </button>
              <div className="flex items-center gap-2">
                <button onClick={() => setView('MEMBERS')} className="p-2.5 bg-slate-900 rounded-2xl border border-slate-800 text-slate-400"><Users size={18}/></button>
                <button onClick={() => setView('SETTLE')} className="p-2.5 bg-slate-900 rounded-2xl border border-slate-800 text-slate-400"><ArrowRightLeft size={18}/></button>
              </div>
            </div>

            <div className="p-8 bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-[3rem] shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-20"><Globe size={100} /></div>
              <h2 className="text-3xl font-black tracking-tight mb-1">{activeVault.name}</h2>
              <p className="text-[10px] font-black uppercase tracking-[0.1em] opacity-70 mb-6">Group Registry: {activeVault.id}</p>
              <div className="flex gap-3">
                <button onClick={() => { resetExpenseForm(); setExSplitWith(activeVault.members.map(m => m.id)); setView('ADD_EXPENSE'); }} className="flex-1 bg-white text-indigo-600 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest active:scale-[0.97] transition-all shadow-xl">Add Expense</button>
                <button onClick={() => setView('SETTLE')} className="flex-1 bg-indigo-500/50 backdrop-blur-md py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest active:scale-[0.97] transition-all">Settle Ledger</button>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-widest px-2">Expense History</h3>
              <div className="space-y-3">
                {activeVault.expenses.length === 0 ? (
                  <div className="p-16 text-center opacity-20 flex flex-col items-center gap-4">
                    <Wallet size={40} />
                    <p className="text-sm font-bold">Ledger is empty.</p>
                  </div>
                ) : activeVault.expenses.map(exp => (
                  <div key={exp.id} className="p-5 bg-slate-900/60 border border-slate-800/40 rounded-[2rem] flex items-center justify-between group backdrop-blur-sm">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-800/80 rounded-2xl flex items-center justify-center text-xl">
                        {CATEGORIES.find(c => c.name === exp.category)?.icon || '💸'}
                      </div>
                      <div>
                        <p className="text-sm font-bold">{exp.title}</p>
                        <p className="text-[9px] text-slate-500 font-bold uppercase">
                          {activeVault.members.find(m => m.id === exp.paidBy)?.name} paid • {exp.splitWith.length} shared
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {exp.paidBy === '1' && (
                        <button onClick={() => { 
                          setExId(exp.id); setExTitle(exp.title); setExAmount(exp.amount.toString()); setExPaidBy(exp.paidBy); setExSplitWith(exp.splitWith); setView('ADD_EXPENSE'); 
                        }} className="p-2 text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Edit3 size={16}/>
                        </button>
                      )}
                      <p className="text-sm font-black">{activeVault.currency}{exp.amount.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {view === 'CREATE_VAULT' && (
           <div className="space-y-8 animate-in slide-in-from-right duration-300">
             <div className="flex items-center gap-4">
               <button onClick={() => setView('HOME')} className="p-2.5 bg-slate-900 rounded-full"><ArrowLeft size={20}/></button>
               <h2 className="text-sm font-black uppercase tracking-widest">Create Group</h2>
             </div>
             <div className="p-8 bg-slate-900/50 border border-slate-800/50 rounded-[2.5rem] space-y-6 backdrop-blur-md">
               <div className="space-y-2">
                 <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest px-1">Group Name</p>
                 <input value={newVaultName} onChange={e => setNewVaultName(e.target.value)} placeholder="e.g. Europe Trip 2024" className="w-full bg-slate-950 border border-slate-800 p-5 rounded-2xl outline-none focus:border-indigo-500 text-sm font-bold" />
               </div>
               <div className="space-y-3">
                 <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest px-1">Currency</p>
                 <div className="grid grid-cols-5 gap-2">
                   {CURRENCIES.map(c => (
                     <button key={c.code} onClick={() => setNewVaultCurrency(c.code)} className={`py-4 rounded-xl border font-black text-sm ${newVaultCurrency === c.code ? 'bg-indigo-600 border-indigo-400 shadow-lg' : 'bg-slate-950 border-slate-800 opacity-50'}`}>
                       {c.code}
                     </button>
                   ))}
                 </div>
               </div>
               <button onClick={createVault} className="w-full bg-indigo-600 py-6 rounded-[2.5rem] font-black uppercase text-xs tracking-[0.2em] shadow-2xl active:scale-[0.97] transition-all">Launch Group</button>
             </div>
           </div>
        )}

        {view === 'ADD_EXPENSE' && activeVault && (
          <div className="space-y-8 animate-in slide-in-from-bottom duration-300">
            <div className="flex items-center justify-between">
              <button onClick={() => { resetExpenseForm(); setView('VAULT_DETAILS'); }} className="p-2.5 bg-slate-900 rounded-full"><X size={20}/></button>
              <h2 className="text-sm font-black uppercase tracking-widest">{exId ? 'Modify Record' : 'Log New Bill'}</h2>
              <div className="w-10"></div>
            </div>

            {!exId && (
              <div className="relative">
                <input 
                  value={aiInput}
                  onChange={e => setAiInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAiCommand()}
                  disabled={isAiProcessing}
                  placeholder={isAiProcessing ? "AI analyzing context..." : "Pizza £30 paid by Sarah..."}
                  className="w-full bg-slate-900 border-2 border-slate-800 rounded-3xl py-6 px-14 text-sm font-medium focus:border-indigo-500 outline-none transition-all placeholder:text-slate-700 shadow-xl"
                />
                <Sparkles className={`absolute left-5 top-1/2 -translate-y-1/2 ${isAiProcessing ? 'animate-pulse text-indigo-400' : 'text-indigo-400'}`} size={24} />
                <button onClick={handleAiCommand} className="absolute right-3 top-1/2 -translate-y-1/2 bg-indigo-600 p-3 rounded-2xl shadow-xl">{isAiProcessing ? <RefreshCw className="animate-spin" size={20}/> : <Check size={20}/>}</button>
              </div>
            )}

            <div className="p-8 bg-slate-900/50 border border-slate-800/50 rounded-[2.5rem] space-y-6 backdrop-blur-md">
              <div className="space-y-4">
                <input value={exTitle} onChange={e => setExTitle(e.target.value)} placeholder="What's this for?" className="w-full bg-slate-950 border border-slate-800 p-5 rounded-2xl outline-none focus:border-indigo-500 text-sm font-bold" />
                <div className="relative">
                  <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-lg">{activeVault.currency}</span>
                  <input value={exAmount} onChange={e => setExAmount(e.target.value)} type="number" placeholder="0.00" className="w-full bg-slate-950 border border-slate-800 p-5 pl-12 rounded-2xl outline-none focus:border-indigo-500 text-2xl font-black" />
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest px-1">Payer</p>
                <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
                  {activeVault.members.map(m => (
                    <button key={m.id} onClick={() => setExPaidBy(m.id)} className={`px-5 py-3 rounded-2xl flex-shrink-0 flex items-center gap-2 border transition-all ${exPaidBy === m.id ? 'bg-indigo-600 border-indigo-400 shadow-lg' : 'bg-slate-950 border-slate-800 opacity-60'}`}>
                      <span className="text-lg">{m.avatar}</span>
                      <span className="text-xs font-bold whitespace-nowrap">{m.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Share Between</p>
                  <button onClick={() => setExSplitWith(exSplitWith.length === activeVault.members.length ? [] : activeVault.members.map(m => m.id))} className="text-[10px] font-black uppercase text-indigo-400">Toggle All</button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {activeVault.members.map(m => {
                    const isSelected = exSplitWith.includes(m.id);
                    return (
                      <button key={m.id} onClick={() => toggleSplitMember(m.id)} className={`p-4 rounded-2xl flex items-center justify-between border transition-all ${isSelected ? 'bg-slate-800 border-indigo-500 shadow-lg shadow-indigo-500/10' : 'bg-slate-950 border-slate-800 opacity-60'}`}>
                        <div className="flex items-center gap-2 overflow-hidden">
                          <span className="text-base">{m.avatar}</span>
                          <span className="text-xs font-bold truncate">{m.name}</span>
                        </div>
                        {isSelected ? <CheckCircle2 size={16} className="text-indigo-400 flex-shrink-0" /> : <Circle size={16} className="text-slate-800 flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button onClick={() => handleExpenseAction({ title: exTitle, amount: parseFloat(exAmount), paidBy: exPaidBy, splitWith: exSplitWith, category: 'Home', isSettlement: false })} className="w-full bg-indigo-600 py-6 rounded-[2.5rem] font-black uppercase text-xs tracking-[0.2em] shadow-2xl active:scale-[0.97] transition-all">
                {exId ? 'Update Ledger' : 'Confirm & Log'}
              </button>
            </div>
          </div>
        )}

        {view === 'MEMBERS' && activeVault && (
           <div className="space-y-8 animate-in slide-in-from-right">
              <div className="flex items-center justify-between">
                <button onClick={() => setView('VAULT_DETAILS')} className="p-2.5 bg-slate-900 rounded-full"><X size={20}/></button>
                <h2 className="text-sm font-black uppercase tracking-widest">Members</h2>
                <div className="w-10"></div>
              </div>
              
              <div className="p-6 bg-slate-900/50 border border-slate-800/50 rounded-[2.5rem] space-y-4 backdrop-blur-md">
                <input value={newMemName} onChange={e => setNewMemName(e.target.value)} placeholder="Full Name" className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl outline-none text-sm font-bold" />
                <div className="relative">
                  <input value={newMemContact} onChange={e => setNewMemContact(e.target.value)} placeholder="Email or Phone" className={`w-full bg-slate-950 border p-4 rounded-2xl outline-none text-sm transition-all pr-12 ${newMemContact ? (isContactValid ? 'border-emerald-500' : 'border-rose-500') : 'border-slate-800'}`} />
                  {newMemContact && <div className="absolute right-4 top-1/2 -translate-y-1/2">{isContactValid ? <Check size={18} className="text-emerald-500" /> : <X size={18} className="text-rose-500" />}</div>}
                </div>
                <button disabled={!newMemName || !isContactValid} onClick={addMemberToVault} className="w-full bg-indigo-600 disabled:opacity-30 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl active:scale-[0.97] transition-all">Register Member</button>
              </div>

              <div className="space-y-3">
                {activeVault.members.map(m => (
                  <div key={m.id} className="p-4 bg-slate-900/40 border border-slate-800/30 rounded-3xl flex items-center justify-between backdrop-blur-sm">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-800/80 rounded-2xl flex items-center justify-center text-2xl shadow-inner">{m.avatar}</div>
                      <div>
                        <p className="font-bold text-sm">{m.name}</p>
                        <p className="text-[9px] text-slate-500 font-bold uppercase">{m.contact || 'Offline Member'}</p>
                      </div>
                    </div>
                    {m.name !== 'Me' && <button className="p-2 text-rose-500 opacity-20 hover:opacity-100 transition-opacity"><Trash2 size={16}/></button>}
                  </div>
                ))}
              </div>
           </div>
        )}

        {view === 'SETTLE' && activeVault && (
           <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex items-center justify-between">
                 <button onClick={() => setView('VAULT_DETAILS')} className="p-2.5 bg-slate-900 rounded-full"><ArrowLeft size={20}/></button>
                 <h2 className="text-sm font-black uppercase tracking-widest">Group Settle</h2>
                 <div className="w-10"></div>
              </div>
              {getVaultDebts(activeVault).length === 0 ? (
                 <div className="flex flex-col items-center justify-center py-24 text-center gap-4 opacity-40">
                    <ShieldCheck size={60} className="text-emerald-500" />
                    <p className="text-sm font-bold">Account is currently clear.</p>
                 </div>
              ) : (
                <div className="space-y-4">
                   {getVaultDebts(activeVault).map((d, i) => (
                      <div key={i} className="p-6 bg-slate-900/60 border border-slate-800/40 rounded-[2.5rem] flex items-center justify-between shadow-xl backdrop-blur-sm">
                         <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center text-2xl">{activeVault.members.find(m => m.id === d.from)?.avatar}</div>
                            <div>
                               <p className="text-xs font-bold leading-tight">{activeVault.members.find(m => m.id === d.from)?.name} → {activeVault.members.find(m => m.id === d.to)?.name}</p>
                               <p className="text-2xl font-black text-indigo-400">{activeVault.currency}{d.amount.toFixed(2)}</p>
                            </div>
                         </div>
                         <button onClick={() => handleExpenseAction({ title: `Settlement`, amount: d.amount, category: 'Home', paidBy: d.from, splitWith: [d.to], isSettlement: true })} className="px-6 py-4 bg-indigo-600 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-[0.97] transition-all">Clear</button>
                      </div>
                   ))}
                </div>
              )}
           </div>
        )}
      </main>

      {/* Modern App Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto p-6 pb-12 z-50">
        <div className="bg-slate-900/80 backdrop-blur-3xl border border-slate-800/50 rounded-[3rem] px-12 py-5 flex items-center justify-between shadow-2xl relative">
          <button onClick={() => setView('HOME')} className={`flex flex-col items-center gap-1.5 transition-all ${view === 'HOME' ? 'text-indigo-400 scale-110' : 'text-slate-500 hover:text-slate-400'}`}>
            <LayoutGrid size={24} fill={view === 'HOME' ? 'currentColor' : 'none'} className={view === 'HOME' ? 'fill-indigo-400/10' : ''} />
            <span className="text-[8px] font-black uppercase tracking-widest">Dashboard</span>
          </button>
          
          <div className="w-px h-8 bg-slate-800/50" />

          <button 
            onClick={() => { if (activeVault) setView('VAULT_DETAILS'); else setView('HOME'); }}
            className={`flex flex-col items-center gap-1.5 transition-all ${view !== 'HOME' && view !== 'SETTINGS' && view !== 'REMINDERS' ? 'text-indigo-400 scale-110' : 'text-slate-500 hover:text-slate-400'}`}
          >
            <Wallet size={24} fill={view !== 'HOME' && view !== 'SETTINGS' && view !== 'REMINDERS' ? 'currentColor' : 'none'} />
            <span className="text-[8px] font-black uppercase tracking-widest">Active</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default SplitSmart;
