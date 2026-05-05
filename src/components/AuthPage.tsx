import { motion } from 'motion/react';
import { signInWithGoogle } from '../lib/firebase';
import { LogIn, Sparkles } from 'lucide-react';

export const AuthPage = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-slate-50 text-slate-900 font-sans">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full text-center space-y-8 p-12 bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200"
      >
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg transform -rotate-3">
            <Sparkles className="text-white w-6 h-6" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">ApexTask</h1>
          <p className="text-slate-500 text-sm">
            Professional task management for focused teams.
          </p>
        </div>

        <div className="space-y-6">
          <button
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-3 bg-blue-600 active:scale-95 transition-all text-white py-3 rounded-lg font-semibold hover:bg-blue-700 shadow-md shadow-blue-200"
          >
            <LogIn size={20} />
            Sign in with Google
          </button>
        </div>

        <footer className="pt-8 text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
          Engineered for Excellence • 2026
        </footer>
      </motion.div>
    </div>
  );
};
