import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, FileSpreadsheet, Plus, Trash2, Search, Filter, 
  BarChart4, ArrowDownToLine, ArrowUpToLine, Check, AlertTriangle, 
  Info, Users, List, Database, Globe, RefreshCcw, Landmark
} from 'lucide-react';
import { WordItem, WordCategory } from '../types';
import { getWordDatabase, saveWordItem, deleteWordItem } from '../data/words';

export default function AdminPanel() {
  const [words, setWords] = useState<WordItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | WordCategory>('All');
  
  // Custom Word Creation State
  const [newWord, setNewWord] = useState('');
  const [newCategory, setNewCategory] = useState<WordCategory>('Animals');
  const [newDifficulty, setNewDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [newDescription, setNewDescription] = useState('');

  // Status updates
  const [alertInfo, setAlertInfo] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    loadAllWords();
  }, []);

  const loadAllWords = () => {
    setWords(getWordDatabase());
  };

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim()) return;

    // Check duplicates
    const duplicated = words.some(w => w.word.toLowerCase() === newWord.trim().toLowerCase() && w.category === newCategory);
    if (duplicated) {
      triggerAlert('error', `The secret word "${newWord}" already exists in the "${newCategory}" category!`);
      return;
    }

    const saved = saveWordItem({
      word: newWord,
      category: newCategory,
      difficulty: newDifficulty,
      description: newDescription,
      createdBy: 'admin'
    });

    setWords(prev => [saved, ...prev]);
    setNewWord('');
    setNewDescription('');

    // Trigger Curator achievement progress
    try {
      const localProfile = localStorage.getItem('scribble_local_user');
      if (localProfile) {
        const parsed = JSON.parse(localProfile);
        parsed.stats.drawingsCreated++; // count custom setups
        parsed.achievements = parsed.achievements.map((ach: any) => {
          if (ach.id === 'ac5') {
            return { ...ach, unlockedAt: new Date().toISOString(), progress: 100 };
          }
          return ach;
        });
        localStorage.setItem('scribble_local_user', JSON.stringify(parsed));
      }
    } catch(e) {}

    triggerAlert('success', `"${saved.word}" successfully saved into the dictionary database.`);
  };

  const handleDeleteWord = (id: string, wordLabel: string) => {
    const isSystemWord = !id.startsWith('custom_');
    if (isSystemWord) {
      triggerAlert('error', `"${wordLabel}" is a baseline core system word. Deleting default words is forbidden.`);
      return;
    }

    if (window.confirm(`Delete "${wordLabel}" custom word item completely?`)) {
      const success = deleteWordItem(id);
      if (success) {
        setWords(prev => prev.filter(w => w.id !== id));
        triggerAlert('success', `"${wordLabel}" successfully purged from word bank records.`);
      } else {
        triggerAlert('error', 'Critical storage exception removing record.');
      }
    }
  };

  const triggerAlert = (type: 'success' | 'error', text: string) => {
    setAlertInfo({ type, text });
    setTimeout(() => {
      setAlertInfo(null);
    }, 4000);
  };

  // Export word bank to JSON file
  const handleExportJSON = () => {
    const payload = JSON.stringify(words, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = url;
    downloadAnchor.download = `scribble_wordlist_${Date.now()}.json`;
    downloadAnchor.click();
    triggerAlert('success', 'JSON Word Bank Catalog exported successfully!');
  };

  // Import custom JSON list
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const targetFile = e.target.files?.[0];
    if (!targetFile) return;

    fileReader.onload = (event) => {
      try {
        const payload = JSON.parse(event.target?.result as string);
        if (Array.isArray(payload)) {
          let count = 0;
          payload.forEach((item: any) => {
            if (item.word && item.category) {
              saveWordItem({
                word: item.word,
                category: item.category as WordCategory,
                difficulty: item.difficulty || 'medium',
                description: item.description || '',
                createdBy: 'imported'
              });
              count++;
            }
          });
          loadAllWords();
          triggerAlert('success', `Imported ${count} dictionary records successfully!`);
        } else {
          triggerAlert('error', 'Malformed word list JSON format. Ensure root structure is an Array.');
        }
      } catch (err) {
        triggerAlert('error', 'JSON decoder failed parsing uploaded bundle.');
      }
    };
    fileReader.readAsText(targetFile);
  };

  // Compute category distributions
  const categoryCounts = words.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Filter lists
  const filteredWords = words.filter(w => {
    const textMatch = w.word.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      (w.description && w.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const categoryMatch = categoryFilter === 'All' || w.category === categoryFilter;
    return textMatch && categoryMatch;
  });

  return (
    <div id="admin-panel-widget-root" className="flex flex-col gap-6 max-w-6xl mx-auto px-2 md:px-4">
      
      {/* Admin Safety header */}
      <div className="bg-slate-900 text-white p-5 rounded-3xl shadow-xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="p-3 bg-red-500/20 text-red-400 rounded-2xl">
            <ShieldCheck className="w-7 h-7" />
          </span>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-red-400 uppercase tracking-widest font-mono">Operations Command</span>
            <h2 className="text-xl font-black tracking-wide">Scribble Workspace Administry</h2>
            <p className="text-xs text-slate-400">Manage definitions databases, list distributions, run diagnostics, and seed custom words.</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="export-words-btn"
            onClick={handleExportJSON}
            title="Export catalog list to local user file"
            className="py-2 px-3 bg-slate-800 hover:bg-slate-750 text-white rounded-xl text-xs font-semibold border border-slate-700 flex items-center gap-1 transition-colors"
          >
            <ArrowDownToLine className="w-4 h-4" />
            Export Catalog
          </button>
          
          <label className="py-2 px-3 bg-slate-800 hover:bg-slate-750 text-white rounded-xl text-xs font-semibold border border-slate-700 flex items-center gap-1 cursor-pointer transition-colors">
            <ArrowUpToLine className="w-4 h-4" />
            Import Lists
            <input
              id="import-words-uploader"
              type="file"
              accept=".json"
              onChange={handleImportJSON}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {alertInfo && (
        <div className={`p-4 rounded-2xl flex items-center gap-2.5 shadow border text-xs leading-relaxed transition-all ${
          alertInfo.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border-emerald-150 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40' 
            : 'bg-red-50 text-red-800 border-red-150 dark:bg-red-955/20 dark:text-red-400 dark:border-red-900/40'
        }`}>
          {alertInfo.type === 'success' ? <Check className="w-4 h-4 flex-shrink-0" /> : <AlertTriangle className="w-4 h-4 flex-shrink-0" />}
          <span>{alertInfo.text}</span>
        </div>
      )}

      {/* Grid: Diagnostics vs Insertion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* L: Metrics distribution dashboard (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          
          <div className="bg-white dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md">
            <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider mb-3 flex items-center gap-1.5">
              <BarChart4 className="w-4 h-4 text-indigo-500" />
              Category distribution
            </h3>
            
            <div className="flex flex-col gap-2.5">
              {Object.entries(categoryCounts).map(([cat, count]) => (
                <div key={cat} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-300">{cat}</span>
                    <span className="font-mono text-slate-500 font-bold">{count} items</span>
                  </div>
                  {/* Linear percentage strip */}
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-850 rounded-full overflow-hidden">
                    <div 
                      style={{ width: `${((count as number) / words.length) * 100}%` }}
                      className="bg-indigo-600 h-full rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md flex flex-col gap-3">
            <h4 className="text-xs font-black uppercase text-slate-450 flex items-center gap-1">
              <Database className="w-4 h-4 text-rose-500" />
              System Diagnostics
            </h4>
            
            <div className="space-y-2 text-xs">
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-900 pb-1.5">
                <span className="text-slate-500">Local DB Status:</span>
                <span className="font-bold text-emerald-500">Connected</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-900 pb-1.5">
                <span className="text-slate-500">Total Word Definition records:</span>
                <span className="font-bold font-mono text-slate-800 dark:text-slate-200">{words.length} items</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-900 pb-1.5">
                <span className="text-slate-500">Interactive custom entries:</span>
                <span className="font-bold font-mono text-indigo-600">{words.filter(w => w.id.startsWith('custom_')).length} items</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Admin SDK Access level:</span>
                <span className="font-bold uppercase text-[10px] bg-red-100 text-red-700 px-1.5 rounded">Root Master</span>
              </div>
            </div>
          </div>

        </div>

        {/* R: Dynamic insertions and list manager (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          
          {/* Form Create */}
          <div className="bg-white dark:bg-slate-950 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3.5 flex items-center gap-1.5">
              <Plus className="w-5 h-5 text-indigo-600" />
              Insert Custom Definition Item
            </h3>

            <form onSubmit={handleAddWord} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Secret Word Name</label>
                  <input
                    id="new-word-name"
                    type="text"
                    required
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    placeholder="e.g. Platypus"
                    className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl p-2 text-xs focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Target Category</label>
                  <select
                    id="new-word-cat"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl p-2 text-xs focus:outline-none"
                  >
                    <option value="Animals">Animals</option>
                    <option value="Nature">Nature</option>
                    <option value="Kitchen">Kitchen</option>
                    <option value="Office">Office</option>
                    <option value="School">School</option>
                    <option value="Food">Food</option>
                    <option value="Vehicles">Vehicles</option>
                    <option value="Sports">Sports</option>
                    <option value="Technology">Technology</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Difficulty Rank</label>
                  <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-1 justify-around">
                    {(['easy', 'medium', 'hard'] as const).map(d => (
                      <button
                        key={d}
                        id={`diff-btn-${d}`}
                        type="button"
                        onClick={() => setNewDifficulty(d)}
                        className={`py-1 px-2.5 rounded-lg text-[10px] font-bold uppercase transition-transform ${
                          newDifficulty === d 
                            ? 'bg-indigo-600 text-white font-black hover:scale-105' 
                            : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Word Hint / Description Description</label>
                <input
                  id="new-word-desc"
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="e.g. Semiaquatic duck-billed marsupial from Australian streams"
                  className="border border-slate-202 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl p-2 text-xs focus:outline-none"
                />
              </div>

              <button
                id="submit-word-item"
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-95"
              >
                Save Word to Database
              </button>
            </form>
          </div>

          {/* Words Management List panel */}
          <div className="bg-white dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-md">
            
            {/* Searching Filters Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-100 dark:border-slate-900">
              <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  id="search-lexicon"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search catalog word or definition..."
                  className="bg-transparent text-xs text-slate-800 dark:text-slate-200 focus:outline-none w-full"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <Filter className="w-4 h-4 text-slate-400" />
                <select
                  id="search-filter-cat"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as any)}
                  className="text-xs bg-slate-50 dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded dark:text-slate-200 p-1 focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  <option value="Animals">Animals</option>
                  <option value="Nature">Nature</option>
                  <option value="Kitchen">Kitchen</option>
                  <option value="Office">Office</option>
                  <option value="School">School</option>
                  <option value="Food">Food</option>
                  <option value="Vehicles">Vehicles</option>
                  <option value="Sports">Sports</option>
                  <option value="Technology">Technology</option>
                </select>
              </div>
            </div>

            {/* List Row items */}
            <div className="flex flex-col gap-2 max-h-[350px] overflow-y-auto">
              {filteredWords.length === 0 ? (
                <div className="text-center p-8 text-slate-400 text-xs">
                  No matching dictionary items found. Create some!
                </div>
              ) : (
                filteredWords.map((w) => {
                  const isCustom = w.id.startsWith('custom_');
                  return (
                    <div 
                      key={w.id}
                      id={`lexicon-row-${w.id}`}
                      className="p-2 border border-slate-100 dark:border-slate-900 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900/40 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className={`text-[9px] uppercase font-bold py-0.5 px-1.5 rounded ${
                          w.difficulty === 'hard' 
                            ? 'bg-rose-100 text-rose-700' 
                            : w.difficulty === 'medium' 
                            ? 'bg-yellow-100 text-yellow-700' 
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {w.difficulty}
                        </span>

                        <div className="truncate flex flex-col gap-0.5">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {w.word}
                          </span>
                          {w.description && (
                            <span className="text-[10px] text-slate-500 truncate max-w-[280px]">
                              {w.description}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="text-[10px] font-bold text-indigo-500 py-0.5 px-1.5 bg-indigo-50 dark:bg-indigo-950/20 rounded-md">
                          {w.category}
                        </span>
                        
                        {isCustom ? (
                          <button
                            id={`del-word-btn-${w.id}`}
                            onClick={() => handleDeleteWord(w.id, w.word)}
                            className="p-1 text-red-500 hover:bg-rose-50 dark:hover:bg-rose-955/20 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-[9px] text-slate-400 font-mono font-bold py-0.5 px-1 border border-slate-100 rounded">
                            Core
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
