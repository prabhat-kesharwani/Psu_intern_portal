import React, { useEffect, useState } from 'react';
import { Search, Eye, Download, CheckCircle, Clock, AlertCircle, FileText } from 'lucide-react';
import { internAPI } from '../utils/api';

interface Application {
  id: string;
  internId: string;
  name: string;
  department: string;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Rejected';
  submittedDate: string;
  lastUpdated: string;
  mentor?: string;
  documents: string[];
  institute?: string;
  startDate?: string;
  endDate?: string;
  email?: string; // Added email field
}

interface TrackApplicationProps {
  user?: {
    empId: string;
    role: 'employee' | 'ld_team' | 'intern' | 'mentor';
    name: string;
  };
}

const TrackApplication: React.FC<TrackApplicationProps> = ({ user }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchApplications();
  }, [user?.role]);

  const mapStatus = (status?: string): Application['status'] => {
    switch (status) {
      case 'SUBMITTED':
        return 'Submitted';
      case 'UNDER_REVIEW':
        return 'Under Review';
      case 'APPROVED':
        return 'Approved';
      case 'REJECTED':
        return 'Rejected';
      default:
        return 'Submitted';
    }
  };

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError(null);
      const resp = await internAPI.getApplications();
      console.log('API Response:', resp); // Debug log
      if (resp.success && resp.data) {
        const transformed = (resp.data as any[]).map((app: any) => ({
          id: app._id,
          internId: app.internId?.internId || 'N/A',
          name: app.internId?.name || 'Unknown',
          department: app.internId?.department || '',
          status: mapStatus(app.status),
          submittedDate: app.createdAt ? new Date(app.createdAt).toISOString().split('T')[0] : '',
          lastUpdated: app.updatedAt ? new Date(app.updatedAt).toISOString().split('T')[0] : '',
          mentor: app.reviewedBy?.name,
          documents: Object.keys(app.internId?.documents || {}),
          institute: app.internId?.institute || 'Unknown Institute',
          startDate: app.startDate || app.internId?.startDate || '',
          endDate: app.endDate || app.internId?.endDate || '',
          email: app.internId?.email || '', // Add email to transformed data
        }));
      console.log('Transformed applications:', transformed); // Debug log
        setApplications(transformed);
      } else {
        setError('Failed to load applications');
      }
    } catch (e: any) {
      console.error('Error fetching applications:', e); // Debug log
      setError(e.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  // Function to fetch mentor request data to get college information
  const fetchMentorRequestData = async (internId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      console.log('🔍 DEBUG: Fetching mentor request data for internId:', internId);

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
      console.log('🔍 DEBUG: Mentor request API response:', result);
      
      if (result.success && result.data && result.data.length > 0) {
        console.log('🔍 DEBUG: Found mentor requests:', result.data);
        
        // Find any mentor request for this intern (not just approved ones)
        const mentorRequest = result.data.find((request: any) => 
          request.internId === internId
        );
        
        if (mentorRequest) {
          console.log('🔍 DEBUG: Selected mentor request:', mentorRequest);
          console.log('🔍 DEBUG: College field value:', mentorRequest.college);
        }
        
        return mentorRequest;
      }
      return null;
    } catch (error) {
      console.error('Error fetching mentor request data:', error);
      return null;
    }
  };

  const statusOptions = ['All', 'Submitted', 'Under Review', 'Approved', 'Rejected'];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Submitted':
        return <Clock className="h-4 w-4 text-blue-500" />;
      case 'Under Review':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'Approved':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'Rejected':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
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

  const filteredApplications = applications.filter(app => {
    // Backend now handles filtering by user role, so we only need to filter by search and status
    const matchesSearch = app.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.internId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'All' || app.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  // Function to just preview the letter without sending
  const previewApprovalLetter = async (application: Application) => {
    try {
      console.log('🔍 DEBUG: Starting confirmation letter preview...');
      
      // Fetch mentor request data to get college and L&D assigned dates
      const mentorRequest = await fetchMentorRequestData(application.internId);
      
      if (!mentorRequest) {
        alert('Could not fetch mentor request data. Please ensure the intern has a mentor request.');
        return;
      }
      
      // Use college from mentor request if available, otherwise fall back to institute
      const college = mentorRequest.college || application.institute || `${application.name}'s Institute`;
      
      // Use L&D assigned dates from mentor request if available, otherwise fall back to application dates
      const startDate = mentorRequest.startDate || application.startDate;
      const endDate = mentorRequest.endDate || application.endDate;
      
      console.log('🔍 DEBUG: Using data for preview:');
      console.log('🔍 DEBUG: College:', college);
      console.log('🔍 DEBUG: Start Date:', startDate);
      console.log('🔍 DEBUG: End Date:', endDate);
      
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
      
      const letterWindow = window.open('', '_blank', 'width=800,height=1000');
      if (letterWindow) {
        letterWindow.document.open();
        letterWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>Approval Letter Preview - ${application.internId}</title>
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
              .ref-date {
                display: flex;
                justify-content: space-between;
                margin-bottom: 30px;
                font-weight: bold;
                font-size: 16px;
              }
              .subject {
                text-align: center;
                font-weight: bold;
                text-decoration: underline;
                text-decoration-color: #F97316;
                margin: 20px 0;
                font-size: 18px;
                color: #1E40AF;
              }
              .content {
                text-align: justify;
                margin: 20px 0;
                font-size: 16px;
              }
              .conditions {
                margin: 20px 0;
                padding-left: 20px;
              }
              .conditions li {
                margin-bottom: 10px;
                text-align: justify;
                font-size: 15px;
              }
              .signature {
                margin-top: 50px;
                display: flex;
                justify-content: space-between;
                align-items: end;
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
              console.log('🔍 DEBUG: Confirmation letter preview window loaded');
              console.log('🔍 DEBUG: Testing image loading...');
            </script>
            
            <button class="print-button" onclick="window.print()">🖨️ Print Letter</button>
            <div class="certificate-border">
              <div class="letterhead">
                                <img src="${logoDataUrl || '/iocl-intern-portal/logo iocl.gif'}" alt="IOCL Logo" style="width: 250px; height: auto; margin-bottom: 20px;" onerror="console.log('❌ Logo image error in HTML')" onload="console.log('✅ Logo image loaded in HTML')">
                <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
                <div class="company-subtitle">Pipelines Division, Noida</div>
              </div>
              
              <div class="ref-date">
                <span>Ref. No: PL/TRG/15</span>
                <span>Date: ${new Date().toLocaleDateString('en-IN')}</span>
              </div>
              
              <div style="margin-bottom: 20px; font-size: 16px;">
                <strong>To</strong><br>
                ${college}
              </div>
              
              <div class="subject">
                Sub: Approval for Industrial Internship
              </div>
              
              <div class="content">
                We are pleased to inform you that IndianOil Management has accorded the approval for 
                <strong>Mr./Ms. ${application.name}</strong>, to undertake industrial internship from 
                <strong>${startDate ? new Date(startDate).toLocaleDateString('en-IN') : '[Start Date]'}</strong> to <strong>${endDate ? new Date(endDate).toLocaleDateString('en-IN') : '[End Date]'}</strong> at Indian Oil Corporation Ltd., 
                Pipelines Division, Noida. During the internship, the student will be assigned a Project 
                under the <strong>${application.department}</strong> Department, subject to the following conditions:
              </div>
              
              <ul class="conditions">
                <li>That this arrangement shall be purely temporary in nature and the student will not be allowed to continue beyond ${endDate ? new Date(new Date(endDate).getTime() + 24 * 60 * 60 * 1000).toLocaleDateString('en-IN') : 'the specified end date'}.</li>
                <li>The student will arrange on their own, requisite facility for virtual meeting.</li>
                <li>That the student concerned should not have any claim for employment in Corporation during / after completion of training.</li>
                <li>That the student concerned shall not be entitled to any benefit, whatsoever from the Corporation.</li>
                <li>That the training of the student concerned shall be governed by the rules prescribed in this regard by the management for timings, accessibility of records, discipline etc.</li>
                <li>That the Corporation shall not be responsible for delay in completion of aforesaid training.</li>
                <li>That the student shall submit a copy of his/her project with the respective officer, under whose supervision he/she shall undergo his/her training.</li>
                <li>That the student shall not be allowed to include / write anything in study report, which is detrimental to the interest of the Corporation.</li>
                <li>That the student concerned should bear all type of expenses related to his/her project.</li>
                <li>If, at any stage, it is found that student is indulging in activities, which are detrimental to the interest of the Corporation, the student shall not be allowed to continue with his/her training.</li>
                <li>Copyright in any document whether in form of project report, research document or otherwise, developed by the Intern during period of his/her internship and connected to his/her internship with IOCL shall be owned exclusively by IOCL and IOCL shall be free to use the same in any manner whatsoever. However, Intern shall have a right to use the same for non-commercial academic purposes.</li>
              </ul>
              
              <div class="content">
                Thanking you.
              </div>
              
              <div class="signature">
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
          </body>
          </html>
        `);
        letterWindow.document.close();
        
        console.log('🔍 DEBUG: Confirmation letter preview window created and content written');
      }
    } catch (error) {
      console.error('Error previewing confirmation letter:', error);
      alert('Error previewing confirmation letter. Please try again.');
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

  const generateApprovalLetter = async (application: Application) => {
    try {
      // Fetch L&D assigned final dates
      const ldDates = await fetchLDAssignedDates(application.internId);
      
      if (!ldDates) {
        alert('Could not fetch L&D assigned dates. Please ensure the intern has an approved mentor request.');
        return;
      }

      // Fetch mentor request data to get college information
      const mentorRequest = await fetchMentorRequestData(application.internId);
      
      if (!mentorRequest) {
        alert('Could not fetch mentor request data. Please ensure the intern has a mentor request.');
        return;
      }
      
      // Use college from mentor request if available, otherwise fall back to institute
      const college = mentorRequest.college || application.institute || `${application.name}'s Institute`;
      
      console.log('🔍 DEBUG: Using data for approval letter:');
      console.log('🔍 DEBUG: College:', college);
      console.log('🔍 DEBUG: Start Date:', ldDates.startDate);
      console.log('🔍 DEBUG: End Date:', ldDates.endDate);

      // Convert images to base64 data URLs for email
      console.log('🔍 DEBUG: Converting images to base64 for email...');
      const logoDataUrl = await convertImageToBase64('/iocl-intern-portal/logo iocl.gif');
      const signatureDataUrl = await convertImageToBase64('/iocl-intern-portal/soumya mam sign.jpg');
      const stampDataUrl = await convertImageToBase64('/iocl-intern-portal/iocl stamp.jpg');
      
      console.log('🔍 DEBUG: Base64 conversion results for email:', {
        logo: logoDataUrl ? 'Success' : 'Failed',
        signature: signatureDataUrl ? 'Success' : 'Failed',
        stamp: stampDataUrl ? 'Success' : 'Failed'
      });

      // First, show the preview
      const letterWindow = window.open('', '_blank', 'width=800,height=1000');
      if (letterWindow) {
        letterWindow.document.open();
        letterWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>Approval Letter - ${application.internId}</title>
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
            .ref-date {
              display: flex;
              justify-content: space-between;
              margin-bottom: 30px;
              font-weight: bold;
              font-size: 16px;
            }
            .subject {
              text-align: center;
              font-weight: bold;
              text-decoration: underline;
              text-decoration-color: #F97316;
              margin: 20px 0;
              font-size: 18px;
              color: #1E40AF;
            }
            .content {
              text-align: justify;
              margin: 20px 0;
              font-size: 16px;
            }
            .conditions {
              margin: 20px 0;
              padding-left: 20px;
            }
            .conditions li {
              margin-bottom: 10px;
              text-align: justify;
              font-size: 15px;
            }
            .signature {
              margin-top: 50px;
              display: flex;
              justify-content: space-between;
              align-items: end;
            }
            .signature-line {
              border-bottom: 2px solid #1E40AF;
              width: 200px;
              height: 60px;
              margin-bottom: 10px;
            }
            .seal-area {
              width: 100px;
              height: 100px;
              border: 2px dashed #F97316;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 12px;
              color: #F97316;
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
            <button class="print-button" onclick="window.print()">🖨️ Print Letter</button>
          <div class="certificate-border">
            <div class="letterhead">
                <img src="${logoDataUrl}" alt="IOCL Logo" style="width: 250px; height: auto; margin-bottom: 20px;">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="company-subtitle">Pipelines Division, Noida</div>
            </div>
            
            <div class="ref-date">
              <span>Ref. No: PL/TRG/15</span>
              <span>Date: ${new Date().toLocaleDateString('en-IN')}</span>
            </div>
            
            <div style="margin-bottom: 20px; font-size: 16px;">
              <strong>To</strong><br>
                ${college}
            </div>
            
            <div class="subject">
              Sub: Approval for Industrial Internship
            </div>
            
            <div style="margin-bottom: 20px; font-size: 16px;">
              Sir/Ma'am,
            </div>
            
            <div class="content">
              We are pleased to inform you that IndianOil Management has accorded the approval for 
              <strong>Mr./Ms. ${application.name}</strong>, to undertake industrial internship from 
                <strong>${new Date(ldDates.startDate).toLocaleDateString('en-IN')}</strong> to <strong>${new Date(ldDates.endDate).toLocaleDateString('en-IN')}</strong> at Indian Oil Corporation Ltd., 
              Pipelines Division, Noida. During the internship, the student will be assigned a Project 
              under the <strong>${application.department}</strong> Department, subject to the following conditions:
            </div>
            
            <ul class="conditions">
                <li>That this arrangement shall be purely temporary in nature and the student will not be allowed to continue beyond ${new Date(new Date(ldDates.endDate).getTime() + 24 * 60 * 60 * 1000).toLocaleDateString('en-IN')}.</li>
              <li>The student will arrange on their own, requisite facility for virtual meeting.</li>
              <li>That the student concerned should not have any claim for employment in Corporation during / after completion of training.</li>
              <li>That the student concerned shall not be entitled to any benefit, whatsoever from the Corporation.</li>
              <li>That the training of the student concerned shall be governed by the rules prescribed in this regard by the management for timings, accessibility of records, discipline etc.</li>
              <li>That the Corporation shall not be responsible for delay in completion of aforesaid training.</li>
              <li>That the student shall submit a copy of his/her project with the respective officer, under whose supervision he/she shall undergo his/her training.</li>
              <li>That the student shall not be allowed to include / write anything in study report, which is detrimental to the interest of the Corporation.</li>
              <li>That the student concerned should bear all type of expenses related to his/her project.</li>
              <li>If, at any stage, it is found that student is indulging in activities, which are detrimental to the interest of the Corporation, the student shall not be allowed to continue with his/her training.</li>
              <li>Copyright in any document whether in form of project report, research document or otherwise, developed by the Intern during period of his/her internship and connected to his/her internship with IOCL shall be owned exclusively by IOCL and IOCL shall be free to use the same in any manner whatsoever. However, Intern shall have a right to use the same for non-commercial academic purposes.</li>
            </ul>
            
            <div class="content">
              Thanking you.
            </div>
            
            <div class="signature">
              <div style="text-align: left;">
                <strong>Date:</strong> ${new Date().toLocaleDateString('en-IN')}
              </div>
              <div style="text-align: center;">
                  <img src="${signatureDataUrl}" alt="L&D Section Head Signature" style="width: 150px; height: auto; margin-bottom: 10px;">

                </div>
                <div style="text-align: center;">
                  <img src="${stampDataUrl}" alt="Official Seal" style="width: 180px; height: auto;">
                  <div style="font-size: 12px; color: #F97316; margin-top: 5px;">OFFICIAL SEAL</div>
                </div>
              </div>
            </div>
        </body>
        </html>
      `);
      letterWindow.document.close();
      }

      // Wait a moment for the preview to load, then send the email
      setTimeout(async () => {
        // Prepare email data with L&D assigned dates and real images (base64)
        const emailData = {
          internEmail: application.email,
          internName: application.name,
          internId: application.internId,
          department: application.department,
          startDate: new Date(ldDates.startDate).toLocaleDateString('en-IN'),
          endDate: new Date(ldDates.endDate).toLocaleDateString('en-IN'),
          college: college,
          logoBase64: logoDataUrl || null,
          signatureBase64: signatureDataUrl || null,
          stampBase64: stampDataUrl || null
        };
        
        console.log('🔍 DEBUG: Final email data college field:', emailData.college);
        console.log('🔍 DEBUG: Complete email data:', emailData);

        console.log('🔍 DEBUG: Sending image data lengths:', {
          logo: emailData.logoBase64 ? emailData.logoBase64.length : 0,
          signature: emailData.signatureBase64 ? emailData.signatureBase64.length : 0,
          stamp: emailData.stampBase64 ? emailData.stampBase64.length : 0
        });

        // Check if we have the intern's email
        if (!application.email) {
          alert('Cannot send confirmation letter: Intern email not available.');
          return;
        }

        // Send email using relative URL that works with Vite proxy
        const response = await fetch('/api/email/send-confirmation-letter', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify(emailData)
        });

        const result = await response.json();

        if (result.success) {
          alert(`Confirmation letter has been sent to ${application.name}'s email address (${application.email}).`);
        } else {
          alert(`Failed to send confirmation letter: ${result.message}`);
        }
      }, 1000); // Wait 1 second for preview to load

    } catch (error) {
      console.error('Error generating approval letter:', error);
      alert('Error generating approval letter. Please try again.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="flex items-center space-x-3 mb-6">
          <FileText className="h-8 w-8 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-800">Track Application</h2>
        </div>

        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg mb-6">
          <p className="text-blue-700">
            This tab ensures transparency in application processing. The stage at which the application 
            is currently at is updated automatically, providing information to both applicants and the L&D team.
          </p>
        </div>

        {/* Search and Filter */}
        {user?.role !== 'intern' && (
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Search by name, intern ID, or department..."
            />
          </div>
          <div className="sm:w-48">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {statusOptions.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading applications...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg mb-6">
            <p className="text-red-700">{error}</p>
            <button onClick={fetchApplications} className="mt-2 px-4 py-2 bg-red-600 text-white rounded-md">Retry</button>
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
                    <span className={`px-2 py-1 text-xs rounded-full flex items-center space-x-1 ${getStatusColor(application.status)}`}>
                      {getStatusIcon(application.status)}
                      <span>{application.status}</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                    <div>
                      <p><strong>Intern ID:</strong> {application.internId}</p>
                      <p><strong>Department:</strong> {application.department}</p>
                    </div>
                    <div>
                      <p><strong>Submitted:</strong> {application.submittedDate}</p>
                      <p><strong>Last Updated:</strong> {application.lastUpdated}</p>
                    </div>
                    <div>
                      {application.mentor && (
                        <p><strong>Assigned Mentor:</strong> {application.mentor}</p>
                      )}
                      <p><strong>Documents:</strong> {application.documents.length} uploaded</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {application.status === 'Approved' && user?.role === 'ld_team' && (
                    <>
                      <button
                        onClick={() => previewApprovalLetter(application)}
                        className="flex items-center space-x-1 px-3 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
                      >
                        <Eye className="h-4 w-4" />
                        <span>Preview</span>
                      </button>
                    <button
                      onClick={() => generateApprovalLetter(application)}
                      className="flex items-center space-x-1 px-3 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 transition-colors duration-200"
                    >
                      <Download className="h-4 w-4" />
                      <span>Send Confirmation Letter</span>
                    </button>
                    </>
                  )}
                </div>
              </div>

              {/* Status Timeline */}
              <div className="mt-6 pt-4 border-t border-gray-200">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Application Timeline</h4>
                <div className="flex items-center space-x-4 text-sm">
                  <div className={`flex items-center space-x-2 ${
                    ['Submitted', 'Under Review', 'Approved', 'Rejected'].includes(application.status) 
                      ? 'text-green-600' : 'text-gray-400'
                  }`}>
                    <div className={`w-3 h-3 rounded-full ${
                      ['Submitted', 'Under Review', 'Approved', 'Rejected'].includes(application.status) 
                        ? 'bg-green-500' : 'bg-gray-300'
                    }`} />
                    <span>Submitted</span>
                  </div>
                  <div className={`w-8 h-0.5 ${
                    ['Under Review', 'Approved', 'Rejected'].includes(application.status) 
                      ? 'bg-green-500' : 'bg-gray-300'
                  }`} />
                  <div className={`flex items-center space-x-2 ${
                    ['Under Review', 'Approved', 'Rejected'].includes(application.status) 
                      ? 'text-green-600' : 'text-gray-400'
                  }`}>
                    <div className={`w-3 h-3 rounded-full ${
                      ['Under Review', 'Approved', 'Rejected'].includes(application.status) 
                        ? 'bg-green-500' : 'bg-gray-300'
                    }`} />
                    <span>Under Review</span>
                  </div>
                  <div className={`w-8 h-0.5 ${
                    ['Approved', 'Rejected'].includes(application.status) 
                      ? 'bg-green-500' : 'bg-gray-300'
                  }`} />
                  <div className={`flex items-center space-x-2 ${
                    application.status === 'Approved' ? 'text-green-600' : 
                    application.status === 'Rejected' ? 'text-red-600' : 'text-gray-400'
                  }`}>
                    <div className={`w-3 h-3 rounded-full ${
                      application.status === 'Approved' ? 'bg-green-500' : 
                      application.status === 'Rejected' ? 'bg-red-500' : 'bg-gray-300'
                    }`} />
                    <span>{application.status === 'Rejected' ? 'Rejected' : 'Approved'}</span>
                  </div>
                </div>
              </div>
            </div>
            ))}
          </div>
        )}

        {filteredApplications.length === 0 && (
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No applications found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrackApplication;