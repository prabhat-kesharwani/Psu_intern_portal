import React, { useState, useEffect } from 'react';
import { ClipboardList, Search, Eye, CheckCircle, XCircle, User, Mail, Phone, Calendar, MapPin, GraduationCap, Building } from 'lucide-react';
import { internAPI } from '../utils/api';

interface Application {
  id: string;
  internId: string;
  name: string;
  email: string;
  phone: string;
  collegeName: string;
  course: string;
  semester: string;
  rollNumber: string;
  department: string;
  startDate: string;
  endDate: string;
  address: string;
  referredBy: string;
  referredByEmpId: string;
  submittedDate: string;
  documents: {
    photo?: string;
    resume?: string;
    collegeId?: string;
    lastSemesterResult?: string;
    noc?: string;
    idProof?: string;
    otherDocument?: string;
  };
}

const ReviewApplications: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Helper function to get full backend URL for documents
  const getDocumentUrl = (documentPath: string) => {
    if (documentPath.startsWith('http')) {
      return documentPath; // Already a full URL
    }
    // Construct full backend URL
    return `http://localhost:3001${documentPath}`;
  };

  // Helper function to preview document
  const previewDocument = (url: string, documentType: string) => {
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      console.error(`Error opening ${documentType}:`, error);
      // Fallback: try to download
      const link = document.createElement('a');
      link.href = url;
      link.download = '';
      link.click();
    }
  };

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

  // Fetch pending applications on component mount
  useEffect(() => {
    fetchPendingApplications();
  }, []);

  const fetchPendingApplications = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await internAPI.getPendingApplications();
      
      if (response.success && response.data) {
        // Transform backend data to match frontend interface and fetch L&D dates
        const transformedApplications = await Promise.all(
          response.data.map(async (app: any) => {
            // Try to fetch L&D assigned dates
            let finalStartDate = app.internId?.startDate;
            let finalEndDate = app.internId?.endDate;
            
            try {
              const ldDates = await fetchLDAssignedDates(app.internId?.internId);
              if (ldDates) {
                finalStartDate = ldDates.startDate;
                finalEndDate = ldDates.endDate;
              }
            } catch (error) {
              console.warn(`Could not fetch L&D dates for ${app.internId?.internId}, using preferred dates`);
            }

            return {
              id: app._id,
              internId: app.internId?.internId || 'N/A',
              name: app.internId?.name || 'Unknown',
              email: app.internId?.email || '',
              phone: app.internId?.phone || '',
              collegeName: app.internId?.institute || '',
              course: app.internId?.course || '',
              semester: app.internId?.semester || '',
              rollNumber: app.internId?.rollNumber || '',
              department: app.internId?.department || '',
              startDate: finalStartDate ? new Date(finalStartDate).toISOString().split('T')[0] : '',
              endDate: finalEndDate ? new Date(finalEndDate).toISOString().split('T')[0] : '',
              address: app.internId?.address || '',
              referredBy: app.internId?.referredBy || '',
              referredByEmpId: app.internId?.referredByEmpId || '',
              submittedDate: app.createdAt ? new Date(app.createdAt).toISOString().split('T')[0] : '',
              documents: app.internId?.documents || {}
            };
          })
        );
        
        setApplications(transformedApplications);
      } else {
        setError('Failed to fetch applications');
      }
    } catch (error: any) {
      console.error('Error fetching applications:', error);
      setError(error.message || 'Failed to fetch applications');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (applicationId: string, newStatus: 'Approved' | 'Rejected') => {
    try {
      const status = newStatus === 'Approved' ? 'APPROVED' : 'REJECTED';
      const response = await internAPI.updateApplicationStatus(applicationId, { status });
      
      if (response.success) {
        // Remove the application from the review list after decision
        setApplications(prev => prev.filter(app => app.id !== applicationId));
        setShowModal(false);
        setSelectedApplication(null);
        alert(`Application ${newStatus.toLowerCase()} successfully! Status will be visible in Track Application section.`);
      } else {
        alert('Failed to update application status. Please try again.');
      }
    } catch (error: any) {
      console.error('Error updating application status:', error);
      alert('Error updating application status: ' + error.message);
    }
  };

  const handleDeleteIntern = async (applicationId: string) => {
    if (!window.confirm('Are you sure you want to delete this intern? This action cannot be undone and will remove all associated data.')) {
      return;
    }

    try {
      // First get the intern ID from the application
      const response = await fetch(`/api/applications/${applicationId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch application details');
      }

      const applicationData = await response.json();
      const internId = applicationData.data.internId._id;

      // Now delete the intern
      const deleteResponse = await fetch(`/api/interns/${internId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (deleteResponse.ok) {
        alert('Intern deleted successfully');
        // Refresh applications list
        fetchPendingApplications();
        setShowModal(false);
        setSelectedApplication(null);
      } else {
        const errorData = await deleteResponse.json();
        throw new Error(errorData.message || 'Failed to delete intern');
      }
    } catch (error) {
      console.error('Error deleting intern:', error);
      alert(`Error deleting intern: ${error.message}`);
    }
  };

  const filteredApplications = applications.filter(app => {
    const matchesSearch = app.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.internId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.referredBy.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="flex items-center space-x-3 mb-6">
          <ClipboardList className="h-8 w-8 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-800">Review Applications</h2>
        </div>

        <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-lg mb-6">
          <p className="text-orange-700">
            Review and verify intern applications submitted by employees. Carefully examine all details and documents before approving or rejecting applications. 
            Once reviewed, the status will be reflected in the Track Application section.
          </p>
        </div>

        {/* Search */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Search by name, intern ID, department, or referrer..."
            />
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading applications...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg mb-6">
            <p className="text-red-700">{error}</p>
            <button 
              onClick={fetchPendingApplications}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Applications List */}
        {!loading && !error && (
          <div className="space-y-4">
            {filteredApplications.map(application => (
            <div key={application.id} className="bg-gray-50 rounded-lg p-6 hover:shadow-md transition-shadow duration-200">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-800">{application.name}</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                    <div>
                      <p><strong>Intern ID:</strong> {application.internId}</p>
                      <p><strong>Department:</strong> {application.department}</p>
                      <p><strong>College:</strong> {application.collegeName}</p>
                    </div>
                    <div>
                      <p><strong>Course:</strong> {application.course}</p>
                      <p><strong>Semester:</strong> {application.semester}</p>
                      <p><strong>Duration:</strong> {application.startDate} to {application.endDate}</p>
                    </div>
                    <div>
                      <p><strong>Referred by:</strong> {application.referredBy} ({application.referredByEmpId})</p>
                      <p><strong>Submitted:</strong> {application.submittedDate}</p>
                      <p><strong>Documents:</strong> {Object.values(application.documents).filter(Boolean).length} uploaded</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => {
                      setSelectedApplication(application);
                      setShowModal(true);
                    }}
                    className="flex items-center space-x-1 px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200"
                  >
                    <Eye className="h-4 w-4" />
                    <span>View</span>
                  </button>
                  <button
                    onClick={() => handleStatusUpdate(application.id, 'Approved')}
                    className="flex items-center space-x-1 px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors duration-200"
                  >
                    <CheckCircle className="h-4 w-4" />
                    <span>Accept</span>
                  </button>
                  <button
                    onClick={() => handleStatusUpdate(application.id, 'Rejected')}
                    className="flex items-center space-x-1 px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors duration-200"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Reject</span>
                  </button>
                  <button
                    onClick={() => handleDeleteIntern(application.id)}
                    className="flex items-center space-x-1 px-3 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-600 transition-colors duration-200"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
            ))}

            {filteredApplications.length === 0 && !loading && !error && (
              <div className="text-center py-8">
                <ClipboardList className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No applications found for review.</p>
              </div>
            )}
          </div>
        )}

        {/* Review Modal */}
        {showModal && selectedApplication && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-bold text-gray-800">Application Review</h3>
                  <button
                    onClick={() => setShowModal(false)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <XCircle className="h-6 w-6" />
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Personal Information */}
                  <div className="bg-blue-50 rounded-lg p-6">
                    <h4 className="text-lg font-semibold text-blue-800 mb-4 flex items-center">
                      <User className="h-5 w-5 mr-2" />
                      Personal Information
                    </h4>
                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p><strong>Name:</strong> {selectedApplication.name}</p>
                        <p><strong>Email:</strong> {selectedApplication.email}</p>
                        <p><strong>Phone:</strong> {selectedApplication.phone}</p>
                      </div>
                      <div>
                        <p><strong>Address:</strong> {selectedApplication.address}</p>
                        <p><strong>Intern ID:</strong> {selectedApplication.internId}</p>
                      </div>
                    </div>
                  </div>

                  {/* Academic Information */}
                  <div className="bg-green-50 rounded-lg p-6">
                    <h4 className="text-lg font-semibold text-green-800 mb-4 flex items-center">
                      <GraduationCap className="h-5 w-5 mr-2" />
                      Academic Information
                    </h4>
                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p><strong>College:</strong> {selectedApplication.collegeName}</p>
                        <p><strong>Course:</strong> {selectedApplication.course}</p>
                        <p><strong>Semester:</strong> {selectedApplication.semester}</p>
                      </div>
                      <div>
                        <p><strong>Roll Number:</strong> {selectedApplication.rollNumber}</p>
                        <p><strong>Department:</strong> {selectedApplication.department}</p>
                      </div>
                    </div>
                  </div>

                  {/* Internship Details */}
                  <div className="bg-orange-50 rounded-lg p-6">
                    <h4 className="text-lg font-semibold text-orange-800 mb-4 flex items-center">
                      <Building className="h-5 w-5 mr-2" />
                      Internship Details
                    </h4>
                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p><strong>Start Date:</strong> {selectedApplication.startDate}</p>
                        <p><strong>End Date:</strong> {selectedApplication.endDate}</p>
                      </div>
                      <div>
                        <p><strong>Referred by:</strong> {selectedApplication.referredBy}</p>
                        <p><strong>Employee ID:</strong> {selectedApplication.referredByEmpId}</p>
                      </div>
                    </div>
                  </div>

                  {/* Documents */}
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h4 className="text-lg font-semibold text-gray-800 mb-4">Uploaded Documents</h4>
                    <p className="text-sm text-gray-600 mb-4">
                      Documents are displayed below. You can view them inline, open in new tabs, or download them for offline review.
                    </p>
                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      {Object.entries(selectedApplication.documents).map(([key, value]) => (
                        value && (
                          <div key={key} className="bg-white p-3 rounded-md">
                            <div className="flex items-center justify-between mb-2">
                              <span className="capitalize font-medium text-gray-700">
                                {key.replace(/([A-Z])/g, ' $1').trim()}:
                              </span>
                            </div>
                            <div className="flex flex-col space-y-2">
                              {/* Display document based on type */}
                              {value.endsWith('.pdf') ? (
                                <div className="space-y-2">
                                  <div className="bg-gray-100 p-4 rounded-lg border-2 border-dashed border-gray-300">
                                    <div className="text-center">
                                      <div className="text-gray-500 mb-2">
                                        📄 PDF Document: {key.replace(/([A-Z])/g, ' $1').trim()}
                                      </div>
                                      <div className="text-sm text-gray-400 mb-3">
                                        Click the links below to view or download
                                      </div>
                                      <div className="flex space-x-2 justify-center">
                                        <a
                                          href={getDocumentUrl(value)}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center px-3 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
                                        >
                                          👁️ View PDF
                                        </a>
                                        <a
                                          href={getDocumentUrl(value)}
                                          download
                                          className="inline-flex items-center px-3 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
                                        >
                                          📥 Download PDF
                                        </a>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ) : value.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                                <div className="space-y-2">
                                  <div className="bg-gray-100 p-4 rounded-lg border-2 border-dashed border-gray-300">
                                    <div className="text-center">
                                      <div className="text-gray-500 mb-2">
                                        🖼️ Image Document: {key.replace(/([A-Z])/g, ' $1').trim()}
                                      </div>
                                      <div className="text-sm text-gray-400 mb-3">
                                        Click the links below to view or download
                                      </div>
                                      <div className="flex space-x-2 justify-center">
                                        <a
                                          href={getDocumentUrl(value)}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center px-3 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
                                        >
                                          👁️ View Image
                                        </a>
                                        <a
                                          href={getDocumentUrl(value)}
                                          download
                                          className="inline-flex items-center px-3 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
                                        >
                                          📥 Download Image
                                        </a>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between">
                                  <span className="text-sm text-gray-600">{value}</span>
                                  <div className="flex space-x-2">
                                    <a
                                      href={getDocumentUrl(value)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-blue-600 hover:text-blue-800 text-sm underline"
                                    >
                                      View Document
                                    </a>
                                    <a
                                      href={getDocumentUrl(value)}
                                      download
                                      className="text-green-600 hover:text-green-800 text-sm underline"
                                    >
                                      Download
                                    </a>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end space-x-4 pt-4 border-t">
                    <button
                      onClick={() => handleStatusUpdate(selectedApplication.id, 'Rejected')}
                      className="flex items-center space-x-2 px-6 py-3 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors duration-200"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>Reject Application</span>
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(selectedApplication.id, 'Approved')}
                      className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors duration-200"
                    >
                      <CheckCircle className="h-4 w-4" />
                      <span>Accept Application</span>
                    </button>
                    <button
                      onClick={() => handleDeleteIntern(selectedApplication.id)}
                      className="flex items-center space-x-2 px-6 py-3 bg-gray-800 text-white rounded-md hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-600 transition-colors duration-200"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>Delete Intern</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewApplications;