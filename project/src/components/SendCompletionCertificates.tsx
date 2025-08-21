import React, { useState, useEffect } from 'react';
import { Award, Mail, CheckCircle, AlertCircle, Search } from 'lucide-react';

interface Intern {
  _id: string;
  internId: string;
  name: string;
  email: string;
  phone: string;
  institute: string;
  course: string;
  semester: string;
  rollNumber: string;
  department: string;
  startDate: string;
  endDate: string;
  status: string;
}

interface NOCRequest {
  _id: string;
  internId: string;
  internName: string;
  mentorId: string;
  mentorName: string;
  department: string;
  projectTitle: string;
  projectStatus: string;
  requestDate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  approvedBy?: string;
  approvedDate?: string;
  rejectionReason?: string;
  certificateSent: boolean;
  certificateSentDate?: string;
  createdAt: string;
  updatedAt: string;
  intern?: Intern; // Added for fetching intern details
  internEmail?: string; // Added for fetching intern details
  internPhone?: string; // Added for fetching intern details
  course?: string; // Added for fetching intern details
  college?: string; // Added for college field from mentor request
}

const SendCompletionCertificates: React.FC = () => {
  const [interns, setInterns] = useState<Intern[]>([]);
  const [nocRequests, setNocRequests] = useState<NOCRequest[]>([]);
  const [selectedIntern, setSelectedIntern] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchInterns();
    fetchNOCRequests();
    
    // Set up auto-refresh every 30 seconds to get real-time updates
    const interval = setInterval(() => {
      fetchNOCRequests(); // Refresh NOC requests to get mentor updates
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchInterns = async () => {
    try {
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
        
        setInterns(internsData);
        console.log('Interns data set:', internsData);
      } else {
        console.log('No interns data or API failed:', result);
        setInterns([]); // Ensure we always have an array
        setError('Failed to fetch interns');
      }
    } catch (error) {
      console.error('Error fetching interns:', error);
      setInterns([]); // Ensure we always have an array
      setError('Failed to fetch interns');
    }
  };

  const fetchNOCRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch('http://localhost:3001/api/noc-requests', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch NOC requests: ${response.statusText}`);
      }

      const result = await response.json();
      console.log('NOC requests API response:', result);
      
             if (result.success && result.data) {
         // Ensure we always set an array
         const nocData = Array.isArray(result.data) ? result.data : [];
         setNocRequests(nocData);
         console.log('NOC requests data set:', nocData);
         
         // Debug: Log the first NOC request to see its structure
         if (nocData.length > 0) {
           console.log('First NOC request structure:', nocData[0]);
           console.log('First NOC request status:', nocData[0].status);
         }
       } else {
        console.log('No NOC requests data or API failed:', result);
        setNocRequests([]); // Ensure we always have an array
        setError('Failed to fetch NOC requests');
      }
    } catch (error) {
      console.error('Error fetching NOC requests:', error);
      setNocRequests([]); // Ensure we always have an array
      setError('Failed to fetch NOC requests');
    } finally {
      setLoading(false);
    }
  };

  // Function to fetch mentor details by mentor ID
  const fetchMentorDetails = async (mentorId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`http://localhost:3001/api/mentors/${mentorId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch mentor details: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success && result.data) {
        return result.data;
      } else {
        return null;
      }
    } catch (error) {
      console.error('Error fetching mentor details:', error);
      return null;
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

  // State to store L&D assigned dates for each intern
  const [ldDatesMap, setLdDatesMap] = useState<Record<string, { startDate: string; endDate: string }>>({});

  // State to store mentor request data for each intern
  const [mentorRequestMap, setMentorRequestMap] = useState<Record<string, any>>({});

  // Function to fetch mentor request data for display purposes
  const fetchMentorRequestForDisplay = async (internId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`/api/mentor-requests/by-intern/${internId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch mentor request: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success && result.data && result.data.length > 0) {
        const mentorRequest = result.data.find((request: any) => 
          request.internId === internId
        );
        
        if (mentorRequest) {
          setMentorRequestMap(prev => ({
            ...prev,
            [internId]: mentorRequest
          }));
          return mentorRequest; // Return the fetched data
        }
      }
      return null; // Return null if no mentor request found
    } catch (error) {
      console.error('Error fetching mentor request for display:', error);
      return null;
    }
  };

  // Function to fetch L&D dates for display purposes
  const fetchLDDatesForDisplay = async (internId: string) => {
    try {
      const dates = await fetchLDAssignedDates(internId);
      if (dates) {
        setLdDatesMap(prev => ({
          ...prev,
          [internId]: dates
        }));
      }
    } catch (error) {
      console.error('Error fetching L&D dates for display:', error);
    }
  };

  // Fetch L&D dates and mentor request data for all interns when component mounts
  useEffect(() => {
    const fetchAllData = async () => {
      if (interns.length > 0) {
        for (const intern of interns) {
          await Promise.all([
            fetchLDDatesForDisplay(intern.internId),
            fetchMentorRequestForDisplay(intern.internId)
          ]);
        }
      }
    };
    
    fetchAllData();
  }, [interns]);

  const handleSendCertificate = async (nocRequest: NOCRequest) => {
    try {
      setLoading(true);
      setError(null);

      // Fetch L&D assigned final dates
      const ldDates = await fetchLDAssignedDates(nocRequest.internId);
      
      if (!ldDates) {
        setError('Could not fetch L&D assigned dates. Please ensure the intern has an approved mentor request.');
        return;
      }

      // Fetch mentor details
      const mentorDetails = await fetchMentorDetails(nocRequest.mentorId);
      
      if (!mentorDetails) {
        setError('Could not fetch mentor details. Please try again.');
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) {
        setError('No authentication token found. Please log in again.');
        return;
      }

      // Get intern details from the NOC request itself
      if (!nocRequest.internName) {
        setError('Intern name not found in NOC request. Please try again.');
        return;
      }

      // Get intern details from interns data
      const internData = interns.find(intern => intern.internId === nocRequest.internId);
      if (!internData) {
        setError('Intern data not found. Please try again.');
        return;
      }

      // Fetch mentor request data to get the latest college information
      const mentorRequest = await fetchMentorRequestForDisplay(nocRequest.internId);
      
      // Use college from mentor request if available, otherwise fall back to institute
      const college = mentorRequest?.college || nocRequest.college || internData.institute || `${nocRequest.internName}'s College/University`;
      const internEmail = internData.email;
      const internPhone = internData.phone;
      const course = internData.course;

      console.log('🔍 DEBUG: Using data for completion certificate:');
      console.log('🔍 DEBUG: Mentor Request College:', mentorRequest?.college);
      console.log('🔍 DEBUG: NOC Request College:', nocRequest.college);
      console.log('🔍 DEBUG: Final College Used:', college);
      console.log('🔍 DEBUG: Start Date:', ldDates.startDate);
      console.log('🔍 DEBUG: End Date:', ldDates.endDate);

      if (!internEmail) {
        setError('Intern email not found. Please try again.');
        return;
      }

      // Convert images to base64 data URLs
      const logoDataUrl = await convertImageToBase64('/iocl-intern-portal/logo iocl.gif');
      const signatureDataUrl = await convertImageToBase64('/iocl-intern-portal/soumya mam sign.jpg');
      const stampDataUrl = await convertImageToBase64('/iocl-intern-portal/iocl stamp.jpg');

      console.log('🔍 DEBUG: Sending image data lengths (completion):', {
        logo: logoDataUrl ? logoDataUrl.length : 0,
        signature: signatureDataUrl ? signatureDataUrl.length : 0,
        stamp: stampDataUrl ? stampDataUrl.length : 0
      });

      const response = await fetch('/api/email/send-completion-certificate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          internId: nocRequest.internId,
          internName: nocRequest.internName,
          internEmail: internEmail,
          internPhone: internPhone || '',
          course: course || '',
          college: college,
          department: nocRequest.department,
          projectTitle: nocRequest.projectTitle,
          startDate: ldDates.startDate, // Use L&D assigned start date
          endDate: ldDates.endDate,     // Use L&D assigned end date
          mentorName: nocRequest.mentorName,
          mentorEmail: mentorDetails.email,
          mentorContact: mentorDetails.phone,
          hrName: 'Mr. Kripa Kant',
          hrEmail: 'Kantk@indianoil.in',
          hrContact: '+91-7488100640',
          logoBase64: logoDataUrl || null,
          signatureBase64: signatureDataUrl || null,
          stampBase64: stampDataUrl || null
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to send completion certificate');
      }

      const result = await response.json();
      
      if (result.success) {
        setSuccess(`Completion certificate sent successfully to ${internEmail}`);
        
        // Update the NOC request to mark certificate as sent
        setNocRequests(prev => prev.map(req => 
          req._id === nocRequest._id 
            ? { ...req, certificateSent: true }
            : req
        ));
      } else {
        throw new Error(result.message || 'Failed to send completion certificate');
      }
    } catch (error: any) {
      console.error('Error sending completion certificate:', error);
      setError(error.message || 'Failed to send completion certificate');
    } finally {
      setLoading(false);
    }
  };

  // Function to preview completion certificate
  const previewCompletionCertificate = async (intern: Intern, nocRequest: NOCRequest) => {
    try {
      console.log('🔍 DEBUG: Starting completion certificate preview...');
      
      // Fetch L&D assigned final dates
      const ldDates = await fetchLDAssignedDates(intern.internId);
      
      if (!ldDates) {
        alert('Could not fetch L&D assigned dates. Please ensure the intern has an approved mentor request.');
        return;
      }

      // Fetch mentor details
      const mentorDetails = await fetchMentorDetails(nocRequest.mentorId);
      
      // Fetch mentor request data to get the latest college information
      const mentorRequest = await fetchMentorRequestForDisplay(intern.internId);
      
      // Get college from mentor request if available, otherwise fall back to institute
      const internData = interns.find(i => i.internId === intern.internId);
      const college = mentorRequest?.college || nocRequest.college || internData?.institute || `${intern.name}'s College/University`;
      
      console.log('🔍 DEBUG: Using data for completion certificate preview:');
      console.log('🔍 DEBUG: Mentor Request College:', mentorRequest?.college);
      console.log('🔍 DEBUG: NOC Request College:', nocRequest.college);
      console.log('🔍 DEBUG: Final College Used:', college);
      console.log('🔍 DEBUG: Start Date:', ldDates.startDate);
      console.log('🔍 DEBUG: End Date:', ldDates.endDate);
      
      console.log('🔍 DEBUG: Image paths being used:');
      console.log('🔍 DEBUG: Logo path: /iocl-intern-portal/logo iocl.gif');
      console.log('🔍 DEBUG: Signature path: /iocl-intern-portal/soumya mam sign.jpg');
      console.log('🔍 DEBUG: Stamp path: /iocl-intern-portal/iocl stamp.jpg');
      
      // Convert images to base64 data URLs
      const logoDataUrl = await convertImageToBase64('/iocl-intern-portal/logo iocl.gif');
      const signatureDataUrl = await convertImageToBase64('/iocl-intern-portal/soumya mam sign.jpg');
      const stampDataUrl = await convertImageToBase64('/iocl-intern-portal/iocl stamp.jpg');
      
      console.log('🔍 DEBUG: Base64 conversion results:');
      console.log('🔍 DEBUG: Logo base64:', logoDataUrl ? 'Success' : 'Failed');
      console.log('🔍 DEBUG: Signature base64:', signatureDataUrl ? 'Success' : 'Failed');
      console.log('🔍 DEBUG: Stamp base64:', stampDataUrl ? 'Success' : 'Failed');
      
      const certificateWindow = window.open('', '_blank', 'width=800,height=1000');
      if (certificateWindow) {
        certificateWindow.document.open();
        certificateWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>Completion Certificate Preview - ${intern.internId}</title>
            <style>
              body {
                font-family: 'Times New Roman', serif;
                line-height: 1.6;
                margin: 0;
                padding: 40px;
                background: white;
                color: #000;
                font-size: 14px;
              }
              .certificate-border {
                border: 8px solid #1E40AF;
                border-radius: 15px;
                padding: 40px;
                background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
                box-shadow: 0 10px 25px rgba(0,0,0,0.1);
                min-height: 800px;
              }
              .letterhead {
                text-align: center;
                border-bottom: 4px solid #F97316;
                padding-bottom: 20px;
                margin-bottom: 30px;
              }
              .company-name {
                font-size: 28px;
                font-weight: bold;
                color: #1E40AF;
                margin-bottom: 5px;
                text-shadow: 1px 1px 2px rgba(0,0,0,0.1);
              }
              .company-subtitle {
                font-size: 18px;
                color: #F97316;
                margin-bottom: 10px;
                font-weight: 600;
              }
              .to-section {
                margin: 20px 0;
                font-size: 16px;
              }
              .certificate-title {
                text-align: center;
                font-weight: bold;
                font-size: 20px;
                color: #1E40AF;
                margin: 30px 0;
                text-decoration: underline;
              }
              .certificate-text {
                text-align: justify;
                margin: 20px 0;
                font-size: 16px;
              }
              .details-table {
                width: 100%;
                border-collapse: collapse;
                margin: 30px 0;
                border: 2px solid #1E40AF;
              }
              .details-table th,
              .details-table td {
                border: 1px solid #1E40AF;
                padding: 12px;
                text-align: left;
                vertical-align: top;
              }
              .details-table th {
                background-color: #1E40AF;
                color: white;
                font-weight: bold;
                width: 30%;
              }
              .details-table td {
                background-color: #f8fafc;
                font-weight: 500;
              }
              .closing-text {
                text-align: center;
                margin: 30px 0;
                font-size: 16px;
                font-style: italic;
              }
              .signature-section {
                margin-top: 50px;
                text-align: center;
              }
              .print-button {
                position: fixed;
                top: 20px;
                right: 20px;
                background: #1E40AF;
                color: white;
                border: none;
                padding: 10px 20px;
                border-radius: 5px;
                cursor: pointer;
                font-size: 14px;
                z-index: 1000;
              }
              .print-button:hover {
                background: #1E3A8A;
              }
              @media print {
                body { padding: 20px; font-size: 12px; }
                .certificate-border { border-width: 4px; padding: 20px; }
                .print-button { display: none !important; }
              }
            </style>
          </head>
          <body>
            <script>
              console.log('🔍 DEBUG: Certificate preview window loaded');
              console.log('🔍 DEBUG: Testing image loading...');
            </script>
            
            <button class="print-button" onclick="window.print()">🖨️ Print Certificate</button>
            <div class="certificate-border">
              <div class="letterhead">
                <img src="${logoDataUrl || '/iocl-intern-portal/logo iocl.gif'}" alt="IOCL Logo" style="width: 250px; height: auto; margin-bottom: 20px;" onerror="console.log('❌ Logo image error in HTML')" onload="console.log('✅ Logo image loaded in HTML')">
                <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
                <div class="company-subtitle">Pipelines Division, Noida</div>
              </div>
              
              <div class="to-section">
                <strong>To</strong><br>
                ${college}
              </div>
              
              <div class="certificate-title">
                Industrial Internship Completion Certificate
              </div>
              
              <div class="certificate-text">
                This is to certify that the below student has completed the Industrial Internship Project for the period from <strong>${new Date(ldDates.startDate).toLocaleDateString('en-IN')}</strong> to <strong>${new Date(ldDates.endDate).toLocaleDateString('en-IN')}</strong>.
              </div>
              
              <table class="details-table">
                <tr>
                  <th>Name of the Student/s & Roll No/s.</th>
                  <td>Mr./Ms. ${intern.name} (${intern.internId})</td>
                </tr>
                <tr>
                  <th>Name of the Industry Mentor</th>
                  <td>${nocRequest.mentorName || 'Auto fetched data'}</td>
                </tr>
                <tr>
                  <th>Email Id of the Industry mentor</th>
                  <td>${mentorDetails?.email || 'Auto fetched data'}</td>
                </tr>
                <tr>
                  <th>Contact No of the Industry mentor</th>
                  <td>${mentorDetails?.phone || 'Auto fetched data'}</td>
                </tr>
                <tr>
                  <th>Project Title</th>
                  <td>${nocRequest.projectTitle || 'To be filled by Mentor'}</td>
                </tr>
                <tr>
                  <th>Name of the HR</th>
                  <td>Mr. Kripa Kant</td>
                </tr>
                <tr>
                  <th>Email Id</th>
                  <td>Kantk@indianoil.in</td>
                </tr>
                <tr>
                  <th>Contact No</th>
                  <td>+91-7488100640</td>
                </tr>
              </table>
              
              <div class="closing-text">
                We wish him/her all the best in his/her future endeavors.
              </div>
              
              <div class="signature-section">
                <div style="display: flex; justify-content: space-between; align-items: end; margin-top: 50px;">
                  <div style="text-align: left;">
                    <strong>Date:</strong> ${new Date().toLocaleDateString('en-IN')}
                  </div>
                  <div style="text-align: center;">
                    <img src="${signatureDataUrl || '/iocl-intern-portal/soumya mam sign.jpg'}" alt="L&D Section Head Signature" style="width: 150px; height: auto; margin-bottom: 10px;" onerror="console.log('❌ Signature image error in HTML')" onload="console.log('✅ Signature image loaded in HTML')">
                  </div>
                  <div style="text-align: center;">
                    <img src="${stampDataUrl || '/iocl-intern-portal/iocl stamp.jpg'}" alt="Official Seal" style="width: 180px; height: auto;" onerror="console.log('❌ Stamp image error in HTML')" onload="console.log('✅ Stamp image loaded in HTML')">
                    <div style="font-size: 12px; color: #F97316; margin-top: 5px;">OFFICIAL SEAL</div>
                  </div>
                </div>
              </div>
            </div>
          </body>
          </html>
        `);
        certificateWindow.document.close();
        
        console.log('🔍 DEBUG: Certificate preview window created and content written');
      }
    } catch (error) {
      console.error('Error previewing completion certificate:', error);
      alert('Error previewing completion certificate. Please try again.');
    }
  };

  // Helper function to convert image to base64
  const convertImageToBase64 = async (imagePath: string): Promise<string | null> => {
    try {
      const response = await fetch(imagePath);
      if (!response.ok) {
        console.log(`❌ Failed to fetch image: ${imagePath}`);
        return null;
      }
      
      const blob = await response.blob();
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error(`Error converting image to base64: ${imagePath}`, error);
      return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved':
        return 'bg-green-100 text-green-800';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'Rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredInterns = (Array.isArray(interns) ? interns : []).filter(intern => {
    const q = searchTerm.toLowerCase();
    const name = intern.name.toLowerCase();
    const dept = intern.department.toLowerCase();
    const id = intern.internId.toLowerCase();
    return name.includes(q) || dept.includes(q) || id.includes(q);
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-3 text-gray-600">Loading interns and NOC data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Award className="h-8 w-8 text-purple-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Send Completion Certificates</h1>
              <p className="text-gray-600">Manage and send internship completion certificates to eligible interns</p>
            </div>
          </div>
          <button
            onClick={() => {
              fetchInterns();
              fetchNOCRequests();
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 flex items-center space-x-2"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Refresh</span>
          </button>
        </div>

        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg mb-6">
          <p className="text-blue-700">
            This section allows you to send completion certificates to interns who have been granted NOC (No Objection Certificate) by their mentors. 
            Only interns with approved NOC requests are eligible for certificates.
          </p>
        </div>

        <div className="mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">Search Interns</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name, department, or intern ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="md:w-64">
              <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Intern</label>
              <select
                value={selectedIntern}
                onChange={(e) => setSelectedIntern(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Interns</option>
                                 {Array.isArray(filteredInterns) && filteredInterns.map(intern => (
                   <option key={intern._id} value={intern.internId}>
                     {intern.name} - {intern.department}
                   </option>
                 ))}
              </select>
            </div>
          </div>
        </div>

        {/* Debug Information */}
        <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded-lg mb-6">
          <h3 className="font-semibold text-yellow-800 mb-2">Debug Information:</h3>
          <p className="text-yellow-700 text-sm">Total Interns: {Array.isArray(interns) ? interns.length : 0}</p>
          <p className="text-yellow-700 text-sm">Total NOC Requests: {Array.isArray(nocRequests) ? nocRequests.length : 0}</p>
          <p className="text-yellow-700 text-sm">NOC Requests: {JSON.stringify(nocRequests.map(r => ({ internId: r.internId, status: r.status })))}</p>
          <p className="text-yellow-700 text-sm">Intern IDs: {JSON.stringify(interns.map(i => i.internId))}</p>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Interns and NOC Status</h2>
          
          {Array.isArray(filteredInterns) && filteredInterns
            .filter(intern => !selectedIntern || intern.internId === selectedIntern)
            .map(intern => {
              const nocRequest = nocRequests.find(req => req.internId === intern.internId);
              const hasApprovedNOC = nocRequest?.status === 'Approved';
              const certificateSent = nocRequest?.certificateSent || false;

              return (
                                 <div key={intern._id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow duration-200">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <h3 className="text-lg font-semibold text-gray-800">{intern.name}</h3>
                        <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                          {intern.department}
                        </span>
                        {nocRequest ? (
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(nocRequest.status)}`}>
                            NOC: {nocRequest.status}
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800">
                            No NOC Request
                          </span>
                        )}
                        {certificateSent && (
                          <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800 flex items-center space-x-1">
                            <CheckCircle className="h-3 w-3" />
                            <span>Certificate Sent</span>
                          </span>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600 mb-4">
                        <div>
                          <p><strong>Intern ID:</strong> {intern.internId}</p>
                          <p><strong>Email:</strong> {intern.email}</p>
                          <p><strong>College/University:</strong> 
                            {mentorRequestMap[intern.internId]?.college || intern.institute}
                          </p>
                        </div>
                        <div>
                          <p><strong>Start Date:</strong> 
                            {ldDatesMap[intern.internId]?.startDate ? 
                              new Date(ldDatesMap[intern.internId].startDate).toLocaleDateString() : 
                              new Date(intern.startDate).toLocaleDateString()
                            }
                          </p>
                          <p><strong>End Date:</strong> 
                            {ldDatesMap[intern.internId]?.endDate ? 
                              new Date(ldDatesMap[intern.internId].endDate).toLocaleDateString() : 
                              new Date(intern.endDate).toLocaleDateString()
                            }
                          </p>
                        </div>
                        <div>
                          {nocRequest && (
                            <>
                              <p><strong>Project:</strong> {nocRequest.projectTitle}</p>
                              <p><strong>Request Date:</strong> {new Date(nocRequest.requestDate).toLocaleDateString()}</p>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                                         <div className="flex flex-col space-y-2">
                       {hasApprovedNOC && !certificateSent ? (
                        <>
                          <button
                            onClick={() => previewCompletionCertificate(intern, nocRequest!)}
                            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 flex items-center space-x-2"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            <span>Preview Certificate</span>
                          </button>
                          <button
                            onClick={() => handleSendCertificate(nocRequest!)}
                            className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors duration-200 flex items-center space-x-2"
                          >
                            <Mail className="h-4 w-4" />
                            <span>Send Certificate</span>
                          </button>
                        </>
                      ) : hasApprovedNOC && certificateSent ? (
                        <div className="px-6 py-2 bg-green-100 text-green-800 rounded-md flex items-center space-x-2">
                          <CheckCircle className="h-4 w-3" />
                          <span>Certificate Sent</span>
                        </div>
                      ) : (
                        <div className="px-6 py-2 bg-gray-100 text-gray-600 rounded-md flex items-center space-x-2">
                          <AlertCircle className="h-4 w-4" />
                          <span>NOC Required</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>

        {filteredInterns.filter(intern => !selectedIntern || intern.internId === selectedIntern).length === 0 && (
          <div className="text-center py-12">
            <Award className="h-12 w-12 text-gray-800 mx-auto mb-4" />
            <p className="text-gray-600">
              {Array.isArray(interns) && interns.length === 0 
                ? 'No interns found in the system.' 
                : 'No interns found matching your criteria.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SendCompletionCertificates;