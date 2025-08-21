import React, { useState, useEffect } from 'react';
import { Users, FileText, Plus, Edit, Calendar, CheckCircle, AlertCircle, Search, Eye, Download, Award } from 'lucide-react';

interface User {
  empId: string;
  role: 'employee' | 'ld_team' | 'intern' | 'mentor' | 'hod';
  name: string;
  department: string;
}

interface MentorDashboardProps {
  user: User;
}

interface Intern {
  id: string;
  internId: string;
  name: string;
  department: string;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Completed';
  // Removed progress field - not needed
  email: string;
  phone: string;
  course: string;
  institute: string;
  assignedDate: string;
}

interface Task {
  id: string;
  internId: string;
  internName: string;
  title: string;
  description: string;
  dueDate: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  priority: 'Low' | 'Medium' | 'High';
  assignedBy: string;
}

interface ProjectSubmission {
  id: string;
  internId: string;
  internName: string;
  department: string;
  projectTitle: string;
  description?: string;
  submissionDate: string;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Rejected';
  fileUrl?: string;
  feedback?: string;
  grade?: string;
}

interface Meeting {
  id: string;
  internId: string;
  mentor: string;
  title: string;
  date: string;
  time: string;
  type: 'Weekly Review' | 'Project Discussion' | 'Feedback Session';
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  agenda?: string;
}

interface NOCRequest {
  id: string;
  internId: string;
  internName: string;
  department: string;
  projectTitle: string;
  projectStatus: string;
  requestDate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  rejectionReason?: string;
  certificateSent?: boolean;
}

