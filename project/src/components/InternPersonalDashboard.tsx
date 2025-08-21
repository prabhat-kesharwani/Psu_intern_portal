import React, { useState, useEffect } from 'react';
import { User, Calendar, CheckCircle, Clock, AlertCircle, FileText } from 'lucide-react';

interface Task {
  id: string;
  internId: string;
  title: string;
  description: string;
  dueDate: string;
  status: string;
  priority: string;
  assignedBy: string;
}

interface Meeting {
  id: string;
  internId: string;
  mentor: string;
  title: string;
  date: string;
  time: string;
  type: string;
  status: string;
  agenda?: string;
}

interface User {
  empId: string;
  role: 'employee' | 'ld_team' | 'intern' | 'mentor';
  name: string;
}

interface InternPersonalDashboardProps {
  user: User;
}

const InternPersonalDashboard: React.FC<InternPersonalDashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState('tasks');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch intern's tasks from API
  const fetchInternTasks = async () => {
    try {
      // Debug logging
      console.log('User object:', user);
      console.log('User empId:', user.empId);
      
      if (!user.empId) {
        console.error('User empId is missing, cannot fetch tasks');
        setError('User ID is missing');
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/mentor-requests/intern/${user.empId}/tasks`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch tasks: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Transform the data to match our interface
        const transformedTasks = result.data.map((task: any) => ({
          id: task._id,
          internId: task.internId,
          title: task.title,
          description: task.description,
          dueDate: new Date(task.dueDate).toLocaleDateString(),
          status: task.status,
          priority: task.priority,
          assignedBy: task.assignedBy
        }));
        setTasks(transformedTasks);
      } else {
        console.error('Failed to fetch tasks:', result.message);
        setTasks([]);
      }
    } catch (error) {
      console.error('Error fetching intern tasks:', error);
      setTasks([]);
    }
  };

  // Fetch intern's meetings from API
  const fetchInternMeetings = async () => {
    try {
      if (!user.empId) {
        console.error('User empId is missing, cannot fetch meetings');
        setError('User ID is missing');
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/mentor-requests/intern/${user.empId}/meetings`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch meetings: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Transform the data to match our interface
        const transformedMeetings = result.data.map((meeting: any) => ({
          id: meeting._id,
          internId: meeting.internId,
          mentor: meeting.mentorName,
          title: meeting.title,
          date: new Date(meeting.date).toLocaleDateString(),
          time: meeting.time,
          type: meeting.type,
          status: meeting.status,
          agenda: meeting.agenda
        }));
        setMeetings(transformedMeetings);
      } else {
        console.error('Failed to fetch meetings:', result.message);
        setMeetings([]);
      }
    } catch (error) {
      console.error('Error fetching intern meetings:', error);
      setMeetings([]);
    }
  };

  useEffect(() => {
    fetchInternTasks();
    fetchInternMeetings();
    setLoading(false);
  }, [user.empId]);

  // Update task status
  const handleTaskStatusUpdate = async (taskId: string, newStatus: 'Pending' | 'In Progress' | 'Completed') => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/mentor-requests/tasks/${taskId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: newStatus
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to update task status: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Update local state
        setTasks(prev => prev.map(task =>
          task.id === taskId ? { ...task, status: newStatus } : task
        ));
        alert(`Task marked as ${newStatus.toLowerCase()} successfully!`);
      } else {
        throw new Error(result.message || 'Failed to update task status');
      }
    } catch (error) {
      console.error('Error updating task status:', error);
      alert(`Failed to update task status: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="mx-auto h-12 w-12 text-red-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Data</h3>
        <p className="text-sm text-gray-600">{error}</p>
      </div>
    );
  }

  const tabs = [
    { id: 'tasks', label: 'My Tasks', icon: CheckCircle },
    { id: 'meetings', label: 'Meetings', icon: Calendar },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed':
        return 'bg-green-100 text-green-800';
      case 'In Progress':
        return 'bg-orange-100 text-orange-800';
      case 'Pending':
        return 'bg-gray-100 text-gray-800';
      case 'Scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'Cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High':
        return 'bg-red-100 text-red-800';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'Low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'In Progress':
        return <Clock className="h-4 w-4 text-orange-500" />;
      case 'Pending':
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
      case 'Scheduled':
        return <Calendar className="h-4 w-4 text-blue-500" />;
      default:
        return null;
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="flex items-center space-x-3 mb-6">
          <User className="h-8 w-8 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-800">My Internship Dashboard</h2>
        </div>

        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg mb-6">
          <p className="text-blue-700">
            Track your assigned tasks, view mentor feedback, and manage your meeting schedule. Stay organized and make the most of your internship experience.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 mb-6 bg-gray-100 p-1 rounded-lg overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tasks Tab */}
        {activeTab === 'tasks' && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-gray-700">Assigned Tasks</h3>
            <div className="space-y-4">
              {tasks.length === 0 ? (
                <div className="text-center py-12">
                  <CheckCircle className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Tasks Assigned</h3>
                  <p className="text-sm text-gray-600">
                    You don't have any tasks assigned yet. Your mentor will assign tasks when they're ready.
                  </p>
                </div>
              ) : (
                tasks.map(task => (
                <div key={task.id} className="bg-gray-50 rounded-lg p-6 hover:shadow-md transition-shadow duration-200">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="text-lg font-semibold text-gray-800">{task.title}</h4>
                        <span className={`px-2 py-1 text-xs rounded-full flex items-center space-x-1 ${getStatusColor(task.status)}`}>
                          {getStatusIcon(task.status)}
                          <span>{task.status}</span>
                        </span>
                        <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                      </div>
                      <p className="text-gray-600 mb-3">{task.description}</p>
                      <div className="text-sm text-gray-500">
                        <p><strong>Assigned by:</strong> {task.assignedBy}</p>
                        <p><strong>Due Date:</strong> {task.dueDate}</p>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      {task.status === 'Pending' && (
                        <button
                          onClick={() => handleTaskStatusUpdate(task.id, 'In Progress')}
                          className="px-3 py-1 bg-orange-600 text-white text-xs rounded-md hover:bg-orange-700 transition-colors duration-200"
                        >
                          Start Task
                        </button>
                      )}
                      {task.status === 'In Progress' && (
                        <button
                          onClick={() => handleTaskStatusUpdate(task.id, 'Completed')}
                          className="px-3 py-1 bg-green-600 text-white text-xs rounded-md hover:bg-green-700 transition-colors duration-200"
                        >
                          Mark Complete
                        </button>
                        )}
                      {task.status === 'Completed' && (
                        <span className="px-3 py-1 bg-green-100 text-green-800 text-xs rounded-md">
                          Completed
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
              )}
            </div>
          </div>
        )}

        {/* Meetings Tab */}
        {activeTab === 'meetings' && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-gray-700">Meeting Schedule</h3>
            <div className="space-y-4">
              {meetings.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Meetings Scheduled</h3>
                  <p className="text-sm text-gray-600">
                    You don't have any meetings scheduled yet. Your mentor will schedule meetings as needed.
                  </p>
                </div>
              ) : (
                meetings.map(meeting => (
                <div key={meeting.id} className="bg-gray-50 rounded-lg p-6 hover:shadow-md transition-shadow duration-200">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="text-lg font-semibold text-gray-800">{meeting.title}</h4>
                        <span className={`px-2 py-1 text-xs rounded-full flex items-center space-x-1 ${getStatusColor(meeting.status)}`}>
                          {getStatusIcon(meeting.status)}
                          <span>{meeting.status}</span>
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p><strong>Mentor:</strong> {meeting.mentor}</p>
                        <p><strong>Date & Time:</strong> {meeting.date} at {meeting.time}</p>
                        <p><strong>Type:</strong> {meeting.type}</p>
                        {meeting.agenda && (
                          <p><strong>Agenda:</strong> {meeting.agenda}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InternPersonalDashboard;