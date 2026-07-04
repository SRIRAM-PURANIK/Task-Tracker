import { useEffect, useMemo, useState } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import axios from 'axios';
import { format } from 'date-fns';
import { FaPlus, FaEdit, FaTrash, FaCheck } from 'react-icons/fa';

const api = axios.create({ baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000' });

const emptyForm = {
  title: '',
  description: '',
  status: 'pending',
  priority: 'medium',
  dueDate: '',
  category: '',
};

function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter) params.status = filter;
      if (search) params.search = search;
      const response = await api.get('/api/tasks', { params });
      setTasks(response.data.data || []);
    } catch (error) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [filter, search]);

  const stats = useMemo(() => ({
    total: tasks.length,
    pending: tasks.filter((task) => task.status === 'pending').length,
    completed: tasks.filter((task) => task.status === 'completed').length,
  }), [tasks]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      if (editingId) {
        await api.put(`/api/tasks/${editingId}`, { ...form, dueDate: form.dueDate || null });
        toast.success('Task updated');
      } else {
        await api.post('/api/tasks', { ...form, dueDate: form.dueDate || null });
        toast.success('Task created');
      }
      setForm(emptyForm);
      setEditingId(null);
      fetchTasks();
    } catch (error) {
      toast.error(error.response?.data?.errors?.[0]?.msg || 'Unable to save task');
    }
  };

  const handleEdit = (task) => {
    setEditingId(task._id);
    setForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ? format(new Date(task.dueDate), 'yyyy-MM-dd') : '',
      category: task.category || '',
    });
  };

  const handleDelete = async (taskId) => {
    try {
      await api.delete(`/api/tasks/${taskId}`);
      toast.success('Task deleted');
      fetchTasks();
    } catch (error) {
      toast.error('Unable to delete task');
    }
  };

  const toggleComplete = async (task) => {
    try {
      await api.put(`/api/tasks/${task._id}`, { ...task, status: task.status === 'completed' ? 'pending' : 'completed' });
      toast.success('Task updated');
      fetchTasks();
    } catch (error) {
      toast.error('Unable to update task');
    }
  };

  return (
    <div className="app-shell">
      <div className="app-header">
        <div>
          <p className="eyebrow">Productivity</p>
          <h1>Task Tracker</h1>
          <p className="subtitle">Plan, track, and finish every task.</p>
        </div>
        <button className="primary-btn" onClick={() => { setEditingId(null); setForm(emptyForm); }}>
          <FaPlus /> New task
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <strong>{stats.total}</strong>
          <span>Total tasks</span>
        </div>
        <div className="stat-card">
          <strong>{stats.pending}</strong>
          <span>Pending</span>
        </div>
        <div className="stat-card">
          <strong>{stats.completed}</strong>
          <span>Completed</span>
        </div>
      </div>

      <div className="content-grid">
        <section className="panel form-panel">
          <h2>{editingId ? 'Edit task' : 'Create task'}</h2>
          <form onSubmit={handleSubmit}>
            <label>
              Title
              <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
            </label>
            <label>
              Description
              <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows="3" />
            </label>
            <div className="inline-fields">
              <label>
                Priority
                <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
              <label>
                Status
                <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                  <option value="pending">Pending</option>
                  <option value="in-progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </label>
            </div>
            <div className="inline-fields">
              <label>
                Due date
                <input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} />
              </label>
              <label>
                Category
                <input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
              </label>
            </div>
            <button className="primary-btn full-width" type="submit">{editingId ? 'Update task' : 'Save task'}</button>
          </form>
        </section>

        <section className="panel list-panel">
          <div className="toolbar">
            <input placeholder="Search tasks" value={search} onChange={(event) => setSearch(event.target.value)} />
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="in-progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {loading ? (
            <p>Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <div className="empty-state">No tasks yet. Create one to get started.</div>
          ) : (
            <div className="task-list">
              {tasks.map((task) => (
                <article key={task._id} className="task-card">
                  <div className="task-top">
                    <div>
                      <h3>{task.title}</h3>
                      <p>{task.description || 'No description provided.'}</p>
                    </div>
                    <span className={`badge ${task.priority}`}>{task.priority}</span>
                  </div>
                  <div className="task-meta">
                    <span className={`status ${task.status}`}>{task.status}</span>
                    {task.category ? <span>{task.category}</span> : null}
                    {task.dueDate ? <span>Due {format(new Date(task.dueDate), 'MMM d')}</span> : null}
                  </div>
                  <div className="task-actions">
                    <button onClick={() => toggleComplete(task)}><FaCheck /></button>
                    <button onClick={() => handleEdit(task)}><FaEdit /></button>
                    <button onClick={() => handleDelete(task._id)}><FaTrash /></button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <ToastContainer position="bottom-right" />
    </div>
  );
}

export default App;
