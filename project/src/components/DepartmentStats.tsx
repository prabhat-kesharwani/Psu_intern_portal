import React, { useState, useEffect } from 'react';
import { BarChart3, Users, UserCheck, Clock, CheckCircle, XCircle, TrendingUp, ClipboardList } from 'lucide-react';

interface DepartmentStats {
  totalRequests: number;
  pendingRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
  totalInterns: number;
  activeInterns: number;
  totalMentors: number;
  availableMentors: number;
  breakdown: Array<{
    _id: string;
    count: number;
  }>;
}

interface DepartmentStatsProps {
  user: {
    name: string;
    department: string;
    empId: string;
  };
}

const DepartmentStats: React.FC<DepartmentStatsProps> = ({ user }) => {
  const [stats, setStats] = useState<DepartmentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch department statistics from API
  const fetchDepartmentStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/mentor-requests/stats/${user.department}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch department statistics: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Only show real data from the API - no mock data
        setStats(result.data);
      } else {
        throw new Error(result.message || 'Failed to fetch department statistics');
      }
    } catch (error) {
      console.error('Error fetching department statistics:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch department statistics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartmentStats();
  }, [user.department]);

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
              <h3 className="text-sm font-medium text-red-800">Error Loading Statistics</h3>
              <p className="mt-1 text-sm text-red-700">{error}</p>
              <button
                onClick={fetchDepartmentStats}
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

  if (!stats) {
    return (
      <div className="text-center py-12">
        <BarChart3 className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">No statistics available</h3>
        <p className="mt-1 text-sm text-gray-500">
          There are no statistics available for your department at this time.
        </p>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'text-green-600';
      case 'rejected':
        return 'text-red-600';
      case 'pending':
        return 'text-yellow-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-blue-100 rounded-full">
            <BarChart3 className="h-8 w-8 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Department Statistics</h1>
            <p className="text-gray-600">
              Overview of {user.department} department performance and mentor request status
            </p>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Requests */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-full">
              <ClipboardList className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Requests</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalRequests}</p>
            </div>
          </div>
        </div>

        {/* Pending Requests */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 rounded-full">
              <Clock className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-semibold text-yellow-600">{stats.pendingRequests}</p>
            </div>
          </div>
        </div>

        {/* Approved Requests */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-full">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Approved</p>
              <p className="text-2xl font-semibold text-green-600">{stats.approvedRequests}</p>
            </div>
          </div>
        </div>

        {/* Rejected Requests */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-red-100 rounded-full">
              <XCircle className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Rejected</p>
              <p className="text-2xl font-semibold text-red-600">{stats.rejectedRequests}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Department Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Intern Overview */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Intern Overview</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Users className="h-5 w-5 text-blue-500 mr-3" />
                  <span className="text-gray-700">Total Interns</span>
                </div>
                <span className="text-2xl font-bold text-blue-600">{stats.totalInterns}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <UserCheck className="h-5 w-5 text-green-500 mr-3" />
                  <span className="text-gray-700">Active Interns</span>
                </div>
                <span className="text-2xl font-bold text-green-600">{stats.activeInterns}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <TrendingUp className="h-5 w-5 text-purple-500 mr-3" />
                  <span className="text-gray-700">Success Rate</span>
                </div>
                <span className="text-2xl font-bold text-purple-600">
                  {stats.totalRequests > 0 ? Math.round((stats.approvedRequests / stats.totalRequests) * 100) : 0}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Mentor Overview */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Mentor Overview</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Users className="h-5 w-5 text-indigo-500 mr-3" />
                  <span className="text-gray-700">Total Mentors</span>
                </div>
                <span className="text-2xl font-bold text-indigo-600">{stats.totalMentors}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <UserCheck className="h-5 w-5 text-green-500 mr-3" />
                  <span className="text-gray-700">Available Mentors</span>
                </div>
                <span className="text-2xl font-bold text-green-600">{stats.availableMentors}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <TrendingUp className="h-5 w-5 text-orange-500 mr-3" />
                  <span className="text-gray-700">Utilization Rate</span>
                </div>
                <span className="text-2xl font-bold text-orange-600">
                  {stats.totalMentors > 0 ? Math.round(((stats.totalMentors - stats.availableMentors) / stats.totalMentors) * 100) : 0}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Request Status Breakdown */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Request Status Breakdown</h2>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {stats.breakdown.map((item) => (
              <div key={item._id} className="flex items-center justify-between">
                <div className="flex items-center">
                  {getStatusIcon(item._id)}
                  <span className="ml-3 text-gray-700 capitalize">{item._id} Requests</span>
                </div>
                <div className="flex items-center space-x-3">
                  <span className={`text-lg font-semibold ${getStatusColor(item._id)}`}>
                    {item.count}
                  </span>
                  <span className="text-sm text-gray-500">
                    ({stats.totalRequests > 0 ? Math.round((item.count / stats.totalRequests) * 100) : 0}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity Summary */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recent Activity Summary</h2>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Last 30 days</span>
              <span className="text-gray-900 font-medium">
                {stats.pendingRequests > 0 ? `${stats.pendingRequests} pending requests` : 'No pending requests'}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">This month approvals</span>
              <span className="text-green-600 font-medium">{stats.approvedRequests}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Response time</span>
              <span className="text-blue-600 font-medium">
                {stats.pendingRequests === 0 ? 'All requests processed' : 'Some requests pending'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DepartmentStats;
