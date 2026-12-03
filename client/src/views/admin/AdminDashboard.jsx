import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { DashboardSkeleton } from '../../components/Skeleton';
import {
  Users,
  CheckSquare,
  Database,
  Activity,
  Lock,
  Archive,
  HardDrive,
  Layers,
  ArrowRight,
  AlertTriangle,
  Download,
  ShieldCheck,
  TrendingUp
} from 'lucide-react';

export default function AdminDashboard({ setCurrentView }) {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadMetrics() {
      try {
        const res = await api.get('/admin/monitoring/metrics');
        setMetrics(res);
      } catch (err) {
        setError(err.message || 'Failed to load system metrics.');
      } finally {
        setLoading(false);
      }
    }
    loadMetrics();
  }, []);

  const adminModules = [
    { id: 'admin-users', title: '01 User Management', desc: 'Manage student accounts, role permissions, and active statuses.', icon: Users, stat: `${metrics?.totalStudents || 0} Students` },
    { id: 'admin-moderation', title: '02 Resource Moderation', desc: 'Vetting and approving uploaded notes, reviewers, and study guides.', icon: CheckSquare, stat: `${metrics?.pendingResources || 0} Pending`, alert: (metrics?.pendingResources || 0) > 0 },
    { id: 'admin-database', title: '03 Database Management', desc: 'Securely inspect schema definitions and records across all relational tables.', icon: Database, stat: '10 Tables' },
    { id: 'admin-monitoring', title: '04 System Monitoring', desc: 'Track real-time platform transactions, download velocity, and activity logs.', icon: Activity, stat: `${metrics?.totalDownloads || 0} Downloads` },
    { id: 'admin-security', title: '05 Security Management', desc: 'Authentication safeguards, password policies, and access controls.', icon: Lock, stat: 'Enforced' },
    { id: 'admin-backups', title: '06 Backup & Recovery', desc: 'Automated database snapshots and encrypted ZIP archive restoration.', icon: Archive, stat: 'Operational' },
    { id: 'admin-storage', title: '07 Storage Management', desc: 'Monitor local server disk usage, file types, and document quotas.', icon: HardDrive, stat: `${metrics?.totalResources || 0} Files` },
    { id: 'admin-content', title: '08 Content Management', desc: 'Curriculum subjects, category taxonomies, and system announcements.', icon: Layers, stat: 'Configured' },
  ];

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      
      {/* EARIST Red Admin Header Banner with Gold Trim */}
      <div className="bg-brand-700 border-b-4 border-gold-500 text-white rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono text-gold-300 uppercase tracking-wider flex items-center space-x-1.5 font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
            <span>EARIST CCS • System Administration Suite</span>
          </div>
          <h1 className="text-xl font-black mt-1 uppercase tracking-tight">Executive Management Console</h1>
          <p className="text-xs text-red-100 mt-1 max-w-xl leading-relaxed">
            Centralized control plane for the Student Academic Resource Exchange. Manage student accounts, moderate reviewers, inspect database integrity, and enforce security policies.
          </p>
        </div>

        {metrics?.pendingResources > 0 && (
          <button
            onClick={() => setCurrentView('admin-moderation')}
            className="flex items-center space-x-2 px-4 py-2 bg-gold-400 hover:bg-gold-300 text-brand-950 font-black text-xs rounded-lg transition-all shadow-md self-start md:self-auto uppercase tracking-wide"
          >
            <AlertTriangle className="w-4 h-4 text-brand-900" />
            <span>{metrics.pendingResources} Pending Approval</span>
          </button>
        )}
      </div>

      {/* 8 System Administration Modules Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-900 font-mono flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-brand-700"></span>
            <span>Operational Administration Modules</span>
          </h2>
          <span className="text-[10px] text-slate-500 font-mono font-bold bg-slate-200 px-2 py-0.5 rounded">
            Modules 01 - 08
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {adminModules.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.id}
                onClick={() => setCurrentView(m.id)}
                className={`bg-white border rounded-xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group ${
                  m.alert ? 'border-amber-400 ring-2 ring-amber-200 bg-amber-50/20' : 'border-slate-200 hover:border-brand-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-8 h-8 rounded-lg bg-red-50 group-hover:bg-brand-700 text-brand-700 group-hover:text-gold-300 flex items-center justify-center transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                      m.alert ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {m.stat}
                    </span>
                  </div>

                  <h3 className="text-xs font-bold text-slate-900 group-hover:text-brand-700 transition-colors uppercase tracking-tight">
                    {m.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    {m.desc}
                  </p>
                </div>

                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500 group-hover:text-brand-700">
                  <span>Open Module</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Real-Time Platform Activity & Top Downloads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Audit / Activity Logs */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-brand-700" />
              <h3 className="text-xs font-black text-brand-900 uppercase font-mono tracking-wider">
                Live System Audit Trail
              </h3>
            </div>
            <button
              onClick={() => setCurrentView('admin-monitoring')}
              className="text-xs font-bold text-brand-700 hover:underline"
            >
              Full Log
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {metrics?.recentActivities && metrics.recentActivities.length > 0 ? (
              metrics.recentActivities.map((act) => (
                <div key={act.id} className="py-2.5 flex items-start justify-between text-xs">
                  <div className="min-w-0 pr-2">
                    <div className="font-semibold text-slate-900">
                      <span className="font-mono text-[9px] bg-red-50 text-brand-800 border border-brand-200 px-1 py-0.2 rounded mr-1.5 font-bold">
                        {act.action}
                      </span>
                      {act.full_name || 'System'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">{act.details}</div>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono flex-shrink-0 text-right">
                    {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">No recent activity logs.</div>
            )}
          </div>
        </div>

        {/* Top Downloaded Resources */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-gold-600" />
              <h3 className="text-xs font-black text-brand-900 uppercase font-mono tracking-wider">
                Most Downloaded Academic Assets
              </h3>
            </div>
            <button
              onClick={() => setCurrentView('admin-moderation')}
              className="text-xs font-bold text-brand-700 hover:underline"
            >
              All Assets
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {metrics?.topDownloaded && metrics.topDownloaded.length > 0 ? (
              metrics.topDownloaded.map((item, idx) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2 min-w-0 pr-2">
                    <span className="w-5 h-5 rounded-full bg-brand-50 text-brand-800 border border-brand-200 flex items-center justify-center font-bold text-[10px]">
                      {idx + 1}
                    </span>
                    <div className="truncate">
                      <div className="font-bold text-slate-900 truncate">{item.title}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{item.subject_code}</div>
                    </div>
                  </div>
                  <div className="font-mono text-xs font-bold text-brand-800 flex items-center space-x-1 flex-shrink-0">
                    <Download className="w-3.5 h-3.5 text-brand-700" />
                    <span>{item.download_count}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">No download records yet.</div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
