import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  Calendar,
  GraduationCap,
  BookOpen,
  ArrowRight,
  RefreshCw,
  Clock,
  Sparkles,
  AlertCircle,
  FileCheck,
  User,
  ShieldCheck,
  Search
} from 'lucide-react';

export default function CorManagement({ setCurrentView, setSelectedResourceId, setSelectedSubjectFilter }) {
  const { user, updateUser } = useAuth();
  const [enrollment, setEnrollment] = useState({ activeSubjects: [], corHistory: [], currentTerm: '', totalEnrolled: 0 });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [file, setFile] = useState(null);
  const [parsedData, setParsedData] = useState(null);
  const [filePath, setFilePath] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadEnrollment = async () => {
    try {
      setLoading(true);
      const res = await api.get('/cor/my-enrollment');
      setEnrollment(res);
    } catch (err) {
      console.error('Failed to load enrollment data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnrollment();
  }, []);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      handleParseFile(selected);
    }
  };

  const handleParseFile = async (fileToUpload, useSample = false) => {
    setUploading(true);
    setError('');
    setSuccess('');
    setParsedData(null);

    const formData = new FormData();
    if (useSample) {
      formData.append('use_sample', 'true');
    } else if (fileToUpload) {
      formData.append('cor_file', fileToUpload);
    }

    try {
      const res = await api.post('/cor/parse', formData);
      setParsedData(res.parsed);
      setFilePath(res.filePath || '');
      setSuccess('Official EARIST COR recognized! Review your details below.');
    } catch (err) {
      setError(err.message || 'Failed to parse COR. Please make sure the document is a valid EARIST COR.');
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmSync = async () => {
    if (!parsedData) return;
    setConfirming(true);
    setError('');

    try {
      const res = await api.post('/cor/confirm', {
        studentNo: parsedData.studentNo,
        program: parsedData.program,
        yearNum: parsedData.yearNum,
        term: parsedData.term,
        section: parsedData.subjects[0]?.section?.replace(/^H/i, '') || '4A',
        subjects: parsedData.subjects,
        filePath
      });

      if (res.user) {
        updateUser(res.user);
      }

      setSuccess(`Enrollment successfully synchronized! Advanced to Year ${parsedData.yearNum} with ${parsedData.subjects.length} enrolled subjects.`);
      setParsedData(null);
      setFile(null);
      loadEnrollment();
    } catch (err) {
      setError(err.message || 'Failed to synchronize academic enrollment.');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Page Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 border-t-4 border-t-brand-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-mono font-bold text-brand-700 uppercase tracking-wider flex items-center space-x-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-gold-600" />
            <span>EARIST Academic Telemetry & Enrollment</span>
          </div>
          <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight font-heading mt-0.5">
            Certificate of Registration (COR) Sync
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Auto-detect your current semester subjects, degree program, and academic year level directly from your official EARIST COR
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Upload Dropzone Card */}
      <div className="bg-white rounded-xl border border-dashed border-slate-300 p-6 text-center hover:border-brand-700 transition-colors shadow-sm">
        <input
          type="file"
          id="cor-file-input"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={handleFileChange}
          className="hidden"
        />
        <label
          htmlFor="cor-file-input"
          className="cursor-pointer flex flex-col items-center justify-center space-y-3"
        >
          <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center border border-brand-200 shadow-sm">
            <UploadCloud className="w-6 h-6 text-brand-700" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900 uppercase font-heading">
              {uploading ? 'Analyzing and Extracting Academic Details...' : 'Upload your new EARIST COR (PDF or Image)'}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Drag and drop your official Certificate of Registration or click to browse. Max size 15MB.
            </p>
          </div>
          <span className="inline-flex items-center space-x-1.5 px-4 py-2 bg-brand-700 hover:bg-brand-800 text-white rounded-lg text-xs font-bold shadow-sm transition-all uppercase tracking-wide font-heading">
            <FileText className="w-3.5 h-3.5 text-gold-300" />
            <span>Select COR File</span>
          </span>
        </label>
      </div>

      {/* Extracted Recognition Preview Card */}
      {parsedData && (
        <div className="bg-white rounded-xl border border-slate-200 border-t-4 border-t-gold-500 p-6 shadow-md space-y-5 animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <div>
                <h2 className="text-sm font-black text-slate-900 uppercase font-heading">
                  Recognized Academic Credentials
                </h2>
                <div className="text-[11px] text-slate-500">
                  Review extracted data from Certificate of Registration before applying to your profile
                </div>
              </div>
            </div>

            <button
              onClick={handleConfirmSync}
              disabled={confirming}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all uppercase tracking-wide font-heading self-start sm:self-auto"
            >
              <FileCheck className="w-4 h-4" />
              <span>{confirming ? 'Synchronizing...' : 'Confirm & Sync My Enrollment'}</span>
            </button>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400 font-bold">Student Number</div>
              <div className="text-xs font-black text-slate-900 font-mono mt-0.5">{parsedData.studentNo}</div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400 font-bold">Student Name</div>
              <div className="text-xs font-bold text-slate-900 font-heading mt-0.5">{parsedData.fullName}</div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400 font-bold">Academic Year Level</div>
              <div className="text-xs font-black text-brand-800 font-heading mt-0.5">Year {parsedData.yearNum} ({parsedData.yearLevel})</div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400 font-bold">Current Term</div>
              <div className="text-xs font-bold text-slate-900 font-heading mt-0.5">{parsedData.term}</div>
            </div>
          </div>

          {/* Subjects Table */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-black text-brand-900 uppercase font-heading flex items-center space-x-1.5">
                <BookOpen className="w-4 h-4 text-brand-700" />
                <span>Enrolled Subjects Detected ({parsedData.subjects.length})</span>
              </div>
              <span className="text-[11px] font-mono text-slate-500">Auto-added to Resource Catalog</span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold uppercase text-[10px] text-slate-600 tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3">Subject Code</th>
                    <th className="py-2.5 px-3">Subject Title</th>
                    <th className="py-2.5 px-3">Section</th>
                    <th className="py-2.5 px-3">Schedule</th>
                    <th className="py-2.5 px-3">Faculty Professor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {parsedData.subjects.map((sub, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-mono font-bold text-brand-800">{sub.code}</td>
                      <td className="py-2.5 px-3 text-slate-900 font-semibold">{sub.title}</td>
                      <td className="py-2.5 px-3 text-slate-600 font-mono text-[11px]">{sub.section}</td>
                      <td className="py-2.5 px-3 text-slate-600 text-[11px]">{sub.schedule}</td>
                      <td className="py-2.5 px-3 text-slate-700 font-semibold text-[11px]">{sub.faculty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* Active Enrolled Subjects Feed */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <div className="text-[10px] font-mono font-bold text-gold-600 uppercase tracking-wider">
              Active Semester Schedule
            </div>
            <h2 className="text-base font-black text-slate-900 uppercase font-heading">
              Current Enrolled Subjects ({enrollment.activeSubjects.length})
            </h2>
            <div className="text-xs text-slate-500 mt-0.5">
              <span>{enrollment.currentTerm}</span> • <span className="font-bold text-brand-800">{user?.course_department} (Year {user?.year_level})</span>
            </div>
          </div>

          <button
            onClick={() => setCurrentView('resource-catalog')}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold transition-all border border-slate-200 uppercase font-heading self-start sm:self-auto"
          >
            <Search className="w-3.5 h-3.5 text-brand-700" />
            <span>Browse Subject Catalog</span>
          </button>
        </div>

        {loading ? (
          <div className="space-y-2 py-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : enrollment.activeSubjects.length === 0 ? (
          <div className="py-10 text-center p-6">
            <GraduationCap className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800 uppercase font-heading">No COR synchronized yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Upload your official EARIST Certificate of Registration above to automatically link your enrolled subjects.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {enrollment.activeSubjects.map((sub) => (
              <div
                key={sub.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-brand-700 transition-all flex flex-col justify-between space-y-2 group"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-mono font-bold bg-brand-50 border border-brand-200 text-brand-800 px-2 py-0.5 rounded text-[10px]">
                      {sub.subject_code}
                    </span>
                    <span className="text-slate-500 font-mono text-[10px]">{sub.section}</span>
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 group-hover:text-brand-700 transition-colors font-heading">
                    {sub.subject_title}
                  </h3>
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                  <div className="text-slate-600 text-[10px] truncate max-w-[200px]">
                    <span className="font-bold">Prof:</span> {sub.faculty || 'To be announced'}
                  </div>
                  <button
                    onClick={() => {
                      if (setSelectedSubjectFilter) setSelectedSubjectFilter(sub.subject_code);
                      setCurrentView('resource-catalog');
                    }}
                    className="inline-flex items-center space-x-1 text-brand-700 hover:text-brand-900 font-bold text-[11px] font-heading"
                  >
                    <span>View Notes</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Historical COR Submissions */}
      {enrollment.corHistory.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="text-xs font-bold text-slate-900 uppercase font-heading flex items-center space-x-1.5">
            <Clock className="w-3.5 h-3.5 text-brand-700" />
            <span>Academic COR Upload History</span>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {enrollment.corHistory.map((cor) => (
              <div key={cor.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-800">{cor.academic_term} • Year {cor.year_level}</div>
                  <div className="text-[11px] text-slate-500 font-mono">{cor.program} ({cor.student_no})</div>
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  {new Date(cor.uploaded_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
