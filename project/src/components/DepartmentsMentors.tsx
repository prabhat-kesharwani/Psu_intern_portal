import React, { useState, useEffect } from 'react';
import { Users, UserPlus } from 'lucide-react';
import { mentorAPI, internAPI } from '../utils/api';

interface Mentor {
  id: string;
  name: string;
  department: string;
  email: string;
  phone: string;
  availability: 'Available' | 'Busy' | 'Unavailable';
  experience: string;
  currentInterns: number;
  maxCapacity: number;
  internDurations: Array<{
    internName: string;
    startDate: string;
    endDate: string;
  }>;
}

interface InternApplication {
  id: string;
  internId: string;
  name: string;
  email: string;
  phone: string;
  course: string;
  institute: string;
  department: string;
  startDate: string;
  endDate: string;
  status: 'Approved';
}

const DepartmentsMentors: React.FC = () => {
  const [activeTab, setActiveTab] = useState('assign');
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [approvedInterns, setApprovedInterns] = useState<InternApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch data on component mount
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch mentors and approved interns in parallel
      const [mentorsResponse, internsResponse] = await Promise.all([
        mentorAPI.getMentors(),
        internAPI.getInterns({ status: 'APPROVED' })
      ]);

      if (mentorsResponse.success && mentorsResponse.data) {
        const availabilityMap: Record<string, 'Available' | 'Busy' | 'Unavailable'> = {
          AVAILABLE: 'Available',
          BUSY: 'Busy',
          UNAVAILABLE: 'Unavailable',
        };

        // Transform mentor data safely
        const sourceMentors: any[] = Array.isArray(mentorsResponse.data) ? mentorsResponse.data : [];
        const transformedMentors: Mentor[] = sourceMentors
          .filter(Boolean)
          .map((mentor: any) => ({
            id: String(mentor._id || mentor.id || ''),
            name: String(mentor.name || ''),
            department: String(mentor.department || ''),
            email: String(mentor.email || ''),
            phone: String(mentor.phone || ''),
            availability: availabilityMap[String(mentor.availability)] || 'Available',
            experience: String(mentor.experience || ''),
            currentInterns: Number(mentor.currentInterns ?? 0),
            maxCapacity: Number(mentor.maxCapacity ?? 3),
            internDurations: Array.isArray(mentor.assignments)
              ? mentor.assignments
                  .filter((a: any) => a && a.intern)
                  .map((assignment: any) => ({
                    internName: String(assignment.intern?.name || 'Unknown'),
                    startDate: assignment.intern?.startDate
                      ? new Date(assignment.intern.startDate).toISOString().split('T')[0]
                      : '',
                    endDate: assignment.intern?.endDate
                      ? new Date(assignment.intern.endDate).toISOString().split('T')[0]
                      : '',
                  }))
              : [],
          }));
        setMentors(transformedMentors);
      }

      if (internsResponse.success && internsResponse.data) {
        // Backend returns { interns, pagination }
        const internsPayload: any[] = Array.isArray(internsResponse.data)
          ? internsResponse.data
          : (internsResponse.data as any)?.interns || [];

        const transformedInterns: InternApplication[] = internsPayload
          .filter(Boolean)
          .map((intern: any) => ({
            id: String(intern._id || intern.id || ''),
            internId: String(intern.internId || ''),
            name: String(intern.name || ''),
            email: String(intern.email || ''),
            phone: String(intern.phone || ''),
            course: String(intern.course || ''),
            institute: String(intern.institute || ''),
            department: String(intern.department || ''),
            startDate: String(intern.startDate || ''),
            endDate: String(intern.endDate || ''),
            status: 'Approved' as const,
          }));
        setApprovedInterns(transformedInterns);
      }
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const [assignForm, setAssignForm] = useState({
    internId: '',
    department: '',
    college: '',
    startDate: '',
    endDate: '',
  });

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (assignForm.internId && assignForm.department) {
      try {
        const selectedIntern = approvedInterns.find(intern => intern.internId === assignForm.internId);
        if (!selectedIntern) {
          alert('Selected intern not found. Please try again.');
          return;
        }

        const token = localStorage.getItem('token');
        if (!token) {
          alert('Authentication token not found. Please log in again.');
          return;
        }

        // Get request notes from user
        const requestNotes = prompt('Please provide any additional notes for the HOD (optional):') || '';

        const requestData = {
          internId: selectedIntern.internId,
          internName: selectedIntern.name,
          internEmail: selectedIntern.email || 'no-email@example.com',
          internPhone: selectedIntern.phone || 'N/A',
          course: selectedIntern.course || 'N/A',
          institute: selectedIntern.institute || 'N/A',
          college: assignForm.college,
          department: assignForm.department,
          startDate: assignForm.startDate,
          endDate: assignForm.endDate,
          requestNotes
        };
        
        console.log('🔍 DEBUG: Submitting mentor request with data:', requestData);
        console.log('🔍 DEBUG: College field value:', assignForm.college);

        const response = await fetch('http://localhost:3001/api/mentor-requests', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestData)
        });

        if (!response.ok) {
          throw new Error(`Failed to submit mentor request: ${response.statusText}`);
        }

        const result = await response.json();
        console.log('🔍 DEBUG: Mentor request submission response:', result);
        
        if (result.success) {
          alert(`Mentor request submitted successfully!\nIntern: ${selectedIntern.name}\nDepartment: ${assignForm.department}\n\nThe request has been sent to the HOD for mentor assignment. You will receive an email notification once the mentor is assigned.`);
          setAssignForm({ internId: '', department: '', college: '', startDate: '', endDate: '' });
        } else {
          throw new Error(result.message || 'Failed to submit mentor request');
        }
      } catch (error) {
        console.error('Error submitting mentor request:', error);
        alert(error instanceof Error ? error.message : 'Failed to submit mentor request. Please try again.');
      }
    }
  };

  const handleDeleteMentor = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this mentor?')) {
      try {
        const response = await mentorAPI.deleteMentor(id);
        
        if (response.success) {
          setMentors(prev => prev.filter(mentor => mentor.id !== id));
          alert('Mentor deleted successfully!');
        } else {
          alert('Failed to delete mentor. Please try again.');
        }
      } catch (error: any) {
        console.error('Error deleting mentor:', error);
        alert('Error deleting mentor: ' + error.message);
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="flex items-center space-x-3 mb-6">
          <Users className="h-8 w-8 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-800">Departments & Mentors</h2>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 mb-6 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('assign')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
              activeTab === 'assign'
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span>Request Mentors</span>
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading data...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg mb-6">
            <p className="text-red-700">{error}</p>
            <button 
              onClick={fetchData}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Assign Mentors Tab */}
        {!loading && !error && activeTab === 'assign' && (
          <div className="space-y-6">
            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-blue-800 mb-2">Request Mentor Assignment</h3>
              <p className="text-blue-700">
                Select an approved intern and request mentor assignment. The request will be sent to the HOD for approval.
              </p>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Select Approved Intern <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={assignForm.internId}
                    onChange={(e) => {
                      const selectedIntern = approvedInterns.find(intern => intern.internId === e.target.value);
                      setAssignForm(prev => ({ 
                        ...prev, 
                        internId: e.target.value,
                        department: selectedIntern?.department || ''
                      }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Intern</option>
                    {approvedInterns.map(intern => (
                      <option key={intern.id} value={intern.internId}>
                        {intern.name} ({intern.internId}) - {intern.department}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Department <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={assignForm.department}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                    placeholder="Auto-filled based on intern selection"
                    disabled
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    College/University <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={assignForm.college}
                    onChange={(e) => setAssignForm(prev => ({ ...prev, college: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter college/university name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={assignForm.startDate}
                    onChange={(e) => setAssignForm(prev => ({ ...prev, startDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={assignForm.endDate}
                    onChange={(e) => setAssignForm(prev => ({ ...prev, endDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              {assignForm.department && (
                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg">
                  <h4 className="font-semibold text-blue-800 mb-2 flex items-center">
                    <Users className="h-5 w-5 mr-2" />
                    Intern Information & Mentor Assignment Process
                  </h4>
                  <div className="text-blue-700 space-y-2">
                    {assignForm.internId && (
                      <div className="mb-4 p-3 bg-blue-100 rounded-lg">
                        <h5 className="font-semibold mb-2">Intern's Preferred Dates:</h5>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="font-medium">Preferred Start:</span> {approvedInterns.find(intern => intern.internId === assignForm.internId)?.startDate || 'Not specified'}
                          </div>
                          <div>
                            <span className="font-medium">Preferred End:</span> {approvedInterns.find(intern => intern.internId === assignForm.internId)?.endDate || 'Not specified'}
                          </div>
                        </div>
                        <p className="text-xs mt-2 text-blue-600">
                          <strong>Note:</strong> The dates you select below will be the final assigned dates for the internship.
                        </p>
                      </div>
                    )}
                    <p className="text-sm">
                      <strong>Step 1:</strong> L&D team submits mentor request to HOD
                    </p>
                    <p className="text-sm">
                      <strong>Step 2:</strong> HOD receives email notification about the request
                    </p>
                    <p className="text-sm">
                      <strong>Step 3:</strong> HOD reviews department mentors and assigns appropriate mentor
                    </p>
                    <p className="text-sm">
                      <strong>Step 4:</strong> L&D team gets notification and sends approval letter to intern
                    </p>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!assignForm.internId || !assignForm.department || !assignForm.college || !assignForm.startDate || !assignForm.endDate}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 ${
                    assignForm.internId && assignForm.department && assignForm.college && assignForm.startDate && assignForm.endDate
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                  }`}
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Submit Mentor Request to HOD</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default DepartmentsMentors;