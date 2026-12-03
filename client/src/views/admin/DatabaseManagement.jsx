import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  Database,
  Table,
  Search,
  RefreshCw,
  Columns,
  Layers,
  ChevronRight,
  AlertCircle
} from 'lucide-react';

export default function DatabaseManagement() {
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState('users');
  const [tableData, setTableData] = useState(null);
  const [loadingTables, setLoadingTables] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');

  const loadTables = async () => {
    setLoadingTables(true);
    try {
      const res = await api.get('/admin/db/tables');
      setTables(res.tables || []);
      if (res.tables?.length > 0 && !selectedTable) {
        setSelectedTable(res.tables[0].name);
      }
    } catch (err) {
      setError(err.message || 'Failed to load tables.');
    } finally {
      setLoadingTables(false);
    }
  };

  const loadTableData = async (tableName) => {
    setLoadingData(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.append('q', searchQuery.trim());
      params.append('limit', '50');

      const res = await api.get(`/admin/db/table/${tableName}?${params.toString()}`);
      setTableData(res);
    } catch (err) {
      setError(err.message || 'Failed to query table data.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  useEffect(() => {
    if (selectedTable) {
      loadTableData(selectedTable);
    }
  }, [selectedTable, searchQuery]);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 border-t-4 border-t-brand-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono text-brand-700 uppercase tracking-wider font-bold">
            Module 03 • Administration Suite
          </div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase">Relational Database Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Direct administrative inspection of SQLite schemas, table constraints, and indexed relational records.
          </p>
        </div>
        <button
          onClick={() => {
            loadTables();
            if (selectedTable) loadTableData(selectedTable);
          }}
          className="inline-flex items-center space-x-1 px-3 py-1.5 border border-slate-300 rounded-md text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh DB</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Database Schema Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {tables.map((t) => (
          <button
            key={t.name}
            onClick={() => {
              setSelectedTable(t.name);
              setSearchQuery('');
            }}
            className={`p-3 rounded-lg border text-left transition-all ${
              selectedTable === t.name
                ? 'bg-brand-900 border-brand-800 text-white shadow-sm'
                : 'bg-white border-slate-200 hover:border-brand-600 text-slate-800'
            }`}
          >
            <div className="text-[10px] font-mono uppercase tracking-wider opacity-75">Table</div>
            <div className="text-xs font-bold truncate mt-0.5">{t.name}</div>
            <div className="text-[11px] mt-1 font-mono">
              <span className="font-semibold">{t.rowCount}</span> rows
            </div>
          </button>
        ))}
      </div>

      {/* Selected Table Explorer */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-5">
        
        {/* Table Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2">
              <Database className="w-4 h-4 text-brand-700" />
              <h2 className="text-sm font-bold text-slate-900 font-mono">
                {selectedTable} ({tableData?.totalCount || 0} total records)
              </h2>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Columns: {tableData?.columns?.map(c => c.name).join(', ')}
            </div>
          </div>

          <div className="relative sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search table rows..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-700"
            />
          </div>
        </div>

        {/* Data Rows Table */}
        {loadingData ? (
          <div className="py-12 text-center text-xs text-slate-500">
            Querying table rows...
          </div>
        ) : !tableData || tableData.rows.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No rows found in "{selectedTable}".
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-slate-100 border-b border-slate-200">
                <tr>
                  {tableData.columns.map((col) => (
                    <th key={col.name} className="py-2.5 px-3 font-mono font-bold text-slate-700 text-[11px] whitespace-nowrap">
                      {col.name}
                      {col.pk === 1 && <span className="ml-1 text-[9px] bg-gold-400 text-brand-900 px-1 py-0.2 rounded font-bold">PK</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-mono text-[11px]">
                {tableData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    {tableData.columns.map((col) => {
                      const val = row[col.name];
                      const isPassword = col.name.includes('password');
                      return (
                        <td key={col.name} className="py-2 px-3 whitespace-nowrap max-w-xs truncate">
                          {isPassword ? (
                            <span className="text-slate-400">••••••••[BCRYPT_HASH]</span>
                          ) : val === null ? (
                            <span className="text-slate-400 italic">NULL</span>
                          ) : typeof val === 'object' ? (
                            JSON.stringify(val)
                          ) : (
                            String(val)
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

    </div>
  );
}
