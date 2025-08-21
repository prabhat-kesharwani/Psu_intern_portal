import React, { useEffect, useState } from 'react';
import { BarChart3, Users, Download } from 'lucide-react';
import { internAPI } from '../utils/api';

interface Intern {
  id: string;
  name: string;
  department: string;
  mentor: string;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Completed' | 'Approved' | 'REJECTED';
  email: string;
  phone: string;
  course: string;
  institute: string;
  rollNumber: string;
}

const InternDashboard: React.FC = () => {
  const [interns, setInterns] = useState<Intern[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRejected, setShowRejected] = useState(false);

  // Fetch L&D assigned final dates for an intern
  const fetchLDAssignedDates = async (internId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`/api/mentor-requests?internId=${internId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch L&D assigned dates: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success && result.data && result.data.length > 0) {
        // Find the approved mentor request for this intern
        const approvedRequest = result.data.find((request: any) => 
          request.internId === internId && request.status === 'approved'
        );
        
        if (approvedRequest) {
          return {
            startDate: approvedRequest.startDate,
            endDate: approvedRequest.endDate
          };
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching L&D assigned dates:', error);
      return null;
    }
  };

  const loadInterns = async (retryCount = 0) => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch('http://localhost:3001/api/interns', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.status === 429 && retryCount < 3) {
        // Rate limited - retry with exponential backoff
        const delay = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
        console.log(`Rate limited, retrying in ${delay}ms... (attempt ${retryCount + 1}/3)`);
        setTimeout(() => loadInterns(retryCount + 1), delay);
        return;
      }

      if (!response.ok) {
        throw new Error(`Failed to fetch interns: ${response.statusText}`);
      }

      const result = await response.json();
      console.log('Interns API response:', result);
      
      if (result.success && result.data) {
        // Handle nested data structure: result.data.interns
        let internsData = [];
        if (result.data.interns && Array.isArray(result.data.interns)) {
          // New structure: data.interns
          internsData = result.data.interns;
        } else if (Array.isArray(result.data)) {
          // Direct array structure
          internsData = result.data;
        }
        
        // Debug: Log the first intern to see the data structure
        if (internsData.length > 0) {
          console.log('Sample intern data structure:', internsData[0]);
        }
        
        // Transform interns data and fetch L&D assigned dates for each
        const transformedInterns = await Promise.all(
          internsData.map(async (i: any) => {
            // Try to fetch L&D assigned dates
            let finalStartDate = i.startDate;
            let finalEndDate = i.endDate;
            
            try {
              const ldDates = await fetchLDAssignedDates(i.internId);
              if (ldDates) {
                finalStartDate = ldDates.startDate;
                finalEndDate = ldDates.endDate;
              }
            } catch (error) {
              console.warn(`Could not fetch L&D dates for ${i.internId}, using preferred dates`);
            }

            return {
              id: i._id || i.id || '',
              internId: i.internId || '',
              name: i.name || '',
              department: i.department || '',
              mentor: i.mentor?.name || i.assignment?.mentor?.name || 'Not Assigned',
              startDate: finalStartDate ? new Date(finalStartDate).toISOString().split('T')[0] : '',
              endDate: finalEndDate ? new Date(finalEndDate).toISOString().split('T')[0] : '',
              status: i.status || 'Unknown',
              email: i.email || '',
              phone: i.phone || '',
              course: i.course || '',
              institute: i.institute || '',
              rollNumber: i.rollNumber || '',
            };
          })
        );
        
        setInterns(transformedInterns);
        console.log('Transformed interns data:', transformedInterns);
      } else {
        setError('Failed to load interns');
      }
    } catch (err: any) {
      console.error('Error loading interns:', err);
      
      if (err.message.includes('Too Many Requests')) {
        setError('Server is busy. Please wait a moment and try again.');
      } else {
        setError(err.message || 'Failed to load interns');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInterns();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-800';
      case 'Completed':
        return 'bg-blue-100 text-blue-800';
      case 'Approved':
        return 'bg-yellow-100 text-yellow-800';
      case 'REJECTED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const downloadInternData = () => {
    // Create CSV content
    const headers = [
      'Name',
      'Intern ID',
      'Department',
      'Mentor',
      'Email',
      'Phone',
      'Course',
      'Institute',
      'Roll Number',
      'Start Date',
      'End Date',
      'Status'
    ];

    const csvContent = [
      headers.join(','),
      ...interns.map(intern => [
        intern.name,
        intern.id,
        intern.department,
        intern.mentor,
        intern.email,
        intern.phone,
        intern.course,
        intern.institute,
        intern.rollNumber,
        intern.startDate,
        intern.endDate,
        intern.status
      ].join(','))
    ].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `interns_data_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSoftDeleteIntern = async (internId: string) => {
    if (!window.confirm('Are you sure you want to reject this intern? This will change their status to REJECTED but keep their data in the system.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      // Soft delete the intern (change status to REJECTED)
      const response = await fetch(`http://localhost:3001/api/interns/${internId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        alert('Intern status changed to REJECTED');
        // Refresh the interns list
        loadInterns();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to reject intern');
      }
    } catch (error: any) {
      console.error('Error rejecting intern:', error);
      alert(`Error rejecting intern: ${error.message}`);
    }
  };

  const handleHardDeleteIntern = async (internId: string) => {
    if (!window.confirm('⚠️ WARNING: This will PERMANENTLY DELETE the intern and ALL their data from the database. This action cannot be undone. Are you absolutely sure?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      // Hard delete the intern (completely remove from database)
      const response = await fetch(`http://localhost:3001/api/interns/${internId}?hardDelete=true`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        alert('Intern completely removed from database');
        // Refresh the interns list
        loadInterns();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete intern');
      }
    } catch (error: any) {
      console.error('Error deleting intern:', error);
      alert(`Error deleting intern: ${error.message}`);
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
        <div className="text-red-600 mb-4">Error loading interns</div>
        <div className="text-gray-600 mb-4">{error}</div>
        <button
          onClick={() => loadInterns()}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <BarChart3 className="h-8 w-8 text-blue-600" />
            <h2 className="text-2xl font-bold text-gray-800">Intern Dashboard</h2>
          </div>
          
          {/* Download Button */}
          <button
            onClick={downloadInternData}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors duration-200"
          >
            <Download className="h-4 w-4" />
            <span>Download Intern Data</span>
          </button>
        </div>

        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg mb-6">
          <p className="text-blue-700">
            <strong>Admin View:</strong> This dashboard shows all interns with their complete information. Use the download button to export intern data.
          </p>
        </div>

        {/* Interns Overview */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-700">All Interns ({interns.length})</h3>
            <div className="flex items-center space-x-4">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={showRejected}
                  onChange={(e) => setShowRejected(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-600">Show Rejected Interns</span>
              </label>
            </div>
          </div>
          
          {interns.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No interns found
            </div>
          ) : (
            <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {interns
                .filter(intern => showRejected || intern.status !== 'REJECTED')
                .map(intern => (
                <div key={intern.id} className="bg-gray-50 rounded-lg p-6 hover:shadow-md transition-shadow duration-200">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h4 className="font-semibold text-gray-800">{intern.name}</h4>
                      <p className="text-sm text-gray-600">{intern.department}</p>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(intern.status)}`}>
                      {intern.status}
                    </span>
                  </div>
                  
                  <div className="space-y-2 text-sm text-gray-600">
                    <p><strong>Mentor:</strong> {intern.mentor}</p>
                    <p><strong>Email:</strong> {intern.email || 'N/A'}</p>
                    <p><strong>Phone:</strong> {intern.phone || 'N/A'}</p>
                    <p><strong>Course:</strong> {intern.course || 'N/A'}</p>
                    <p><strong>Institute:</strong> {intern.institute || 'N/A'}</p>
                    <p><strong>Roll Number:</strong> {intern.rollNumber || 'N/A'}</p>
                    <p><strong>Duration:</strong> {intern.startDate} to {intern.endDate}</p>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="mt-4 pt-4 border-t border-gray-200 space-y-2">
                    <button
                      onClick={() => handleSoftDeleteIntern(intern.id)}
                      className="w-full px-3 py-2 bg-yellow-600 text-white text-sm rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors duration-200"
                    >
                      Soft Delete (Reject)
                    </button>
                    <button
                      onClick={() => handleHardDeleteIntern(intern.id)}
                      className="w-full px-3 py-2 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors duration-200"
                    >
                      Hard Delete (Remove)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InternDashboard;