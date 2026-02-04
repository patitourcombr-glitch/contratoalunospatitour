
import React, { useState } from 'react';
import { UserRole } from '../types';
import { Lock } from 'lucide-react';

interface LoginProps {
  onLogin: (role: UserRole) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '1306') {
      onLogin(UserRole.ADMIN);
    } else if (password === '0711') {
      onLogin(UserRole.STAFF);
    } else {
      setError('Senha incorreta. Tente novamente.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden">
        <div className="bg-[#134a22] p-8 flex flex-col items-center">
          <img 
            src="https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png" 
            alt="Patitour" 
            className="h-20 mb-4 invert brightness-0"
          />
          <h1 className="text-white text-2xl font-bold">Gestão Patitour</h1>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8">
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-semibold mb-2">Digite sua senha de acesso</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                <Lock size={18} />
              </span>
              <input 
                type="password"
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#134a22] transition-all"
                placeholder="••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
              />
            </div>
            {error && <p className="mt-2 text-red-500 text-xs italic">{error}</p>}
          </div>
          
          <button 
            type="submit"
            className="w-full bg-[#134a22] hover:bg-[#0d3318] text-white font-bold py-3 px-4 rounded-xl transition-colors shadow-lg shadow-green-900/20"
          >
            ENTRAR NO SISTEMA
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
