import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  UploadCloud,
  FileCheck,
  AlertCircle,
  CheckCircle,
  FileText,
  X,
  BookOpen
} from 'lucide-react';

export default function UploadResource({ setCurrentView }) {
  const [subjects, setSubjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subject_id: '',
    category_id: '',
    course: 'BS Information Technology',
    academic_year: '2025-2026',
    semester: '2nd Semester'
  });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    async function loadMeta() {
      try {
        const [subRes, catRes] = await Promise.all([
          api.get('/meta/subjects'),
          api.get('/meta/categories')
        ]);
        setSubjects(subRes.subjects || []);
        setCategories(catRes.categories || []);
        if (subRes.subjects?.length > 0) {
          setFormData(prev => ({ ...prev, subject_id: subRes.subjects[0].id }));
        }
        if (catRes.categories?.length > 0) {
          setFormData(prev => ({ ...prev, category_id: catRes.categories[0].id }));
        }
      } catch (err) {
        setError('Failed to load categories and subjects.');
      }
    }
    loadMeta();
  }, []);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;

    // Check size limit: 25 MB
    if (selected.size > 25 * 1024 * 1024) {
      setError('File exceeds maximum allowable limit of 25 MB.');
      setFile(null);
      return;
    }

    const ext = selected.name.split('.').pop().toLowerCase();
    const validExts = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt', 'zip'];
    if (!validExts.includes(ext)) {
      setError(`Unsupported file type (.${ext}). Allowed: PDF, DOC, DOCX, PPT, PPTX, TXT, ZIP`);
      setFile(null);
      return;
    }

    setError('');
    setFile(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select an academic document to attach.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMsg('');

    const form = new FormData();
    form.append('title', formData.title);
    form.append('description', formData.description);
    form.append('subject_id', formData.subject_id);
    form.append('category_id', formData.category_id);
    form.append('course', formData.course);
    form.append('academic_year', formData.academic_year);
    form.append('semester', formData.semester);
    form.append('file', file);

    try {
      const res = await api.post('/resources/upload', form);
      setSuccessMsg(res.message);
      setFormData({
        title: '',
        description: '',
        subject_id: subjects[0]?.id || '',
        category_id: categories[0]?.id || '',
        academic_year: '2025-2026',
        semester: '2nd Semester'
      });
      setFile(null);
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Title */}
      <div className="bg-white border border-slate-200 border-t-4 border-t-brand-700 rounded-xl p-6 shadow-sm">
        <div className="text-[10px] font-mono font-bold text-brand-700 uppercase tracking-wider">
          EARIST Document Submission
        </div>
        <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase">Upload Academic Resource</h1>
        <p className="text-xs text-slate-500 mt-1">
          Share your reviewers, lecture summaries, or laboratory study guides with fellow EARISTians. All submissions undergo administrative moderation before being listed publicly.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-2">
          <div className="flex items-center space-x-2 font-bold text-sm text-emerald-800">
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <span>Upload Confirmed!</span>
          </div>
          <p>{successMsg}</p>
          <div className="pt-2">
            <button
              onClick={() => setCurrentView('my-uploads')}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded font-semibold text-xs transition-colors"
            >
              View in My Uploads
            </button>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5">
        
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Resource Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g. Systems Analysis and Design (ITEC311) Midterm Reviewer"
            className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Description & Key Topics Covered <span className="text-rose-500">*</span>
          </label>
          <textarea
            required
            rows={4}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Outline the coverage of this reviewer (e.g. SDLC models, DFD notation rules, ERD cardinality, mock exam questions)..."
            className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Degree Program / Course <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={formData.course}
              onChange={(e) => setFormData({ ...formData, course: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none bg-white font-semibold"
            >
              <option value="BS Information Technology">BS Information Technology</option>
              <option value="BS Computer Science">BS Computer Science</option>
              <option value="BS Computer Engineering">BS Computer Engineering</option>
              <option value="BS Electrical Engineering">BS Electrical Engineering</option>
              <option value="BS Mechanical Engineering">BS Mechanical Engineering</option>
              <option value="BS Civil Engineering">BS Civil Engineering</option>
              <option value="BS Business Administration">BS Business Administration</option>
              <option value="BS Hospitality Management">BS Hospitality Management</option>
              <option value="General Education">General Education (All Courses)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Subject Code & Title <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={formData.subject_id}
              onChange={(e) => setFormData({ ...formData, subject_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none bg-white"
            >
              {subjects.map(s => (
                <option key={s.id} value={s.id}>{s.code} - {s.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Academic Category <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={formData.category_id}
              onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none bg-white"
            >
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Year</label>
            <input
              type="text"
              value={formData.academic_year}
              onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
              placeholder="e.g. 2025-2026"
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Semester / Term</label>
            <select
              value={formData.semester}
              onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none bg-white"
            >
              <option value="1st Semester">1st Semester</option>
              <option value="2nd Semester">2nd Semester</option>
              <option value="Summer Term">Summer Term</option>
            </select>
          </div>
        </div>

        {/* File Dropzone */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Document Attachment <span className="text-rose-500">*</span>
          </label>
          <div className="border-2 border-dashed border-slate-300 hover:border-brand-600 rounded-xl p-6 text-center cursor-pointer transition-colors relative bg-slate-50/50">
            <input
              type="file"
              onChange={handleFileChange}
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            {file ? (
              <div className="flex items-center justify-center space-x-2 text-slate-800">
                <FileCheck className="w-6 h-6 text-emerald-600" />
                <div className="text-left">
                  <div className="text-xs font-bold">{file.name}</div>
                  <div className="text-[10px] text-slate-500 font-mono">{(file.size / 1024).toFixed(1)} KB</div>
                </div>
              </div>
            ) : (
              <div>
                <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <div className="text-xs font-semibold text-slate-700">Click or drag file to upload</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Supported formats: PDF, DOC, DOCX, PPT, PPTX, TXT, ZIP (Max: 25 MB)
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end space-x-3">
          <button
            type="button"
            onClick={() => setCurrentView('student-dashboard')}
            className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-md hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2 bg-brand-800 hover:bg-brand-900 text-white text-xs font-semibold rounded-md shadow-sm transition-colors disabled:opacity-50"
          >
            {loading ? 'Validating & Uploading...' : 'Submit for Moderation'}
          </button>
        </div>

      </form>

    </div>
  );
}
