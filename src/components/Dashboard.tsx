import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db, auth, logout, OperationType, handleFirestoreError } from '../lib/firebase';
import { Task, Reminder, AIInsight } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  CheckCircle2, 
  Circle, 
  Bell, 
  Calendar, 
  LogOut, 
  Sparkles,
  Search,
  Trash2,
  Clock,
  ChevronRight,
  LayoutGrid
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { getSmartInsights } from '../services/gemini';

interface DashboardProps {
  user: User;
}

export const Dashboard = ({ user }: DashboardProps) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [activeTab, setActiveTab] = useState<'tasks' | 'reminders' | 'insights'>('tasks');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newItemTitle, setNewItemTitle] = useState('');
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);

  // Real-time Tasks
  useEffect(() => {
    const q = query(
      collection(db, 'tasks'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    return onSnapshot(q, (snapshot) => {
      setTasks(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Task)));
    }, (err) => handleFirestoreError(err, OperationType.GET, 'tasks'));
  }, [user.uid]);

  // Real-time Reminders
  useEffect(() => {
    const q = query(
      collection(db, 'reminders'),
      where('userId', '==', user.uid),
      orderBy('reminderTime', 'asc')
    );
    return onSnapshot(q, (snapshot) => {
      setReminders(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Reminder)));
    }, (err) => handleFirestoreError(err, OperationType.GET, 'reminders'));
  }, [user.uid]);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim()) return;

    try {
      await addDoc(collection(db, 'tasks'), {
        title: newItemTitle,
        completed: false,
        priority: 'medium',
        userId: user.uid,
        createdAt: serverTimestamp(),
      });
      setNewItemTitle('');
      setIsModalOpen(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'tasks');
    }
  };

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim()) return;

    try {
      await addDoc(collection(db, 'reminders'), {
        title: newItemTitle,
        reminderTime: Timestamp.fromDate(new Date(Date.now() + 3600000)), // Default 1hr ahead
        userId: user.uid,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setNewItemTitle('');
      setIsModalOpen(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'reminders');
    }
  };

  const toggleTask = async (task: Task) => {
    try {
      await updateDoc(doc(db, 'tasks', task.id), {
        completed: !task.completed,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tasks/${task.id}`);
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'tasks', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `tasks/${id}`);
    }
  };

  const deleteReminder = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'reminders', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `reminders/${id}`);
    }
  };

  const generateInsights = async () => {
    setIsGeneratingInsights(true);
    const newInsights = await getSmartInsights(tasks, reminders);
    setInsights(newInsights.map((ins: any, i: number) => ({
      id: `ai-${i}`,
      ...ins,
      createdAt: Timestamp.now()
    })));
    setIsGeneratingInsights(false);
    setActiveTab('insights');
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      {/* Top Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center">
            <Sparkles className="text-white w-4 h-4" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">ApexTask</span>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="relative group hidden md:block">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Quick search..." 
              className="pl-10 pr-4 py-2 bg-slate-100 border-none rounded-lg text-sm w-64 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
            />
          </div>
          
          <div className="flex items-center gap-3 pl-6 border-l border-slate-200">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-slate-800 leading-none">{user.displayName || 'User'}</p>
              <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider mt-1">Pro Account</p>
            </div>
            <img 
              src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
              alt="Avatar" 
              className="w-9 h-9 rounded-full border border-slate-200"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </header>

      <div className="flex grow overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-slate-200 p-6 flex flex-col gap-8 shrink-0">
          <nav className="flex flex-col gap-1">
            {[
              { id: 'tasks', label: 'Dashboard', icon: LayoutGrid },
              { id: 'reminders', label: 'Reminders', icon: Bell },
              { id: 'insights', label: 'AI Strategy', icon: Sparkles },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                  activeTab === tab.id 
                    ? "bg-blue-50 text-blue-700 shadow-sm" 
                    : "text-slate-600 hover:bg-slate-50"
                )}
              >
                <tab.icon size={18} />
                {tab.label}
                {tab.id === 'tasks' && tasks.filter(t => !t.completed).length > 0 && (
                  <span className="ml-auto bg-blue-100 text-blue-700 text-[10px] font-bold px-1.5 py-0.5 rounded">
                    {tasks.filter(t => !t.completed).length}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div>
            <h3 className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Insights</h3>
            <div className="space-y-1">
              <button 
                onClick={generateInsights}
                className="w-full flex items-center gap-3 px-3 py-2 text-slate-600 hover:bg-slate-50 rounded-lg text-sm transition-colors"
                disabled={isGeneratingInsights}
              >
                <div className={cn("w-2 h-2 rounded-full", isGeneratingInsights ? "bg-blue-400 animate-ping" : "bg-blue-600")}></div>
                Generate Analysis
              </button>
            </div>
          </div>

          <div className="mt-auto p-4 bg-slate-900 rounded-xl text-white shadow-lg shadow-slate-200">
            <p className="text-[10px] font-bold opacity-60 uppercase tracking-widest mb-1">Productivity</p>
            <p className="text-sm font-bold mb-3">{tasks.length > 0 ? Math.round((tasks.filter(t => t.completed).length / tasks.length) * 100) : 0}% Task Completion</p>
            <div className="w-full h-1.5 bg-slate-700 rounded-full mb-4 overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${tasks.length > 0 ? (tasks.filter(t => t.completed).length / tasks.length) * 100 : 0}%` }}
                className="h-full bg-blue-500 rounded-full" 
              />
            </div>
            <button 
              onClick={logout}
              className="w-full py-2 bg-white text-slate-900 text-xs font-bold rounded-lg hover:bg-slate-100 transition-all flex items-center justify-center gap-2"
            >
              <LogOut size={14} /> Log Out
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="grow p-8 flex flex-col gap-8 overflow-hidden">
          <div className="flex items-center justify-between shrink-0">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                {activeTab === 'tasks' ? 'Daily Tasks' : 
                 activeTab === 'reminders' ? 'Operational Reminders' : 'Refined Insights'}
              </h1>
              <p className="text-sm font-medium text-slate-500 mt-1">{format(new Date(), 'EEEE, MMMM do, yyyy')}</p>
            </div>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-md shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95 flex items-center gap-2"
            >
              <Plus size={18} />
              Create New {activeTab === 'reminders' ? 'Reminder' : 'Task'}
            </button>
          </div>

          <div className="grow overflow-y-auto pr-2 custom-scrollbar">
            <div className="max-w-5xl mx-auto">
              <AnimatePresence mode="popLayout">
                {activeTab === 'tasks' && (
                  <div key="tasks-grid" className="grid grid-cols-1 gap-3">
                    {tasks.length === 0 && (
                      <div className="text-center py-20 bg-white rounded-xl border border-slate-200 border-dashed">
                        <LayoutGrid className="mx-auto w-10 h-10 text-slate-200 mb-2" />
                        <p className="text-sm font-medium text-slate-400 uppercase tracking-widest">No Active Tasks</p>
                      </div>
                    )}
                    {tasks.map(task => (
                      <motion.div
                        layout
                        key={task.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        className={cn(
                          "bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4 shadow-sm hover:border-blue-300 transition-all group",
                          task.completed && "bg-slate-50/50 grayscale-[0.3]"
                        )}
                      >
                        <input 
                          type="checkbox" 
                          checked={task.completed}
                          onChange={() => toggleTask(task)}
                          className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                        <div className="grow">
                          <h4 className={cn(
                            "text-sm font-semibold text-slate-800 transition-all",
                            task.completed && "line-through text-slate-400"
                          )}>
                            {task.title}
                          </h4>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            {task.createdAt ? `Added ${format(task.createdAt.toDate(), 'p')}` : 'Just added'}
                          </p>
                        </div>
                        <span className={cn(
                          "px-2 py-1 text-[10px] font-bold uppercase rounded",
                          task.priority === 'high' ? "bg-red-100 text-red-600" :
                          task.priority === 'medium' ? "bg-blue-100 text-blue-600" :
                          "bg-slate-100 text-slate-500"
                        )}>
                          {task.priority}
                        </span>
                        <button 
                          onClick={() => deleteTask(task.id)}
                          className="p-2 opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                )}

                {activeTab === 'reminders' && (
                  <div key="reminders-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {reminders.length === 0 && (
                      <div className="col-span-full text-center py-20 bg-white rounded-xl border border-slate-200 border-dashed">
                        <Bell className="mx-auto w-10 h-10 text-slate-200 mb-2" />
                        <p className="text-sm font-medium text-slate-400 uppercase tracking-widest">No Upcoming Reminders</p>
                      </div>
                    )}
                    {reminders.map(reminder => (
                      <motion.div
                        layout
                        key={reminder.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-start gap-4 hover:border-blue-300 transition-all border-l-4 border-l-blue-500 group"
                      >
                        <div className="shrink-0 text-xl">🔔</div>
                        <div className="grow">
                          <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mb-1">
                            {format(reminder.reminderTime.toDate(), 'ccc, MMM d @ p')}
                          </p>
                          <h4 className="text-sm font-bold text-slate-800">{reminder.title}</h4>
                        </div>
                        <button 
                          onClick={() => deleteReminder(reminder.id)}
                          className="p-2 opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                )}

                {activeTab === 'insights' && (
                  <div key="insights-grid" className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {insights.map((insight, i) => (
                      <motion.div
                        key={insight.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-4 hover:shadow-md transition-all h-full"
                      >
                        <div className={cn(
                          "w-10 h-10 rounded-lg flex items-center justify-center text-lg",
                          insight.type === 'scheduling' ? "bg-purple-100" :
                          insight.type === 'wellness' ? "bg-emerald-100" :
                          "bg-blue-100"
                        )}>
                          {insight.type === 'scheduling' ? '📅' : insight.type === 'wellness' ? '🌿' : '📈'}
                        </div>
                        <p className="text-sm font-medium text-slate-700 leading-relaxed italic grow">
                          "{insight.content}"
                        </p>
                        <div className="pt-4 border-t border-slate-100 mt-2">
                          <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                            System Insight • {insight.type}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </main>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-[2px]">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-md rounded-xl p-8 shadow-2xl border border-slate-200"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">Create {activeTab === 'reminders' ? 'Reminder' : 'Task'}</h3>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                  <LayoutGrid size={20} />
                </button>
              </div>

              <form onSubmit={activeTab === 'reminders' ? addReminder : addTask} className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1.5 block px-1">Entry Title</label>
                  <input
                    autoFocus
                    type="text"
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    placeholder="Enter details..."
                    className="w-full bg-slate-100 border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-all placeholder:text-slate-400"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-4 py-2.5 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-md shadow-blue-200 hover:bg-blue-700 transition-all"
                  >
                    Confirm Entry
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
      `}</style>
    </div>
  );
};