const MentorDashboard: React.FC<MentorDashboardProps> = ({ user }) => {
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showMeetingForm, setShowMeetingForm] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectSubmission | null>(null);
  const [selectedIntern, setSelectedIntern] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [myInterns, setMyInterns] = useState<Intern[]>([]);
  const [projects, setProjects] = useState<ProjectSubmission[]>([]);
  const [nocRequests, setNocRequests] = useState<NOCRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch mentor's interns from API
  const fetchMentorInterns = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/mentor-requests/mentor/${user.empId}/interns`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch interns: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Transform the data to match our interface
        const transformedInterns = result.data.map((intern: any) => ({
          id: intern._id || intern.id,
          internId: intern.internId,
          name: intern.internName, // Backend returns internName
          department: intern.department,
          startDate: new Date(intern.startDate).toLocaleDateString(),
          endDate: new Date(intern.endDate).toLocaleDateString(),
          status: intern.status === 'approved' ? 'Active' : intern.status, // Use backend status
          email: intern.internEmail, // Backend returns internEmail
          phone: intern.internPhone, // Backend returns internPhone
          course: intern.course,
          institute: intern.institute,
          assignedDate: new Date(intern.requestDate).toLocaleDateString() // Backend returns requestDate
        }));
        
        // Debug logging
        console.log('Raw backend data:', result.data);
        console.log('Transformed interns:', transformedInterns);
        console.log('All interns:', transformedInterns);
        
        setMyInterns(transformedInterns);
      } else {
        throw new Error(result.message || 'Failed to fetch interns');
      }
    } catch (error) {
      console.error('Error fetching mentor interns:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch interns');
    } finally {
      setLoading(false);
    }
  };

  // Fetch mentor's projects from API
  const fetchMentorProjects = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/mentor-requests/mentor/${user.empId}/projects`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch projects: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Debug logging
        console.log('Raw backend projects data:', result.data);
        
        // Transform the data to match our interface
        const transformedProjects = result.data.map((project: any) => {
          const transformed = {
            id: project._id,
            internId: project.internId,
            internName: project.internName,
            department: project.department,
            projectTitle: project.projectTitle,
            description: project.description,
            submissionDate: new Date(project.submissionDate).toLocaleDateString(),
            status: project.status,
            fileUrl: project.fileUrl,
            feedback: project.feedback,
            grade: project.grade
          };
          
          // Debug logging for each project
          console.log('Project transformation:', {
            original: project,
            transformed: transformed
          });
          
          return transformed;
        });
        
        console.log('Final transformed projects:', transformedProjects);
        setProjects(transformedProjects);
      } else {
        console.error('Failed to fetch projects:', result.message);
        setProjects([]); // Set empty array instead of mock data
      }
    } catch (error) {
      console.error('Error fetching mentor projects:', error);
      setProjects([]); // Set empty array instead of mock data
    }
  };

  // Fetch mentor's tasks from API
  const fetchMentorTasks = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/tasks`, {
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
        const transformedTasks = result.data.tasks.map((task: any) => ({
          id: task._id,
          internId: task.internId,
          internName: task.internName,
          title: task.title,
          description: task.description,
          dueDate: new Date(task.dueDate).toLocaleDateString(),
          status: task.status,
          priority: task.priority,
          assignedBy: task.mentorName
        }));
        setTasks(transformedTasks);
      } else {
        console.error('Failed to fetch tasks:', result.message);
        setTasks([]);
      }
    } catch (error) {
      console.error('Error fetching mentor tasks:', error);
      setTasks([]);
    }
  };

  // Fetch mentor's NOC requests from API
  const fetchNOCRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/noc-requests/mentor/${user.empId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch NOC requests: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        const transformedRequests = result.data.map((request: any) => ({
          id: request._id,
          internId: request.internId,
          internName: request.internName,
          department: request.department,
          projectTitle: request.projectTitle,
          projectStatus: request.projectStatus,
          requestDate: new Date(request.requestDate).toLocaleDateString(),
          status: request.status,
          rejectionReason: request.rejectionReason,
          certificateSent: request.certificateSent
        }));
        setNocRequests(transformedRequests);
      } else {
        console.error('Failed to fetch NOC requests:', result.message);
        setNocRequests([]);
      }
    } catch (error) {
      console.error('Error fetching NOC requests:', error);
      setNocRequests([]);
    }
  };

  useEffect(() => {
    fetchMentorInterns();
    fetchMentorProjects();
    fetchMentorTasks();
    fetchNOCRequests();
  }, [user.empId]);

  const [tasks, setTasks] = useState<Task[]>([]); // Initialize as empty array - no demo data

  const [taskForm, setTaskForm] = useState({
    internId: '',
    title: '',
    description: '',
    dueDate: '',
    priority: 'Medium' as 'Low' | 'Medium' | 'High',
  });

  const [meetingForm, setMeetingForm] = useState({
    internId: '',
    title: '',
    date: '',
    time: '',
    type: 'Weekly Review' as const,
    agenda: '',
  });

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (taskForm.internId && taskForm.title && taskForm.description && taskForm.dueDate) {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('No authentication token found');
        }

        const internName = myInterns.find(intern => intern.internId === taskForm.internId)?.name || '';
        
        const response = await fetch('http://localhost:3001/api/tasks', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            internId: taskForm.internId,
            internName,
            title: taskForm.title,
            description: taskForm.description,
            dueDate: taskForm.dueDate,
            priority: taskForm.priority
          })
        });

        if (!response.ok) {
          throw new Error(`Failed to assign task: ${response.statusText}`);
        }

        const result = await response.json();
        if (result.success) {
          // Add the new task to local state
          const newTask: Task = {
            id: result.data._id,
            internId: taskForm.internId,
            internName,
            title: taskForm.title,
            description: taskForm.description,
            dueDate: taskForm.dueDate,
            status: 'Pending',
            priority: taskForm.priority,
            assignedBy: user.name
          };
          
          setTasks(prev => [...prev, newTask]);
          
          // Reset form
          setTaskForm({
            internId: '',
            title: '',
            description: '',
            dueDate: '',
            priority: 'Medium',
          });
          setShowTaskForm(false);
          alert('Task assigned successfully!');
        } else {
          throw new Error(result.message || 'Failed to assign task');
        }
      } catch (error) {
        console.error('Error assigning task:', error);
        alert(`Failed to assign task: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  };

  const handleMeetingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (meetingForm.internId && meetingForm.title && meetingForm.date && meetingForm.time) {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('No authentication token found');
        }

        const internName = myInterns.find(intern => intern.internId === meetingForm.internId)?.name || '';
        
        const response = await fetch('http://localhost:3001/api/mentor-requests/meetings', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            internId: meetingForm.internId,
            internName,
            title: meetingForm.title,
            date: meetingForm.date,
            time: meetingForm.time,
            type: meetingForm.type,
            agenda: meetingForm.agenda
          })
        });

        if (!response.ok) {
          throw new Error(`Failed to schedule meeting: ${response.statusText}`);
        }

        const result = await response.json();
        if (result.success) {
          // Reset form
          setMeetingForm({
            internId: '',
            title: '',
            date: '',
            time: '',
            type: 'Weekly Review',
            agenda: '',
          });
          setShowMeetingForm(false);
          alert('Meeting scheduled successfully!');
        } else {
          throw new Error(result.message || 'Failed to schedule meeting');
        }
      } catch (error) {
        console.error('Error scheduling meeting:', error);
        alert(`Failed to schedule meeting: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  };

  const handleProjectStatusUpdate = async (projectId: string, status: 'Approved' | 'Rejected', feedback?: string, grade?: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/mentor-requests/projects/${projectId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status,
          feedback,
          grade,
          rejectionReason: status === 'Rejected' ? feedback : undefined
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to update project status: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Update local state
        setProjects(prev => prev.map(project => 
          project.id === projectId 
            ? { ...project, status, feedback, grade }
            : project
        ));
        setShowProjectModal(false);
        setSelectedProject(null);
        alert(`Project ${status.toLowerCase()} successfully!`);
      } else {
        throw new Error(result.message || 'Failed to update project status');
      }
    } catch (error) {
      console.error('Error updating project status:', error);
      alert(`Failed to update project status: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleViewProject = (project: ProjectSubmission) => {
    console.log('View project clicked:', project);
    console.log('Project fileUrl:', project.fileUrl);
    setSelectedProject(project);
    setShowProjectModal(true);
  };

  const handleDownloadProject = (fileUrl: string | undefined, projectTitle: string) => {
    console.log('Download project called with:', { fileUrl, projectTitle });
    if (!fileUrl) {
      console.log('No fileUrl provided, showing alert');
      alert('No file available for download');
      return;
    }

    try {
      // Create the full URL to the backend
      const fullUrl = `http://localhost:3001${fileUrl}`;
      
      // Create a temporary anchor element to trigger download
      const link = document.createElement('a');
      link.href = fullUrl;
      link.download = `${projectTitle}.pdf`;
      link.target = '_blank';
      
      // Add authorization header if needed
      const token = localStorage.getItem('token');
      if (token) {
        // For authenticated downloads, we'll open in a new tab
        window.open(fullUrl, '_blank');
      } else {
        // Fallback to direct download
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      console.error('Error downloading project:', error);
      alert('Failed to download project file');
    }
  };

  const handleViewProjectFile = (fileUrl: string | undefined) => {
    console.log('View project file called with fileUrl:', fileUrl);
    if (!fileUrl) {
      console.log('No fileUrl provided, showing alert');
      alert('No file available to view');
      return;
    }

    try {
      // Create the full URL to the backend
      const fullUrl = `http://localhost:3001${fileUrl}`;
      
      // Open the file in a new tab for viewing
      window.open(fullUrl, '_blank');
    } catch (error) {
      console.error('Error viewing project file:', error);
      alert('Failed to open project file');
    }
  };

  const handleNOCRequest = async () => {
    if (!selectedIntern) {
      alert('Please select an intern first');
      return;
    }

    // Find the selected intern's approved project
    const internProject = projects.find(project => 
      project.internId === selectedIntern && 
      (project.status === 'Approved' || project.status === 'Under Review')
    );

    if (!internProject) {
      alert('Selected intern does not have an approved or under review project. Please ensure the project is approved first.');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      // Debug logging
      console.log('Submitting NOC request with data:', {
        internId: selectedIntern,
        projectId: internProject.id,
        internProject: internProject
      });

      const response = await fetch('http://localhost:3001/api/noc-requests', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          internId: selectedIntern,
          projectId: internProject.id
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to submit NOC request: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        alert('NOC request submitted successfully! L&D team will be notified.');
        setSelectedIntern('');
        fetchNOCRequests(); // Refresh the NOC requests list
      } else {
        throw new Error(result.message || 'Failed to submit NOC request');
      }
    } catch (error) {
      console.error('Error submitting NOC request:', error);
      alert(`Failed to submit NOC request: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-800';
      case 'Completed':
        return 'bg-blue-100 text-blue-800';
      case 'Pending':
        return 'bg-gray-100 text-gray-800';
      case 'In Progress':
        return 'bg-orange-100 text-orange-800';
      case 'Submitted':
        return 'bg-blue-100 text-blue-800';
      case 'Under Review':
        return 'bg-yellow-100 text-yellow-800';
      case 'Approved':
        return 'bg-green-100 text-green-800';
      case 'Rejected':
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

  const filteredSubmissions = projects.filter(submission =>
    submission.internName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    submission.projectTitle.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="flex items-center space-x-3 mb-6">
          <Users className="h-8 w-8 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-800">Mentor Dashboard</h2>
        </div>

        <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-lg mb-6">
          <p className="text-green-700">
            Welcome, {user.name}! Manage your assigned interns, track their progress, and review their project submissions.
          </p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <AlertCircle className="h-5 w-5 text-red-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Error Loading Data</h3>
                <p className="mt-1 text-sm text-red-700">{error}</p>
                <button
                  onClick={fetchMentorInterns}
                  className="mt-3 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Content - Only show when not loading and no errors */}
        {!loading && !error && (
          <>
            {/* All Assignments Section */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-700">My Interns</h3>
                <div className="flex space-x-2">
                  <button 
                    onClick={() => setShowTaskForm(true)}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Assign Task</span>
                  </button>
                  <button 
                    onClick={() => setShowMeetingForm(true)}
                    className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
                  >
                    <Calendar className="h-4 w-4" />
                    <span>Schedule Meeting</span>
                  </button>
                </div>
              </div>

              {/* Interns List */}
              <div className="grid lg:grid-cols-2 gap-6">
                {myInterns.length === 0 ? (
                  <div className="col-span-2 text-center py-12">
                    <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Interns Assigned</h3>
                    <p className="text-sm text-gray-600">
                      You don't have any interns assigned yet. The HOD will assign interns to you when mentor requests are approved.
                    </p>
                  </div>
                ) : (
                  myInterns.map(intern => (
                  <div key={intern.id} className="bg-gray-50 rounded-lg p-6 hover:shadow-md transition-shadow duration-200">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h4 className="font-semibold text-gray-800">{intern.name}</h4>
                        <p className="text-sm text-gray-600">{intern.internId}</p>
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(intern.status)}`}>
                        {intern.status}
                      </span>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600">
                      <p><strong>Department:</strong> {intern.department}</p>
                      <p><strong>Duration:</strong> {intern.startDate} to {intern.endDate}</p>
                      <p><strong>Email:</strong> {intern.email}</p>
                      <p><strong>Phone:</strong> {intern.phone}</p>
                      {/* Removed fake progress display - only show real data */}
                    </div>
                  </div>
                ))
                )}
              </div>

              {/* Assigned Tasks */}
              <div>
                <h4 className="text-lg font-semibold text-gray-700 mb-4">Assigned Tasks</h4>
                <div className="space-y-4">
                  {tasks.map(task => (
                    <div key={task.id} className="bg-white border rounded-lg p-4">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h5 className="font-semibold text-gray-800">{task.title}</h5>
                            <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(task.status)}`}>
                              {task.status}
                            </span>
                            <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(task.priority)}`}>
                              {task.priority}
                            </span>
                          </div>
                          <p className="text-gray-600 mb-2">{task.description}</p>
                          <div className="text-sm text-gray-500">
                            <p><strong>Assigned to:</strong> {task.internName}</p>
                            <p><strong>Due Date:</strong> {task.dueDate}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Project Submissions Section */}
            <div className="space-y-6 mt-8">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-700">Project Submissions</h3>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Search submissions..."
                  />
                </div>
              </div>

              <div className="space-y-4">
                {filteredSubmissions.map(submission => (
                  <div key={submission.id} className="bg-gray-50 rounded-lg p-6 hover:shadow-md transition-shadow duration-200">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h4 className="text-lg font-semibold text-gray-800">{submission.projectTitle}</h4>
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(submission.status)}`}>
                            {submission.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                          <div>
                            <p><strong>Intern:</strong> {submission.internName}</p>
                            <p><strong>ID:</strong> {submission.internId}</p>
                            <p><strong>Department:</strong> {submission.department}</p>
                          </div>
                          <div>
                            <p><strong>Submitted:</strong> {submission.submissionDate}</p>
                            {submission.grade && (
                              <p><strong>Grade:</strong> {submission.grade}</p>
                            )}
                          </div>
                        </div>
                        {submission.description && (
                          <p className="text-gray-600 mt-2">{submission.description}</p>
                        )}
                        {submission.feedback && (
                          <div className="mt-3 p-3 bg-blue-50 rounded-md">
                            <p className="text-sm text-blue-800">
                              <strong>Feedback:</strong> {submission.feedback}
                            </p>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleViewProject(submission)}
                          className="flex items-center space-x-1 px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200"
                        >
                          <Eye className="h-4 w-4" />
                          <span>View Project</span>
                        </button>
                        {submission.status === 'Submitted' && (
                          <>
                            <button
                              onClick={() => handleProjectStatusUpdate(submission.id, 'Rejected', 'Project needs improvement. Please revise and resubmit.')}
                              className="flex items-center space-x-1 px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors duration-200"
                            >
                              <AlertCircle className="h-4 w-4" />
                              <span>Reject</span>
                            </button>
                            <button
                              onClick={() => handleProjectStatusUpdate(submission.id, 'Approved', 'Excellent work! Well-structured and comprehensive analysis.', 'A+')}
                              className="flex items-center space-x-1 px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors duration-200"
                            >
                              <CheckCircle className="h-4 w-4" />
                              <span>Approve</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {filteredSubmissions.length === 0 && (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No project submissions found.</p>
                </div>
              )}
            </div>

            {/* Task Assignment Form Modal */}
            {showTaskForm && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-lg max-w-2xl w-full">
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">Assign New Task</h3>
                    <form onSubmit={handleTaskSubmit} className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Select Intern <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={taskForm.internId}
                            onChange={(e) => setTaskForm(prev => ({ ...prev, internId: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          >
                            <option value="">Select Intern</option>
                            {myInterns.map(intern => (
                              <option key={intern.id} value={intern.internId}>{intern.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Priority
                          </label>
                          <select
                            value={taskForm.priority}
                            onChange={(e) => setTaskForm(prev => ({ ...prev, priority: e.target.value as 'Low' | 'Medium' | 'High' }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Task Title <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={taskForm.title}
                            onChange={(e) => setTaskForm(prev => ({ ...prev, title: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter task title"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Due Date <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="date"
                            value={taskForm.dueDate}
                            onChange={(e) => setTaskForm(prev => ({ ...prev, dueDate: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Task Description <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          value={taskForm.description}
                          onChange={(e) => setTaskForm(prev => ({ ...prev, description: e.target.value }))}
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Enter task description"
                          required
                        />
                      </div>

                      <div className="flex justify-end space-x-3">
                        <button
                          type="button"
                          onClick={() => setShowTaskForm(false)}
                          className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors duration-200"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200"
                        >
                          Assign Task
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* Meeting Form Modal */}
            {showMeetingForm && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-lg max-w-2xl w-full">
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">Schedule Meeting</h3>
                    <form onSubmit={handleMeetingSubmit} className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Select Intern <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={meetingForm.internId}
                            onChange={(e) => setMeetingForm(prev => ({ ...prev, internId: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          >
                            <option value="">Select Intern</option>
                            {myInterns.map(intern => (
                              <option key={intern.id} value={intern.internId}>{intern.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Meeting Type
                          </label>
                          <select
                            value={meetingForm.type}
                            onChange={(e) => setMeetingForm(prev => ({ ...prev, type: e.target.value as any }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="Weekly Review">Weekly Review</option>
                            <option value="Project Discussion">Project Discussion</option>
                            <option value="Feedback Session">Feedback Session</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Meeting Title <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={meetingForm.title}
                            onChange={(e) => setMeetingForm(prev => ({ ...prev, title: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Meeting title"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="date"
                            value={meetingForm.date}
                            onChange={(e) => setMeetingForm(prev => ({ ...prev, date: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Time <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="time"
                            value={meetingForm.time}
                            onChange={(e) => setMeetingForm(prev => ({ ...prev, time: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Agenda
                        </label>
                        <textarea
                          value={meetingForm.agenda}
                          onChange={(e) => setMeetingForm(prev => ({ ...prev, agenda: e.target.value }))}
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Meeting agenda (optional)"
                        />
                      </div>

                      <div className="flex justify-end space-x-3">
                        <button
                          type="button"
                          onClick={() => setShowMeetingForm(false)}
                          className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors duration-200"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-6 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
                        >
                          Schedule Meeting
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* Project View Modal */}
            {showProjectModal && selectedProject && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-2xl font-bold text-gray-800">Project Details</h3>
                      <button
                        onClick={() => setShowProjectModal(false)}
                        className="text-gray-500 hover:text-gray-700"
                      >
                        <AlertCircle className="h-6 w-6" />
                      </button>
                    </div>

                    <div className="space-y-6">
                      <div className="bg-blue-50 rounded-lg p-6">
                        <h4 className="text-lg font-semibold text-blue-800 mb-4">Project Information</h4>
                        <div className="grid md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <p><strong>Title:</strong> {selectedProject.projectTitle}</p>
                            <p><strong>Intern:</strong> {selectedProject.internName}</p>
                            <p><strong>ID:</strong> {selectedProject.internId}</p>
                          </div>
                          <div>
                            <p><strong>Department:</strong> {selectedProject.department}</p>
                            <p><strong>Submitted:</strong> {selectedProject.submissionDate}</p>
                            <p><strong>Status:</strong> {selectedProject.status}</p>
                          </div>
                        </div>
                        {selectedProject.description && (
                          <div className="mt-4">
                            <p><strong>Description:</strong></p>
                            <p className="text-gray-700 mt-1">{selectedProject.description}</p>
                          </div>
                        )}
                      </div>

                      <div className="bg-gray-50 rounded-lg p-6">
                        <h4 className="text-lg font-semibold text-gray-800 mb-4">Project File</h4>
                        <div className="flex items-center space-x-4">
                          <FileText className="h-8 w-8 text-red-500" />
                          <div>
                            <p className="font-medium text-gray-800">Project Report</p>
                            <p className="text-sm text-gray-600">{selectedProject.fileUrl}</p>
                          </div>
                          <div className="flex space-x-2">
                            <button 
                              onClick={() => handleViewProjectFile(selectedProject.fileUrl)}
                              className="flex items-center space-x-1 px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors duration-200"
                            >
                              <Eye className="h-4 w-4" />
                              <span>View</span>
                            </button>
                            <button 
                              onClick={() => handleDownloadProject(selectedProject.fileUrl, selectedProject.projectTitle)}
                              className="flex items-center space-x-1 px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200"
                            >
                              <Download className="h-4 w-4" />
                              <span>Download</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {selectedProject.status === 'Submitted' && (
                        <div className="flex justify-end space-x-4 pt-4 border-t">
                          <button
                            onClick={() => handleProjectStatusUpdate(selectedProject.id, 'Rejected', 'Project needs improvement. Please revise and resubmit.')}
                            className="flex items-center space-x-2 px-6 py-3 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors duration-200"
                          >
                            <AlertCircle className="h-4 w-4" />
                            <span>Reject Project</span>
                          </button>
                          <button
                            onClick={() => handleProjectStatusUpdate(selectedProject.id, 'Approved', 'Excellent work! Well-structured and comprehensive analysis.', 'A+')}
                            className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors duration-200"
                          >
                            <CheckCircle className="h-4 w-4" />
                            <span>Approve Project</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* NOC for Completion Section */}
            <div className="space-y-6 mt-8">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-700 flex items-center space-x-2">
                  <Award className="h-5 w-5 text-purple-600" />
                  <span>NOC for Completion</span>
                </h3>
              </div>

              {/* New NOC Request Form */}
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-6">
                <h4 className="text-md font-semibold text-purple-800 mb-4">Submit NOC Request for Completion Certificate</h4>
                <div className="grid md:grid-cols-2 gap-4 items-end">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Select Intern <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={selectedIntern}
                      onChange={(e) => setSelectedIntern(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                    >
                      <option value="">Select Intern</option>
                      {myInterns.map(intern => (
                        <option key={intern.id} value={intern.internId}>{intern.name}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={handleNOCRequest}
                    disabled={!selectedIntern}
                    className="px-6 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  >
                    <Award className="h-4 w-4" />
                    <span>Send NOC</span>
                  </button>
                </div>
                <p className="text-sm text-purple-700 mt-3">
                  <strong>Note:</strong> This will notify the L&D department that the internship is completed and they can issue a completion certificate.
                </p>
              </div>

              {/* Existing NOC Requests */}
              <div>
                <h4 className="text-md font-semibold text-gray-700 mb-4">Previous NOC Requests</h4>
                <div className="space-y-4">
                  {nocRequests.map(request => (
                    <div key={request.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h5 className="font-semibold text-gray-800">{request.internName}</h5>
                            <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(request.status)}`}>
                              {request.status}
                            </span>
                            {request.certificateSent && (
                              <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                                Certificate Sent
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                            <div>
                              <p><strong>Intern ID:</strong> {request.internId}</p>
                              <p><strong>Department:</strong> {request.department}</p>
                              <p><strong>Project:</strong> {request.projectTitle}</p>
                            </div>
                            <div>
                              <p><strong>Request Date:</strong> {request.requestDate}</p>
                              <p><strong>Project Status:</strong> {request.projectStatus}</p>
                              {request.rejectionReason && (
                                <p><strong>Rejection Reason:</strong> {request.rejectionReason}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {nocRequests.length === 0 && (
                  <div className="text-center py-8">
                    <Award className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No NOC requests submitted yet.</p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default MentorDashboard;