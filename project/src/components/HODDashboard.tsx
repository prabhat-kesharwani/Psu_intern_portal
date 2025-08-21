import React, { useState, useEffect } from 'react';
import { Users, CheckCircle, XCircle, Clock, Building2, UserCheck } from 'lucide-react';

interface MentorRequest {
  id: string;
  internName: string;
  internId: string;
  department: string;
  requestedMentor: string;
  requestDate: string;
  status: 'pending' | 'approved' | 'rejected';
  internEmail: string;
  internPhone: string;
  course: string;
  institute: string;
  startDate: string;
  endDate: string;
}

interface HODDashboardProps {
  user: {
    name: string;
    department: string;
    empId: string;
  };
}

const HODDashboard: React.FC<HODDashboardProps> = ({ user }) => {
  const [mentorRequests, setMentorRequests] = useState<MentorRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<MentorRequest | null>(null);

  // Mock data for demonstration - replace with actual API calls
  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      const mockRequests: MentorRequest[] = [
        {
          id: '1',
          internName: 'Rahul Kumar',
          internId: 'IOCL-2024001',
          department: user.department,
          requestedMentor: 'Ms. Priya Sharma',
          requestDate: '2025-08-12',
          status: 'pending',
          internEmail: 'rahul.kumar@college.edu',
          internPhone: '+91-9876543210',
          course: 'Computer Science Engineering',
          institute: 'IIT Delhi',
          startDate: '2025-01-15',
          endDate: '2025-07-15'
        },
        {
          id: '2',
          internName: 'Anjali Singh',
          internId: 'IOCL-2024002',
          department: user.department,
          requestedMentor: 'Mr. Amit Patel',
          requestDate: '2025-08-11',
          status: 'pending',
          internEmail: 'anjali.singh@college.edu',
          internPhone: '+91-9876543211',
          course: 'Information Technology',
          institute: 'NIT Surat',
          startDate: '2025-01-20',
          endDate: '2025-07-20'
        }
      ];
      setMentorRequests(mockRequests);
      setLoading(false);
    }, 1000);
  }, [user.department]);

  const handleApproveRequest = async (requestId: string) => {
    try {
      // TODO: Make API call to approve mentor request
      console.log('Approving mentor request:', requestId);
      
      // Update local state
      setMentorRequests(prev => 
        prev.map(req => 
          req.id === requestId 
            ? { ...req, status: 'approved' as const }
            : req
        )
      );
      
      // TODO: Send notification to L&D team
      alert('Mentor request approved! L&D team will be notified.');
      
    } catch (error) {
      console.error('Error approving request:', error);
      alert('Failed to approve request. Please try again.');
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    try {
      // TODO: Make API call to reject mentor request
      console.log('Rejecting mentor request:', requestId);
      
      // Update local state
      setMentorRequests(prev => 
        prev.map(req => 
          req.id === requestId 
            ? { ...req, status: 'rejected' as const }
            : req
        )
      );
      
      // TODO: Send notification to L&D team
      alert('Mentor request rejected. L&D team will be notified.');
      
    } catch (error) {
      console.error('Error rejecting request:', error);
      alert('Failed to reject request. Please try again.');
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-blue-100 rounded-full">
            <Users className="h-8 w-8 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">HOD Dashboard</h1>
            <p className="text-gray-600">
              Welcome back, {user.name} • {user.department} Department
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 rounded-full">
              <Clock className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Requests</p>
              <p className="text-2xl font-bold text-gray-900">
                {mentorRequests.filter(r => r.status === 'pending').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-full">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Approved</p>
              <p className="text-2xl font-bold text-gray-900">
                {mentorRequests.filter(r => r.status === 'approved').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-full">
              <Building2 className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Requests</p>
              <p className="text-2xl font-bold text-gray-900">{mentorRequests.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Mentor Requests */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Mentor Requests</h2>
          <p className="text-sm text-gray-600">
            Review and approve mentor assignments for interns in your department
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Intern Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Requested Mentor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Request Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {mentorRequests.map((request) => (
                <tr key={request.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <UserCheck className="h-5 w-5 text-blue-600" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {request.internName}
                        </div>
                        <div className="text-sm text-gray-500">
                          {request.internId} • {request.course}
                        </div>
                        <div className="text-xs text-gray-400">
                          {request.institute}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{request.requestedMentor}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{request.requestDate}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {getStatusIcon(request.status)}
                      <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(request.status)}`}>
                        {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {request.status === 'pending' && (
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleApproveRequest(request.id)}
                          className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Approve
                        </button>
                        <button
                          onClick={() => handleRejectRequest(request.id)}
                          className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                        >
                          <XCircle className="h-3 w-3 mr-1" />
                          Reject
                        </button>
                      </div>
                    )}
                    {request.status !== 'pending' && (
                      <span className="text-gray-400">No actions available</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {mentorRequests.length === 0 && (
          <div className="text-center py-12">
            <Users className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No mentor requests</h3>
            <p className="mt-1 text-sm text-gray-500">
              There are currently no pending mentor requests for your department.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HODDashboard;
