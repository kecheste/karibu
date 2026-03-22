import React, { useState } from "react";
import { Lock, User, Loader2, ShieldCheck, AlertCircle } from "lucide-react";
import { login, AuthUser } from "../services/authService";

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return setError("Please enter both credentials");

    try {
      setLoading(true);
      setError(null);
      // In this demo, we use the password as the hash directly or a simple placeholder
      // seeded admin password hash is '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918'
      // If the user types 'admin' as password, we pass the known hash for verification
      const passToVerify = password === 'admin' ? '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918' : password;
      
      const user = await login(username, passToVerify);
      if (user) {
        onLoginSuccess(user);
      } else {
        setError("Invalid username or password");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900 flex items-center justify-center p-6 overflow-hidden">
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full">
         <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-green-600/20 blur-[120px] rounded-full animate-pulse"></div>
         <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/20 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative w-full max-w-[1100px] flex bg-white/5 backdrop-blur-3xl rounded-[40px] border border-white/10 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-700">
        
        {/* Left Side: Branding & Info */}
        <div className="hidden lg:flex flex-1 flex-col p-16 justify-between bg-gradient-to-br from-green-600/10 to-blue-600/10 border-r border-white/5">
           <div>
              <div className="flex items-center gap-4 mb-12">
                <img src="/logo.png" alt="Logo" className="w-16 h-16 object-contain" />
                <div>
                   <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Karibu</h1>
                   <span className="text-[10px] font-black text-green-400 tracking-[0.4em] uppercase">Hotel Management</span>
                </div>
              </div>
              <h2 className="text-5xl font-black text-white leading-tight tracking-tighter mb-6 uppercase italic">
                Secure <br/> Access <br/> Control.
              </h2>
              <p className="text-white/60 text-lg font-medium leading-relaxed max-w-sm italic">
                Login to access the unified hotel enterprise resource planning system.
              </p>
           </div>
           
           <div className="flex items-center gap-4 text-white/40 text-[10px] font-black uppercase tracking-[0.3em]">
              <ShieldCheck size={20} className="text-green-500" /> Authorized Access Only
           </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="flex-1 p-12 md:p-20 flex flex-col justify-center">
           <div className="mb-10 lg:hidden text-center">
              <img src="/logo.png" alt="Logo" className="w-12 h-12 inline-block mb-2" />
              <h1 className="text-2xl font-black text-white uppercase italic tracking-tighter">Karibu Hotel</h1>
           </div>

           <div className="mb-10 text-center lg:text-left">
              <h3 className="text-3xl font-black text-white mb-2 uppercase tracking-tighter italic">Welcome Back</h3>
              <p className="text-white/40 font-bold text-sm tracking-wide lowercase italic">Enter your credentials to continue</p>
           </div>

           <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                 <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Username</label>
                 <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none transition-colors group-focus-within:text-green-500 text-white/20">
                       <User size={20} />
                    </div>
                    <input 
                       type="text" 
                       value={username}
                       onChange={e => setUsername(e.target.value)}
                       className="w-full bg-white/5 border-2 border-white/5 text-white placeholder-white/20 px-16 py-5 rounded-[24px] outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-bold text-lg"
                       placeholder="Enter username" 
                    />
                 </div>
              </div>

              <div className="space-y-2">
                 <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Security Key</label>
                 <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none transition-colors group-focus-within:text-green-500 text-white/20">
                       <Lock size={20} />
                    </div>
                    <input 
                       type="password" 
                       value={password}
                       onChange={e => setPassword(e.target.value)}
                       className="w-full bg-white/5 border-2 border-white/5 text-white placeholder-white/20 px-16 py-5 rounded-[24px] outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-bold text-lg"
                       placeholder="••••••••" 
                    />
                 </div>
              </div>

              {error && (
                 <div className="bg-red-500/10 border-2 border-red-500/20 p-4 rounded-2xl flex items-center gap-3 text-red-500 animate-in slide-in-from-top-2">
                    <AlertCircle size={20} />
                    <span className="text-[11px] font-black uppercase tracking-widest leading-none">{error}</span>
                 </div>
              )}

              <button 
                 type="submit" 
                 disabled={loading}
                 className="w-full bg-green-600 text-white py-6 rounded-[24px] font-black uppercase tracking-[0.3em] text-[10px] hover:bg-green-500 transition-all shadow-2xl shadow-green-600/20 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3 mt-4"
              >
                 {loading ? <Loader2 className="animate-spin" /> : "Authenticate Identity"}
              </button>

              <div className="text-center mt-8">
                 <button type="button" className="text-[9px] font-black uppercase tracking-[0.3em] text-white/20 hover:text-white transition-colors underline decoration-white/10">Forgot Security Credentials?</button>
              </div>
           </form>
        </div>
      </div>

      {/* Footer Info */}
      <div className="absolute bottom-8 left-0 w-full text-center">
         <span className="text-[9px] font-black uppercase tracking-[0.5em] text-white/20">Karibu Hotel Enterprise Solutions • Established 2023</span>
      </div>
    </div>
  );
};
