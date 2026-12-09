import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, Trash2, Users } from 'lucide-react';
import api from './api';
import './CourseManager.css';

const emptyCourse = () => ({ title: '', category: 'Thiết kế', description: '', level: 'Cơ bản', status: 'open', lessons: [] });
const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:5473/api').replace(/\/api\/?$/, '');

export default function CourseManager() {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState(emptyCourse());
  const [lesson, setLesson] = useState({ title: '', type: 'reading', url: '', content: '', duration: '' });
  const [editing, setEditing] = useState('');
  const [roster, setRoster] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const { data } = await api.get('/courses');
    setCourses(user?.role === 'admin' ? data.courses : data.courses.filter((course) => (course.instructor?._id || course.instructor) === user?.id));
  };
  useEffect(() => { load().catch(() => setError('Không tải được danh sách khóa học.')); }, []);
  if (!['teacher', 'admin'].includes(user?.role)) return <div className="page-content"><div className="empty-state"><h2>Khu vực dành cho giảng viên</h2><p>Đăng nhập bằng tài khoản giảng viên để quản lý khóa học.</p></div></div>;

  const uploadLesson = async (file) => {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) return setError('Tệp không được vượt quá 20 MB.');
    const data = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
    try {
      const result = await api.post('/uploads', { name: file.name, data, type: file.type });
      setLesson((current) => ({ ...current, type: 'file', url: `${apiOrigin}${result.data.file.url}`, title: current.title || file.name }));
      setError('');
    } catch (err) { setError(err.response?.data?.message || 'Không tải được tài liệu.'); }
  };

  const addLesson = () => {
    if (!lesson.title.trim()) return setError('Nhập tên bài học trước khi thêm.');
    if (lesson.type === 'video' && !lesson.url.trim()) return setError('Nhập đường dẫn video.');
    if (lesson.type === 'reading' && !lesson.content.trim()) return setError('Nhập nội dung bài đọc.');
    setForm((current) => ({ ...current, lessons: [...current.lessons, { ...lesson }] }));
    setLesson({ title: '', type: 'reading', url: '', content: '', duration: '' });
    setError('');
  };

  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      if (editing) await api.patch(`/courses/${editing}`, form);
      else await api.post('/courses', form);
      setForm(emptyCourse()); setEditing(''); await load();
    } catch (err) { setError(err.response?.data?.message || 'Không lưu được khóa học.'); }
    finally { setBusy(false); }
  };
  const edit = (course) => { setEditing(course._id); setForm({ title: course.title, category: course.category || 'Khác', description: course.description || '', level: course.level || 'Cơ bản', status: course.status || 'open', lessons: (course.lessons || []).map(({ _id, title, type, url, content, duration }) => ({ _id, title, type, url, content, duration })) }); setRoster(null); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const remove = async (course) => { if (!window.confirm(`Xóa khóa học “${course.title}” cùng bài tập và ghi danh?`)) return; try { await api.delete(`/courses/${course._id}`); await load(); } catch (err) { setError(err.response?.data?.message || 'Không xóa được khóa học.'); } };
  const showRoster = async (course) => { try { const { data } = await api.get(`/courses/${course._id}/enrollments`); setRoster({ title: course.title, students: data.enrollments.map((item) => item.student) }); } catch (err) { setError(err.response?.data?.message || 'Không tải được danh sách sinh viên.'); } };

  return <div className="page-content"><div className="page-intro"><div><div className="eyebrow"><span />QUẢN LÝ LỚP HỌC</div><h1>Khóa học của tôi</h1><p>Tạo khóa học, thêm bài học và theo dõi sinh viên đã ghi danh.</p></div></div>
    <div className="panel settings-panel course-editor"><h2>{editing ? 'Cập nhật khóa học' : 'Tạo khóa học'}</h2>
      <form className="form-stack" onSubmit={submit}>
        <label>Tên khóa học<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <div className="form-row"><label>Danh mục<input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></label><label>Cấp độ<select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}><option>Cơ bản</option><option>Trung cấp</option><option>Nâng cao</option></select></label></div>
        <label>Mô tả<textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        <label>Trạng thái<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="open">Đang mở ghi danh</option><option value="closed">Đã đóng</option></select></label>
        <h3>Bài học và tài liệu ({form.lessons.length})</h3>
        {form.lessons.map((item, index) => <div className="lesson-row" key={`${item.title}-${index}`}><span>{index + 1}. {item.title}</span><button type="button" className="button button-soft" onClick={() => setForm({ ...form, lessons: form.lessons.filter((_, i) => i !== index) })}>Xóa</button></div>)}
        <div className="lesson-builder"><label>Tên bài học<input value={lesson.title} onChange={(e) => setLesson({ ...lesson, title: e.target.value })} /></label><label>Loại bài học<select value={lesson.type} onChange={(e) => setLesson({ ...lesson, type: e.target.value, url: '', content: '' })}><option value="reading">Bài đọc</option><option value="video">Video link</option><option value="file">Tài liệu</option></select></label>
          {lesson.type === 'reading' && <label>Nội dung<textarea rows="3" value={lesson.content} onChange={(e) => setLesson({ ...lesson, content: e.target.value })} /></label>}
          {lesson.type === 'video' && <label>Đường dẫn video<input type="url" value={lesson.url} onChange={(e) => setLesson({ ...lesson, url: e.target.value })} placeholder="https://..." /></label>}
          {lesson.type === 'file' && <><label>Đường dẫn tài liệu<input type="url" value={lesson.url} onChange={(e) => setLesson({ ...lesson, url: e.target.value })} placeholder="https://..." /></label><label>Tải PDF/tài liệu<input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.mp4,.webm,.png,.jpg,.jpeg" onChange={(e) => uploadLesson(e.target.files?.[0])} /></label></>}
          <button type="button" className="button button-soft" onClick={addLesson}><Plus size={15} /> Thêm bài học</button>
        </div>
        {error && <p className="form-error">{error}</p>}
        <div><button className="button button-primary" disabled={busy}>{busy ? 'Đang lưu...' : editing ? 'Lưu khóa học' : 'Tạo khóa học'}</button>{editing && <button type="button" className="button button-soft" onClick={() => { setEditing(''); setForm(emptyCourse()); }}>Hủy sửa</button>}</div>
      </form>
    </div>
    <div className="panel assignments-table" style={{ marginTop: 18 }}><div className="panel-heading"><div><h3>Danh sách khóa học · {courses.length}</h3></div></div>
      {courses.map((course) => <div className="assignment-row" key={course._id}><div className="assignment-type"><BookOpen size={15} /></div><div className="assignment-title"><strong>{course.title}</strong><span>{course.category} · {course.lessons?.length || 0} bài học · {course.status === 'open' ? 'Đang mở' : 'Đã đóng'}</span></div><button className="button button-soft" onClick={() => showRoster(course)}><Users size={14} /> Sinh viên</button><button className="button button-soft" onClick={() => edit(course)}>Sửa</button><button className="button button-soft" onClick={() => remove(course)}><Trash2 size={14} /> Xóa</button></div>)}
      {!courses.length && <p>Chưa có khóa học nào.</p>}
    </div>
    {roster && <div className="panel assignments-table" style={{ marginTop: 18 }}><div className="panel-heading"><div><h3>Sinh viên ghi danh · {roster.title}</h3></div><button className="button button-soft" onClick={() => setRoster(null)}>Đóng</button></div>{roster.students.length ? roster.students.map((student) => <div className="assignment-row" key={student._id}><div className="assignment-title"><strong>{student.name}</strong><span>{student.email}</span></div></div>) : <p>Chưa có sinh viên ghi danh.</p>}</div>}
  </div>;
}
