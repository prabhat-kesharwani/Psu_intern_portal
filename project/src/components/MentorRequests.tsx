import React, { useState, useEffect } from 'react';
import { ClipboardList, CheckCircle, XCircle, Clock, UserCheck, Mail, Phone, Users, UserPlus, Calendar } from 'lucide-react';

interface MentorRequest {
  _id: string;
  internName: string;
  internId: string;
  department: string;
  requestDate: string;
  status: 'pending' | 'approved' | 'rejected';
  internEmail: string;
  internPhone: string;
  course: string;
  institute: string;
  startDate: string;
  endDate: string;
  ldTeamMemberName: string;
  requestNotes?: string;
  assignedMentorName?: string;
  rejectionReason?: string;
}

interface DepartmentMentor {
  id: string;
  name: string;
  email: string;
  phone: string;
  experience: string;
  currentInterns: number;
  internAssignments: Array<{
    internName: string;
    internId: string;
    startDate: string;
    endDate: string;
  }>;
}

interface MentorRequestsProps {
  user: {
    name: string;
    department: string;
    empId: string;
  };
}

const MentorRequests: React.FC<MentorRequestsProps> = ({ user }) => {
  const [mentorRequests, setMentorRequests] = useState<MentorRequest[]>([]);
  const [departmentMentors, setDepartmentMentors] = useState<DepartmentMentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [selectedRequest, setSelectedRequest] = useState<MentorRequest | null>(null);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch mentor requests from API
  const fetchMentorRequests = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/mentor-requests/hod/${user.department}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch mentor requests: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        setMentorRequests(result.data);
      } else {
        throw new Error(result.message || 'Failed to fetch mentor requests');
      }
    } catch (error) {
      console.error('Error fetching mentor requests:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch mentor requests');
    } finally {
      setLoading(false);
    }
  };

  // Fetch department mentors from API
  const fetchDepartmentMentors = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/mentor-requests/department-mentors/${user.department}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch department mentors: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        setDepartmentMentors(result.data);
      } else {
        throw new Error(result.message || 'Failed to fetch department mentors');
      }
    } catch (error) {
      console.error('Error fetching department mentors:', error);
      // Don't set error state for mentors as it's not critical
    }
  };

  useEffect(() => {
    fetchMentorRequests();
    fetchDepartmentMentors();
  }, [user.department]);

  const handleAssignMentor = async (requestId: string, mentorName: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const mentor = departmentMentors.find(m => m.name === mentorName);
      if (!mentor) {
        throw new Error('Selected mentor not found');
      }

      const response = await fetch(`http://localhost:3001/api/mentor-requests/${requestId}/assign`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          mentorId: mentor.id,
          mentorName: mentor.name,
          mentorEmail: mentor.email
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to assign mentor: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Update local state
        setMentorRequests(prev => 
          prev.map(req => 
            req._id === requestId 
              ? { ...req, status: 'approved' as const, assignedMentorName: mentorName }
              : req
          )
        );
        
        // Update mentor's intern count
        setDepartmentMentors(prev => 
          prev.map(m => 
            m.name === mentorName 
              ? { ...m, currentInterns: m.currentInterns + 1 }
              : m
          )
        );
        
        alert(`Mentor ${mentorName} assigned successfully! L&D team will be notified to send approval letter to intern.`);
        setShowAssignmentModal(false);
        setSelectedRequest(null);
        
        // Refresh data
        fetchMentorRequests();
        fetchDepartmentMentors();
      } else {
        throw new Error(result.message || 'Failed to assign mentor');
      }
    } catch (error) {
      console.error('Error assigning mentor:', error);
      alert(error instanceof Error ? error.message : 'Failed to assign mentor. Please try again.');
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    try {
      const rejectionReason = prompt('Please provide a reason for rejecting this request:');
      if (!rejectionReason) {
        alert('Rejection reason is required.');
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/mentor-requests/${requestId}/reject`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ rejectionReason })
      });

      if (!response.ok) {
        throw new Error(`Failed to reject request: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Update local state
        setMentorRequests(prev => 
          prev.map(req => 
            req._id === requestId 
              ? { ...req, status: 'rejected' as const, rejectionReason }
              : req
          )
        );
        
        alert('Mentor request rejected. L&D team will be notified to inform the intern.');
        
        // Refresh data
        fetchMentorRequests();
      } else {
        throw new Error(result.message || 'Failed to reject request');
      }
    } catch (error) {
      console.error('Error rejecting request:', error);
      alert(error instanceof Error ? error.message : 'Failed to reject request. Please try again.');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getMentorAvailabilityColor = (mentor: DepartmentMentor) => {
    if (mentor.currentInterns === 0) return 'bg-green-100 text-green-800';
    return 'bg-blue-100 text-blue-800'; // All mentors with interns are shown in blue
  };

  const filteredRequests = mentorRequests.filter(request => {
    if (filter === 'all') return true;
    return request.status === filter;
  });

  const availableMentors = departmentMentors; // Removed capacity restriction - all mentors are available

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg">
          <div className="flex">
            <div className="flex-shrink-0">
              <XCircle className="h-5 w-5 text-red-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error Loading Data</h3>
              <p className="mt-1 text-sm text-red-700">{error}</p>
              <button
                onClick={fetchMentorRequests}
                className="mt-3 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-blue-100 rounded-full">
            <ClipboardList className="h-8 w-8 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Mentor Assignment Management</h1>
            <p className="text-gray-600">
              Review mentor requests from L&D team and assign mentors from {user.department} department
            </p>
          </div>
        </div>
      </div>

      {/* Department Mentors Overview */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Department Mentors</h2>
          <p className="text-sm text-gray-600">
            Available mentors in {user.department} department with current intern load
          </p>
        </div>
        <div className="p-6">
          {departmentMentors.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Mentors Found</h3>
              <p className="text-sm text-gray-600 mb-4">
                No mentors have been added to the {user.department} department yet.
              </p>
              <p className="text-xs text-gray-400">
                Please contact the L&D team to add mentors to your department.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {departmentMentors.map((mentor) => (
                <div key={mentor.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">{mentor.name}</h3>
                      <p className="text-sm text-gray-600">{mentor.experience} experience</p>
                    </div>
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getMentorAvailabilityColor(mentor)}`}>
                      {mentor.currentInterns} interns
                    </span>
                  </div>
                  
                  <div className="space-y-2 text-sm text-gray-600 mb-3">
                    <div className="flex items-center space-x-2">
                      <Mail className="h-4 w-4 text-gray-400" />
                      <span>{mentor.email}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <span>{mentor.phone}</span>
                    </div>
                  </div>

                  {mentor.internAssignments.length > 0 && (
                    <div className="border-t pt-3">
                      <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                        <Users className="h-4 w-4 mr-2" />
                        Current Interns
                      </h4>
                      <div className="space-y-2">
                        {mentor.internAssignments.map((assignment, index) => (
                          <div key={index} className="bg-gray-50 p-2 rounded text-xs">
                            <div className="font-medium text-gray-800">{assignment.internName}</div>
                            <div className="text-gray-600">
                              {assignment.startDate} to {assignment.endDate}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Removed capacity warning - no more capacity restrictions */}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mentor Requests */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Mentor Requests from L&D Team</h2>
          <p className="text-sm text-gray-600">
            Review and assign mentors for approved intern applications
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8 px-6">
            {[
              { key: 'all', label: 'All Requests', count: mentorRequests.length },
              { key: 'pending', label: 'Pending', count: mentorRequests.filter(r => r.status === 'pending').length },
              { key: 'approved', label: 'Approved', count: mentorRequests.filter(r => r.status === 'approved').length },
              { key: 'rejected', label: 'Rejected', count: mentorRequests.filter(r => r.status === 'rejected').length }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  filter === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
                <span className="ml-2 bg-gray-100 text-gray-900 py-0.5 px-2.5 rounded-full text-xs font-medium">
                  {tab.count}
                </span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {filteredRequests.length === 0 ? (
            <div className="text-center py-12">
              <ClipboardList className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No requests found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {filter === 'all' 
                  ? 'There are no mentor requests for your department.'
                  : `There are no ${filter} mentor requests.`
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((request) => (
                <div key={request._id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-4">
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <UserCheck className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{request.internName}</h3>
                          <p className="text-sm text-gray-600">
                            {request.internId} • {request.course} • {request.institute}
                          </p>
                        </div>
                        <div className="flex items-center">
                          {getStatusIcon(request.status)}
                          <span className={`ml-2 inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(request.status)}`}>
                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Intern Details</h4>
                          <div className="space-y-2 text-sm text-gray-600">
                            <div className="flex items-center space-x-2">
                              <Mail className="h-4 w-4 text-gray-400" />
                              <span>{request.internEmail}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Phone className="h-4 w-4 text-gray-400" />
                              <span>{request.internPhone}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Calendar className="h-4 w-4 text-gray-400" />
                              <span>{new Date(request.startDate).toLocaleDateString()} to {new Date(request.endDate).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Request Details</h4>
                          <div className="space-y-2 text-sm text-gray-600">
                            <div>
                              <span className="font-medium">L&D Team Member:</span> {request.ldTeamMemberName}
                            </div>
                            <div>
                              <span className="font-medium">Request Date:</span> {new Date(request.requestDate).toLocaleDateString()}
                            </div>
                            {request.assignedMentorName && (
                              <div>
                                <span className="font-medium">Assigned Mentor:</span> {request.assignedMentorName}
                              </div>
                            )}
                            {request.rejectionReason && (
                              <div>
                                <span className="font-medium">Rejection Reason:</span> {request.rejectionReason}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {request.requestNotes && (
                        <div className="mb-4">
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Request Notes</h4>
                          <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">
                            {request.requestNotes}
                          </p>
                        </div>
                      )}

                      {request.status === 'pending' && (
                        <div className="flex space-x-3 pt-4 border-t border-gray-200">
                          <button
                            onClick={() => {
                              setSelectedRequest(request);
                              setShowAssignmentModal(true);
                            }}
                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                          >
                            <UserPlus className="h-4 w-4 mr-2" />
                            Assign Mentor
                          </button>
                          <button
                            onClick={() => handleRejectRequest(request._id)}
                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Reject Request
                          </button>
                        </div>
                      )}

                      {request.status === 'approved' && (
                        <div className="pt-4 border-t border-gray-200">
                          <div className="flex items-center text-green-600">
                            <CheckCircle className="h-5 w-5 mr-2" />
                            <span className="text-sm font-medium">
                              Mentor {request.assignedMentorName} assigned. L&D team will send approval letter to intern.
                            </span>
                          </div>
                        </div>
                      )}

                      {request.status === 'rejected' && (
                        <div className="pt-4 border-t border-gray-200">
                          <div className="flex items-center text-red-600">
                            <XCircle className="h-5 w-5 mr-2" />
                            <span className="text-sm font-medium">
                              Request rejected. L&D team will inform the intern.
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mentor Assignment Modal */}
      {showAssignmentModal && selectedRequest && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Assign Mentor for {selectedRequest.internName}
                </h3>
                <button
                  onClick={() => {
                    setShowAssignmentModal(false);
                    setSelectedRequest(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>

              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-3">
                  Select a mentor from your department to assign to this intern:
                </p>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {availableMentors.map((mentor) => (
                    <div
                      key={mentor.id}
                      className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 cursor-pointer transition-colors"
                      onClick={() => handleAssignMentor(selectedRequest._id, mentor.name)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-gray-900">{mentor.name}</h4>
                          <p className="text-sm text-gray-600">
                            {mentor.experience} experience • {mentor.currentInterns} interns
                          </p>
                        </div>
                        <UserPlus className="h-5 w-5 text-blue-600" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {availableMentors.length === 0 && (
                <div className="text-center py-4 text-gray-500">
                  {departmentMentors.length === 0 ? (
                    <div>
                      <p className="mb-2">No mentors found in your department.</p>
                      <p className="text-sm text-gray-400">Please contact the L&D team to add mentors to the Information Technology department.</p>
                    </div>
                  ) : (
                    <p>No mentors available in your department at the moment.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MentorRequests;

