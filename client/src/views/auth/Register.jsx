import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserPlus, AlertCircle } from 'lucide-react';

const courses = [
  'BS Information Technology',
  'BS Computer Science',
  'BS Computer Engineering',
  'BS Electrical Engineering',
  'BS Mechanical Engineering',
  'BS Civil Engineering',
  'BS Business Administration',
  'BS Hospitality Management',
  'General Education'
];

export default function Register({ setCurrentView }) {
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    student_id: '',
    first_name: '',
    middle_name: '',
    surname: '',
    email: '',
    password: '',
    course_department: 'BS Information Technology',
    year_level: 1
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(formData);
      setCurrentView('student-dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-xl">
      {/* Transparent Glassmorphic Card Container */}
      <div className="w-full bg-slate-950/45 backdrop-blur-md rounded-2xl border border-white/20 shadow-2xl overflow-hidden">
        
        {/* Transparent Institutional Header Banner */}
        <div className="bg-brand-950/50 p-6 text-white text-center border-b border-gold-500/50 backdrop-blur-sm">
          <div className="flex justify-center mb-3">
            <img
              src="/earist-logo.png"
              alt="EARIST Official Seal"
              className="w-20 h-20 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
            />
          </div>
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-gold-400 drop-shadow">
            Eulogio "Amang" Rodriguez
          </div>
          <h1 className="text-base font-black uppercase tracking-tight text-white leading-tight mt-0.5 font-heading drop-shadow">
            Institute of Science and Technology
          </h1>
        </div>

        {/* Transparent Form Body */}
        <div className="p-7 space-y-5 bg-black/20 text-white">
          <div className="text-center">
            <h2 className="text-lg font-black text-white tracking-tight font-heading uppercase drop-shadow">
              Create Student Account
            </h2>
            <p className="text-xs text-slate-200 mt-0.5 font-medium drop-shadow">
              Join the EARIST Academic Resource Exchange platform
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-950/80 border border-rose-500/60 flex items-start space-x-2 text-rose-200 text-xs font-medium backdrop-blur-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Student ID and Email Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-100 mb-1.5 uppercase tracking-wider font-heading drop-shadow">
                  Student ID Number <span className="text-gold-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.student_id}
                  onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                  placeholder="e.g. 2023-01992"
                  className="w-full px-3.5 py-2.5 bg-black/40 border border-white/25 rounded-lg text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-400 focus:bg-black/60 font-medium transition-all shadow-inner font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-100 mb-1.5 uppercase tracking-wider font-heading drop-shadow">
                  EARIST Email Address <span className="text-gold-400">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="juan.delacruz@earist.edu.ph"
                  className="w-full px-3.5 py-2.5 bg-black/40 border border-white/25 rounded-lg text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-400 focus:bg-black/60 font-medium transition-all shadow-inner"
                />
              </div>
            </div>

            {/* Full Name Fields: First Name, Middle Name, Surname */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-gold-300 font-heading">
                Student Full Name
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-200 mb-1">
                    First Name <span className="text-gold-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    placeholder="e.g. Juan"
                    className="w-full px-3 py-2 bg-black/40 border border-white/25 rounded-lg text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-400 focus:bg-black/60 font-medium transition-all shadow-inner"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-200 mb-1">
                    Middle Name <span className="text-slate-400 font-normal text-[10px]">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formData.middle_name}
                    onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
                    placeholder="e.g. Ramos"
                    className="w-full px-3 py-2 bg-black/40 border border-white/25 rounded-lg text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-400 focus:bg-black/60 font-medium transition-all shadow-inner"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-200 mb-1">
                    Surname <span className="text-gold-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.surname}
                    onChange={(e) => setFormData({ ...formData, surname: e.target.value })}
                    placeholder="e.g. Dela Cruz"
                    className="w-full px-3 py-2 bg-black/40 border border-white/25 rounded-lg text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-400 focus:bg-black/60 font-medium transition-all shadow-inner"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-100 mb-1.5 uppercase tracking-wider font-heading drop-shadow">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-2.5 bg-black/40 border border-white/25 rounded-lg text-xs text-white placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-400 focus:bg-black/60 font-medium transition-all shadow-inner"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-100 mb-1.5 uppercase tracking-wider font-heading drop-shadow">
                  Degree Program
                </label>
                <select
                  value={formData.course_department}
                  onChange={(e) => setFormData({ ...formData, course_department: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-black/50 border border-white/25 rounded-lg text-xs text-white focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-400 font-medium"
                >
                  {courses.map(c => (
                    <option key={c} value={c} className="bg-slate-900 text-white">{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-100 mb-1.5 uppercase tracking-wider font-heading drop-shadow">
                  Year Level
                </label>
                <select
                  value={formData.year_level}
                  onChange={(e) => setFormData({ ...formData, year_level: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-black/50 border border-white/25 rounded-lg text-xs text-white focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-400 font-medium"
                >
                  <option value="1" className="bg-slate-900 text-white">1st Year</option>
                  <option value="2" className="bg-slate-900 text-white">2nd Year</option>
                  <option value="3" className="bg-slate-900 text-white">3rd Year</option>
                  <option value="4" className="bg-slate-900 text-white">4th Year</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg text-xs font-bold text-white bg-brand-700/90 hover:bg-brand-700 border border-gold-400/80 focus:outline-none focus:ring-2 focus:ring-gold-400 disabled:opacity-50 transition-all uppercase tracking-wide shadow-lg font-heading mt-2"
            >
              <UserPlus className="w-4 h-4 text-gold-300" />
              <span>{loading ? 'Registering...' : 'Complete Registration'}</span>
            </button>
          </form>

          <div className="text-center pt-3 border-t border-white/10 text-xs text-slate-200 font-medium">
            Already have an account?{' '}
            <button
              onClick={() => setCurrentView('login')}
              className="font-bold text-gold-400 hover:text-gold-300 underline font-heading ml-1"
            >
              Sign In here
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
