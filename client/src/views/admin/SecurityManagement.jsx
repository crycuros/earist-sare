import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  Lock,
  ShieldCheck,
  Key,
  Users,
  CheckCircle2,
  AlertTriangle,
  Server,
  FileCheck
} from 'lucide-react';

export default function SecurityManagement() {
  const [securityData, setSecurityData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadSecurity() {
      try {
        const res = await api.get('/admin/security/stats');
        setSecurityData(res);
      } catch (err) {
        setError(err.message || 'Failed to load security statistics.');
      } finally {
        setLoading(false);
      }
    }
    loadSecurity();
  }, []);

  if (loading) {
    return (
      <div className="py-12 text-center text-xs text-slate-500">
        Conducting security audit scan...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div className="text-[11px] font-mono text-brand-800 uppercase tracking-wider font-bold">
          Module 05 • Administration Suite
        </div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Security & Access Management</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Role-based access enforcement, authentication safeguards, SQL injection mitigations, and credential audits.
        </p>
      </div>

      {/* Security Checklist Cards */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <h2 className="text-sm font-bold text-slate-900">SYSAD Security Control Verification</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {securityData?.securityChecklist?.map((item, idx) => (
            <div key={idx} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">{item.name}</span>
                <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> {item.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Two Column: Active Admin Accounts & Telemetry */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Active Admins */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <Key className="w-4 h-4 text-brand-700" />
            <h3 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
              Privileged Administrator Accounts ({securityData?.activeAdmins?.length || 0})
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {securityData?.activeAdmins?.map((adm) => (
              <div key={adm.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-900">{adm.full_name}</div>
                  <div className="text-[11px] text-slate-500 font-mono">{adm.email}</div>
                </div>
                <span className="text-[10px] font-mono font-bold bg-gold-100 text-brand-900 px-2 py-0.5 rounded">
                  ROLE: ADMIN
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Auth Metrics */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <Lock className="w-4 h-4 text-brand-700" />
            <h3 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
              24-Hour Authentication Telemetry
            </h3>
          </div>
          
          <div className="space-y-3 pt-2 text-xs">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-600 font-medium">Successful User Logins</span>
              <span className="font-bold font-mono text-slate-900">{securityData?.recentLogins || 0}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-600 font-medium">Resources Submitted</span>
              <span className="font-bold font-mono text-slate-900">{securityData?.recentUploads || 0}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-600 font-medium">Deactivated Accounts</span>
              <span className="font-bold font-mono text-rose-600">{securityData?.deactivatedUsers || 0}</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
