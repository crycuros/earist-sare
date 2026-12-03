import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { CardSkeleton } from '../../components/Skeleton';
import {
  Search,
  Filter,
  Download,
  Star,
  FileText,
  ArrowUpDown,
  BookOpen,
  GraduationCap,
  FileCheck
} from 'lucide-react';

const EARIST_COURSES = [
  'All Programs',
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

export default function ResourceCatalog({ setCurrentView, setSelectedResourceId }) {
  const [resources, setResources] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('All Programs');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedFileType, setSelectedFileType] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [enrolledSubjects, setEnrolledSubjects] = useState([]);
  const [filterEnrolledOnly, setFilterEnrolledOnly] = useState(false);

  useEffect(() => {
    async function loadMeta() {
      try {
        const [subRes, catRes, corRes] = await Promise.all([
          api.get('/meta/subjects'),
          api.get('/meta/categories'),
          api.get('/cor/my-enrollment').catch(() => ({ activeSubjects: [] }))
        ]);
        setSubjects(subRes.subjects || []);
        setCategories(catRes.categories || []);
        setEnrolledSubjects(corRes.activeSubjects || []);
      } catch (e) {
        console.error('Error loading metadata:', e);
      }
    }
    loadMeta();
  }, []);

  const fetchResources = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.append('q', searchQuery.trim());
      if (selectedCourse && selectedCourse !== 'All Programs') params.append('course', selectedCourse);
      if (selectedSubject) params.append('subject', selectedSubject);
      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedFileType) params.append('file_type', selectedFileType);
      if (sortBy) params.append('sort', sortBy);

      const res = await api.get(`/resources?${params.toString()}`);
      setResources(res.resources || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch catalog.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchResources();
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedCourse, selectedSubject, selectedCategory, selectedFileType, sortBy]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCourse('All Programs');
    setSelectedSubject('');
    setSelectedCategory('');
    setSelectedFileType('');
    setSortBy('newest');
    setFilterEnrolledOnly(false);
  };

  const displayedResources = filterEnrolledOnly && enrolledSubjects.length > 0
    ? resources.filter(r => enrolledSubjects.some(es => es.subject_code === r.subject_code))
    : resources;

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-xl border border-slate-200 border-t-4 border-t-brand-700 shadow-sm">
        <div>
          <div className="text-[10px] font-mono font-bold text-brand-700 uppercase tracking-wider">
            EARIST Academic Repository
          </div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase font-heading">
            Resource Catalog
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Discover reviewers, notes, and study guides categorized by academic degree programs and subjects
          </p>
        </div>
        <button
          onClick={() => setCurrentView('upload-resource')}
          className="inline-flex items-center space-x-1.5 px-4 py-2 bg-brand-700 hover:bg-brand-800 text-white rounded-lg text-xs font-bold shadow-sm transition-all border-b-2 border-brand-900 uppercase tracking-wide font-heading self-start sm:self-auto"
        >
          <BookOpen className="w-4 h-4 text-gold-300" />
          <span>Contribute Material</span>
        </button>
      </div>

      {/* Quick Course / Degree Program Pills (Horizontal Scroll) */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm space-y-2">
        <div className="flex items-center space-x-1.5 text-[10px] font-bold text-brand-800 uppercase tracking-wider px-1 font-heading">
          <GraduationCap className="w-3.5 h-3.5 text-gold-600" />
          <span>Browse by Academic Degree Program (Per Course):</span>
        </div>
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-thin">
          {EARIST_COURSES.map((course) => {
            const active = selectedCourse === course;
            return (
              <button
                key={course}
                onClick={() => setSelectedCourse(course)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all font-heading ${
                  active
                    ? 'bg-brand-700 text-white shadow-sm ring-2 ring-gold-400'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {course}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          
          {/* Keyword Search input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-brand-700" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, subject code, or keyword..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-700 focus:border-brand-700 font-medium"
            />
          </div>

          {/* Sort selector */}
          <div className="flex items-center space-x-2">
            <ArrowUpDown className="w-4 h-4 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs font-bold py-2 px-3 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-700 text-slate-700 font-heading"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="downloads">Sort: Most Downloaded</option>
              <option value="rating">Sort: Highest Rated</option>
            </select>
          </div>

        </div>

        {/* Filter Dropdowns */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold text-brand-800 uppercase tracking-wider flex items-center space-x-1 mr-1 font-heading">
            <Filter className="w-3.5 h-3.5 text-gold-600" />
            <span>Refine Filters:</span>
          </span>

          {/* Course Dropdown */}
          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="text-xs py-1.5 px-2.5 border border-slate-300 rounded-md bg-slate-50 text-slate-800 font-bold focus:ring-2 focus:ring-brand-700 focus:outline-none"
          >
            {EARIST_COURSES.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {/* Subject Filter */}
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="text-xs py-1.5 px-2.5 border border-slate-300 rounded-md bg-slate-50 text-slate-800 font-medium focus:ring-2 focus:ring-brand-700 focus:outline-none"
          >
            <option value="">All Subjects</option>
            {subjects.map(s => (
              <option key={s.id} value={s.id}>{s.code} - {s.title}</option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs py-1.5 px-2.5 border border-slate-300 rounded-md bg-slate-50 text-slate-800 font-medium focus:ring-2 focus:ring-brand-700 focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {/* File Type Filter */}
          <select
            value={selectedFileType}
            onChange={(e) => setSelectedFileType(e.target.value)}
            className="text-xs py-1.5 px-2.5 border border-slate-300 rounded-md bg-slate-50 text-slate-800 font-medium focus:ring-2 focus:ring-brand-700 focus:outline-none"
          >
            <option value="">All Formats</option>
            <option value="pdf">PDF Documents</option>
            <option value="docx">DOCX Word</option>
            <option value="pptx">PPTX Slides</option>
            <option value="txt">TXT Plaintext</option>
            <option value="zip">ZIP Archives</option>
          </select>

          {enrolledSubjects.length > 0 && (
            <button
              onClick={() => setFilterEnrolledOnly(!filterEnrolledOnly)}
              className={`text-xs py-1.5 px-2.5 rounded-md font-bold transition-all flex items-center space-x-1.5 font-heading ${
                filterEnrolledOnly
                  ? 'bg-brand-700 text-white shadow-sm ring-2 ring-gold-400'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5 text-gold-500" />
              <span>My Enrolled Subjects ({enrolledSubjects.length})</span>
            </button>
          )}

          {(selectedCourse !== 'All Programs' || selectedSubject || selectedCategory || selectedFileType || searchQuery || filterEnrolledOnly) && (
            <button
              onClick={clearFilters}
              className="text-xs text-brand-700 hover:text-brand-900 font-bold px-2 py-1 ml-auto font-heading"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Catalog Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <CardSkeleton key={n} />
          ))}
        </div>
      ) : displayedResources.length === 0 ? (
        <div className="py-12 text-center bg-white rounded-xl border border-slate-200 p-6">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800 font-heading uppercase">No matching academic resources found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {filterEnrolledOnly
              ? "No uploaded study materials found for your active enrolled subjects yet. Be the first to contribute a reviewer!"
              : `No study materials currently listed for ${selectedCourse}. Be the first student to upload a reviewer for this program!`}
          </p>
          <button
            onClick={clearFilters}
            className="mt-3 text-xs font-bold text-brand-700 hover:underline font-heading"
          >
            Clear active filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedResources.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                setSelectedResourceId(item.id);
                setCurrentView('resource-details');
              }}
              className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-brand-700 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                {/* Header tags: Course & Subject */}
                <div className="flex items-center justify-between text-[11px] mb-2 gap-1 flex-wrap">
                  <span className="font-mono font-bold bg-brand-50 text-brand-800 border border-brand-200 px-2 py-0.5 rounded text-[10px]">
                    {item.subject_code}
                  </span>
                  <span className="font-semibold text-slate-500 text-[10px] uppercase tracking-wider">
                    {item.category_name}
                  </span>
                </div>

                {/* Course Tag */}
                <div className="mb-2">
                  <span className="inline-flex items-center text-[10px] bg-amber-50 text-amber-900 border border-amber-200 px-1.5 py-0.5 rounded font-bold font-heading">
                    <GraduationCap className="w-3 h-3 mr-1 text-gold-600" />
                    <span>{item.course || 'All Programs'}</span>
                  </span>
                </div>

                {/* Resource Title */}
                <h3 className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug group-hover:text-brand-700 transition-colors font-heading">
                  {item.title}
                </h3>

                {/* Description snippet */}
                <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
              </div>

              {/* Card Footer Metadata */}
              <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-[9px] uppercase font-black px-1.5 py-0.5 bg-brand-50 text-brand-800 border border-brand-200 rounded">
                    {item.file_type}
                  </span>
                  <div className="flex items-center text-gold-600 font-bold space-x-0.5">
                    <Star className="w-3.5 h-3.5 fill-gold-400 text-gold-500" />
                    <span>{item.avg_rating || '5.0'}</span>
                    <span className="text-slate-400 font-normal text-[10px]">({item.review_count})</span>
                  </div>
                </div>

                <div className="flex items-center space-x-1 text-slate-500 text-[11px] font-mono">
                  <Download className="w-3.5 h-3.5 text-brand-700" />
                  <span>{item.download_count}</span>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
}
