import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  Layers,
  BookOpen,
  Tag,
  Megaphone,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function ContentManagement() {
  const [subjects, setSubjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Forms
  const [subjectForm, setSubjectForm] = useState({ code: '', title: '', department: 'College of Computer Studies' });
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [announcementForm, setAnnouncementForm] = useState({ title: '', content: '', priority: 'normal' });

  const loadContent = async () => {
    setLoading(true);
    try {
      const [subRes, catRes, annRes] = await Promise.all([
        api.get('/meta/subjects'),
        api.get('/meta/categories'),
        api.get('/meta/announcements')
      ]);
      setSubjects(subRes.subjects || []);
      setCategories(catRes.categories || []);
      setAnnouncements(annRes.announcements || []);
    } catch (err) {
      setError(err.message || 'Failed to load content taxonomies.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContent();
  }, []);

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/subjects', subjectForm);
      setSuccessMsg(res.message);
      setSubjectForm({ code: '', title: '', department: 'College of Computer Studies' });
      loadContent();
    } catch (err) {
      setError(err.message || 'Failed to add subject.');
    }
  };

  const handleDeleteSubject = async (id, code) => {
    if (!confirm(`Delete subject "${code}"?`)) return;
    try {
      const res = await api.delete(`/admin/subjects/${id}`);
      setSuccessMsg(res.message);
      loadContent();
    } catch (err) {
      setError(err.message || 'Failed to delete subject.');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/categories', categoryForm);
      setSuccessMsg(res.message);
      setCategoryForm({ name: '', description: '' });
      loadContent();
    } catch (err) {
      setError(err.message || 'Failed to add category.');
    }
  };

  const handleDeleteCategory = async (id, name) => {
    if (!confirm(`Delete category "${name}"?`)) return;
    try {
      const res = await api.delete(`/admin/categories/${id}`);
      setSuccessMsg(res.message);
      loadContent();
    } catch (err) {
      setError(err.message || 'Failed to delete category.');
    }
  };

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/announcements', announcementForm);
      setSuccessMsg(res.message);
      setAnnouncementForm({ title: '', content: '', priority: 'normal' });
      loadContent();
    } catch (err) {
      setError(err.message || 'Failed to post announcement.');
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    try {
      const res = await api.delete(`/admin/announcements/${id}`);
      setSuccessMsg(res.message);
      loadContent();
    } catch (err) {
      setError(err.message || 'Failed to delete announcement.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div className="text-[11px] font-mono text-brand-800 uppercase tracking-wider font-bold">
          Module 08 • Administration Suite
        </div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Academic Content & Taxonomy Management</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Curate college course codes, academic category classifications, and platform-wide announcements.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Subjects Panel */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <BookOpen className="w-4 h-4 text-brand-700" />
            <h2 className="text-sm font-bold text-slate-900">Academic Subjects ({subjects.length})</h2>
          </div>

          {/* Add Subject Form */}
          <form onSubmit={handleCreateSubject} className="space-y-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <input
                  type="text"
                  required
                  placeholder="Code (e.g. ITEC311)"
                  value={subjectForm.code}
                  onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded font-mono uppercase"
                />
              </div>
              <div className="col-span-2">
                <input
                  type="text"
                  required
                  placeholder="Subject Title"
                  value={subjectForm.title}
                  onChange={(e) => setSubjectForm({ ...subjectForm, title: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <input
                type="text"
                placeholder="Department / College"
                value={subjectForm.department}
                onChange={(e) => setSubjectForm({ ...subjectForm, department: e.target.value })}
                className="w-2/3 px-2.5 py-1.5 text-xs border border-slate-300 rounded"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-brand-800 hover:bg-brand-900 text-white rounded text-xs font-semibold"
              >
                + Add Subject
              </button>
            </div>
          </form>

          {/* Subject List */}
          <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
            {subjects.map((sub) => (
              <div key={sub.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded mr-1.5">
                    {sub.code}
                  </span>
                  <span className="font-semibold text-slate-800">{sub.title}</span>
                  <div className="text-[10px] text-slate-400 mt-0.5">{sub.department}</div>
                </div>
                <button
                  onClick={() => handleDeleteSubject(sub.id, sub.code)}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                  title="Delete subject"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Categories Panel */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <Tag className="w-4 h-4 text-brand-700" />
            <h2 className="text-sm font-bold text-slate-900">Resource Categories ({categories.length})</h2>
          </div>

          {/* Add Category Form */}
          <form onSubmit={handleCreateCategory} className="space-y-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Category Name"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="Description"
                value={categoryForm.description}
                onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                className="col-span-2 w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-3 py-1.5 bg-brand-800 hover:bg-brand-900 text-white rounded text-xs font-semibold"
              >
                + Add Category
              </button>
            </div>
          </form>

          {/* Category List */}
          <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
            {categories.map((cat) => (
              <div key={cat.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-900">{cat.name}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{cat.description}</div>
                </div>
                <button
                  onClick={() => handleDeleteCategory(cat.id, cat.name)}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                  title="Delete category"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Announcements Section */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
          <Megaphone className="w-4 h-4 text-brand-700" />
          <h2 className="text-sm font-bold text-slate-900">Broadcast Announcements ({announcements.length})</h2>
        </div>

        {/* Post announcement form */}
        <form onSubmit={handleCreateAnnouncement} className="space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-200">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Announcement Title"
              value={announcementForm.title}
              onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
              className="sm:col-span-3 px-3 py-1.5 text-xs border border-slate-300 rounded"
            />
            <select
              value={announcementForm.priority}
              onChange={(e) => setAnnouncementForm({ ...announcementForm, priority: e.target.value })}
              className="px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
            >
              <option value="normal">Priority: Normal</option>
              <option value="high">Priority: High</option>
              <option value="urgent">Priority: Urgent</option>
            </select>
          </div>
          <textarea
            required
            rows={2}
            placeholder="Announcement message to all students..."
            value={announcementForm.content}
            onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-1.5 bg-brand-800 hover:bg-brand-900 text-white rounded text-xs font-semibold"
            >
              Publish Broadcast
            </button>
          </div>
        </form>

        <div className="divide-y divide-slate-100">
          {announcements.map((ann) => (
            <div key={ann.id} className="py-3 flex items-start justify-between text-xs">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-900">{ann.title}</span>
                  <span className={`px-1.5 py-0.2 rounded text-[10px] uppercase font-bold ${
                    ann.priority === 'urgent' ? 'bg-rose-100 text-rose-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {ann.priority}
                  </span>
                </div>
                <p className="text-slate-600">{ann.content}</p>
                <div className="text-[10px] text-slate-400 font-mono">
                  Posted by {ann.posted_by_name} • {new Date(ann.created_at).toLocaleDateString()}
                </div>
              </div>
              <button
                onClick={() => handleDeleteAnnouncement(ann.id)}
                className="p-1 text-slate-400 hover:text-rose-600 rounded"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
