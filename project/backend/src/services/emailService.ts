import nodemailer from 'nodemailer';
import { logger } from '../config/logger';

// Email data interface
interface EmailData {
  to: string;
  subject: string;
  html: string;
}

// Confirmation letter data interface
interface ConfirmationLetterData {
  internId: string;
  internName: string;
  internEmail: string;
  college: string;
  startDate: string;
  endDate: string;
  department: string;
}

// Completion certificate data interface
interface CompletionCertificateData {
  internId: string;
  internName: string;
  internEmail: string;
  college: string;
  startDate: string;
  endDate: string;
  mentorName: string;
  mentorEmail: string;
  mentorContact: string;
  projectTitle: string;
  hrName: string;
  hrEmail: string;
  hrContact: string;
}

// Create transporter function - lazy initialization
function createTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

export class EmailService {
  /**
   * Send confirmation letter as email with downloadable HTML file
   */
  static async sendConfirmationLetterAsPDF(data: ConfirmationLetterData & { 
    logoBase64?: string; 
    signatureBase64?: string; 
    stampBase64?: string; 
  }): Promise<boolean> {
    try {
      logger.info(`EmailService: Starting to send confirmation letter to ${data.internEmail}`);
      
      const subject = `Internship Confirmation Letter - ${data.internName} (${data.internId})`;
      
      logger.info(`EmailService: Generated subject: ${subject}`);
      
      // Use provided images if available, otherwise fall back to generated SVG placeholders
      let logoBase64: string;
      let signatureBase64: string;
      let stampBase64: string;
      
      if (data.logoBase64 && data.signatureBase64 && data.stampBase64) {
        logger.info(`EmailService: Using provided uploaded images for confirmation letter`);
        logoBase64 = data.logoBase64;
        signatureBase64 = data.signatureBase64;
        stampBase64 = data.stampBase64;
      } else {
        logger.info(`EmailService: Using generated SVG images as fallback for confirmation letter`);
        logoBase64 = this.generateLogoBase64();
        signatureBase64 = this.generateSignatureBase64();
        stampBase64 = this.generateStampBase64();
      }
      
      logger.info(`EmailService: Logo base64 length: ${logoBase64.length}`);
      logger.info(`EmailService: Signature base64 length: ${signatureBase64.length}`);
      logger.info(`EmailService: Stamp base64 length: ${stampBase64.length}`);
      
      const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Confirmation Letter - ${data.internId}</title>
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
          @media print {
            body { padding: 20px; font-size: 12px; }
            .certificate-border { border-width: 4px; padding: 20px; }
          }
        </style>
      </head>
      <body>
        <div class="certificate-border">
          <div class="letterhead">
            <img src="${logoBase64}" alt="IOCL Logo" style="width: 250px; height: auto; margin-bottom: 20px;">
            <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
            <div class="company-subtitle">Pipelines Division, Noida</div>
          </div>
          
          <div class="ref-date">
            <span>Ref. No: PL/TRG/15</span>
            <span>Date: ${new Date().toLocaleDateString('en-IN')}</span>
          </div>
          
          <div style="margin-bottom: 20px; font-size: 16px;">
            <strong>To</strong><br>
            ${data.college}
          </div>
          
          <div class="subject">
            Sub: Approval for Industrial Internship
          </div>
          
          <div style="margin-bottom: 20px; font-size: 16px;">
            Sir/Ma'am,
          </div>
          
          <div class="content">
            We are pleased to inform you that IndianOil Management has accorded the approval for 
            <strong>Mr./Ms. ${data.internName}</strong>, to undertake industrial internship from 
            <strong>${data.startDate}</strong> to <strong>${data.endDate}</strong> at Indian Oil Corporation Ltd., 
            Pipelines Division, Noida. During the internship, the student will be assigned a Project 
            under the <strong>${data.department}</strong> Department, subject to the following conditions:
          </div>
          
          <ul class="conditions">
            <li>That this arrangement shall be purely temporary in nature and the student will not be allowed to continue beyond ${this.calculateDayAfterEndDate(data.endDate)}.</li>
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
              <img src="${signatureBase64}" alt="L&D Section Head Signature" style="width: 150px; height: auto; margin-bottom: 10px;">
            </div>
            <div style="text-align: center;">
              <img src="${stampBase64}" alt="Official Seal" style="width: 180px; height: auto;">
              <div style="font-size: 12px; color: #F97316; margin-top: 5px;">OFFICIAL SEAL</div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

      logger.info(`EmailService: Generated HTML content, length: ${htmlContent.length} characters`);

      // Send email with HTML file attachment (downloadable and printable)
      const result = await this.sendEmailWithHTMLContent({
        to: data.internEmail,
        subject,
        html: htmlContent,
        internName: data.internName,
        filename: `${data.internName}_confirmation_letter.html`,
        message: `Please find the attached confirmation letter for ${data.internName} as an HTML file.`
      });

      logger.info(`EmailService: sendConfirmationLetterAsPDF result: ${result}`);
      return result;
    } catch (error) {
      logger.error(`EmailService: Error in sendConfirmationLetterAsPDF:`, error);
      return false;
    }
  }

  /**
   * Send completion certificate as email with downloadable HTML file
   */
  static async sendCompletionCertificate(data: CompletionCertificateData & { 
    logoBase64?: string; 
    signatureBase64?: string; 
    stampBase64?: string; 
  }): Promise<boolean> {
    try {
      logger.info(`EmailService: Starting to send completion certificate to ${data.internEmail}`);
      
      const subject = `Industrial Internship Completion Certificate - ${data.internName} (${data.internId})`;
      
      // Use provided images if available, otherwise fall back to generated SVG placeholders
      let logoBase64: string;
      let signatureBase64: string;
      let stampBase64: string;
      
      if (data.logoBase64 && data.signatureBase64 && data.stampBase64) {
        logger.info(`EmailService: Using provided uploaded images for completion certificate`);
        logoBase64 = data.logoBase64;
        signatureBase64 = data.signatureBase64;
        stampBase64 = data.stampBase64;
      } else {
        logger.info(`EmailService: Using generated SVG images as fallback for completion certificate`);
        logoBase64 = this.generateLogoBase64();
        signatureBase64 = this.generateSignatureBase64();
        stampBase64 = this.generateStampBase64();
      }
      
      const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Completion Certificate - ${data.internId}</title>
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
          @media print {
            body { padding: 20px; font-size: 12px; }
            .certificate-border { border-width: 4px; padding: 20px; }
          }
        </style>
      </head>
      <body>
        <div class="certificate-border">
          <div class="letterhead">
            <img src="${logoBase64}" alt="IOCL Logo" style="width: 250px; height: auto; margin-bottom: 20px;">
            <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
            <div class="company-subtitle">Pipelines Division, Noida</div>
          </div>
          
                        <div class="to-section">
                <strong>To</strong><br>
                ${data.college}
              </div>
          
          <div class="certificate-title">
            Industrial Internship Completion Certificate
          </div>
          
          <div class="certificate-text">
            This is to certify that the below student has completed the Industrial Internship Project for the period from <strong>${new Date(data.startDate).toLocaleDateString('en-IN')}</strong> to <strong>${new Date(data.endDate).toLocaleDateString('en-IN')}</strong>.
          </div>
          
          <table class="details-table">
            <tr>
              <th>Name of the Student/s & Roll No/s.</th>
              <td>Mr./Ms. ${data.internName} (${data.internId})</td>
            </tr>
            <tr>
              <th>Name of the Industry Mentor</th>
              <td>${data.mentorName}</td>
            </tr>
            <tr>
              <th>Email Id of the Industry mentor</th>
              <td>${data.mentorEmail}</td>
            </tr>
            <tr>
              <th>Contact No of the Industry mentor</th>
              <td>${data.mentorContact}</td>
            </tr>
            <tr>
              <th>Project Title</th>
              <td>${data.projectTitle}</td>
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
                <img src="${signatureBase64}" alt="L&D Section Head Signature" style="width: 150px; height: auto; margin-bottom: 10px;">
              </div>
              <div style="text-align: center;">
                <img src="${stampBase64}" alt="Official Seal" style="width: 180px; height: auto;">
                <div style="font-size: 12px; color: #F97316; margin-top: 5px;">OFFICIAL SEAL</div>
              </div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

      const result = await this.sendEmailWithHTMLContent({
        to: data.internEmail,
        subject,
        html: htmlContent,
        internName: data.internName,
        filename: `${data.internName}_completion_certificate.html`,
        message: `Please find the attached completion certificate for ${data.internName} as an HTML file.`
      });

      return result;
    } catch (error) {
      logger.error(`EmailService: Error in sendCompletionCertificate:`, error);
      return false;
    }
  }

  /**
   * Generic email sending method
   */
  private static async sendEmail(emailData: EmailData): Promise<boolean> {
    try {
      logger.info(`🔍 DEBUG: sendEmail called with:`, {
        to: emailData.to,
        subject: emailData.subject,
        htmlLength: emailData.html.length
      });
      
      const mailOptions = {
        from: process.env.SMTP_USER || 'your-email@gmail.com',
        to: emailData.to,
        subject: emailData.subject,
        html: emailData.html
      };

      logger.info(`🔍 DEBUG: Mail options:`, mailOptions);
      logger.info(`🔍 DEBUG: SMTP_USER: ${process.env.SMTP_USER}`);

      const info = await createTransporter().sendMail(mailOptions);
      logger.info(`Email sent successfully to ${emailData.to}: ${info.messageId}`);
      return true;
    } catch (error) {
      logger.error(`Failed to send email to ${emailData.to}:`, error);
      logger.error(`🔍 DEBUG: Full email error:`, error);
      return false;
    }
  }

  /**
   * Generic email sending method with HTML attachment (no duplicate content in body)
   */
  private static async sendEmailWithHTMLContent(emailData: EmailData & { internName: string; filename: string; message: string }): Promise<boolean> {
    try {
      const mailOptions = {
        from: process.env.SMTP_USER || 'your-email@gmail.com',
        to: emailData.to,
        subject: emailData.subject,
        html: emailData.message, // Send only the message text, not the full HTML document
        attachments: [
          {
            filename: emailData.filename,
            content: emailData.html,
            contentType: 'text/html'
          }
        ]
      };

      const info = await createTransporter().sendMail(mailOptions);
      logger.info(`Email with HTML attachment sent successfully to ${emailData.to}: ${info.messageId}`);
      return true;
    } catch (error) {
      logger.error(`Failed to send email with HTML attachment to ${emailData.to}:`, error);
      return false;
    }
  }

  /**
   * Calculate the day after the end date
   */
  private static calculateDayAfterEndDate(endDate: string): string {
    const date = new Date(endDate);
    date.setDate(date.getDate() + 1);
    return date.toLocaleDateString('en-IN');
  }

  /**
   * Generates a simple SVG logo as base64 data URL
   */
  private static generateLogoBase64(): string {
    const svg = `
      <svg width="120" height="80" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="80" fill="#1E40AF" rx="10"/>
        <text x="60" y="45" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="white" text-anchor="middle">IOCL</text>
        <text x="60" y="65" font-family="Arial, sans-serif" font-size="12" fill="white" text-anchor="middle">LOGO</text>
      </svg>
    `;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }

  /**
   * Generates a simple SVG signature as base64 data URL
   */
  private static generateSignatureBase64(): string {
    const svg = `
      <svg width="150" height="80" xmlns="http://www.w3.org/2000/svg">
        <rect width="150" height="80" fill="#F97316" rx="10"/>
        <text x="75" y="45" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="white" text-anchor="middle">SIGNATURE</text>
        <text x="75" y="65" font-family="Arial, sans-serif" font-size="12" fill="white" text-anchor="middle">L&D HEAD</text>
      </svg>
    `;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }

  /**
   * Generates a simple SVG stamp as base64 data URL
   */
  private static generateStampBase64(): string {
    const svg = `
      <svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="50" r="45" fill="#1E40AF"/>
        <text x="50" y="45" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="white" text-anchor="middle">OFFICIAL</text>
        <text x="50" y="60" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="white" text-anchor="middle">SEAL</text>
        <text x="50" y="75" font-family="Arial, sans-serif" font-size="10" fill="white" text-anchor="middle">IOCL</text>
      </svg>
    `;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }

  /**
   * Send mentor request notification to HOD
   */
  static async sendMentorRequestToHOD(
    hodEmail: string,
    hodName: string,
    internName: string,
    internId: string,
    department: string,
    ldTeamMemberName: string,
    requestDate: string
  ): Promise<boolean> {
    try {
      const subject = `Mentor Request - ${internName} (${internId})`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Mentor Request Notification</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #1E40AF;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #F97316;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .details-box {
              background: #f8fafc;
              border: 2px solid #1E40AF;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .detail-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #1E40AF;
              display: inline-block;
              width: 150px;
            }
            .value {
              color: #333;
            }
            .action-required {
              background: #FEF3C7;
              border: 1px solid #F59E0B;
              border-radius: 6px;
              padding: 15px;
              margin: 20px 0;
            }
            .action-required h3 {
              color: #D97706;
              margin-top: 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Mentor Request Notification</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${hodName}</strong>,</p>
              
              <p>The L&D team has submitted a mentor request for an intern in your department. Here are the details:</p>
              
              <div class="details-box">
                <div class="detail-item">
                  <span class="label">Intern Name:</span>
                  <span class="value">${internName}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Intern ID:</span>
                  <span class="value">${internId}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Department:</span>
                  <span class="value">${department}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Requested By:</span>
                  <span class="value">${ldTeamMemberName}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Request Date:</span>
                  <span class="value">${requestDate}</span>
                </div>
              </div>
              
              <div class="action-required">
                <h3>⚠️ Action Required</h3>
                <p>Please review this request and assign an appropriate mentor from your department. You can access the mentor assignment portal to complete this process.</p>
              </div>
              
              <p>If you have any questions, please contact the L&D team member who submitted this request.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br>L&D Team<br>Indian Oil Corporation Limited</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: hodEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Mentor request notification sent successfully to HOD ${hodEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending mentor request notification to HOD ${hodEmail}:`, error);
      return false;
    }
  }

  /**
   * Send intern confirmation letter email
   */
  static async sendInternConfirmationLetter(data: { 
    internEmail: string; 
    internName: string; 
    internId: string; 
    department: string; 
    startDate: string; 
    endDate: string; 
    mentorName: string; 
    mentorEmail: string; 
  }): Promise<boolean> {
    try {
      const subject = `Internship Confirmation - ${data.internName} (${data.internId})`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Internship Confirmation</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #1E40AF;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #F97316;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .details-box {
              background: #f8fafc;
              border: 2px solid #1E40AF;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .detail-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #1E40AF;
              display: inline-block;
              width: 150px;
            }
            .value {
              color: #333;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Internship Confirmation</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${data.internName}</strong>,</p>
              
              <p>Congratulations! Your internship at Indian Oil Corporation Limited has been confirmed. Here are the details:</p>
              
              <div class="details-box">
                <div class="detail-item">
                  <span class="label">Intern ID:</span>
                  <span class="value">${data.internId}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Department:</span>
                  <span class="value">${data.department}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Start Date:</span>
                  <span class="value">${data.startDate}</span>
                </div>
                <div class="detail-item">
                  <span class="label">End Date:</span>
                  <span class="value">${data.endDate}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Mentor Name:</span>
                  <span class="value">${data.mentorName}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Mentor Email:</span>
                  <span class="value">${data.mentorEmail}</span>
                </div>
              </div>
              
              <p>Your mentor will contact you shortly to discuss your project details and get you started with your internship.</p>
              
              <p>If you have any questions, please don't hesitate to contact your mentor or the L&D team.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br>L&D Team<br>Indian Oil Corporation Limited</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: data.internEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Intern confirmation letter sent successfully to ${data.internEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending intern confirmation letter to ${data.internEmail}:`, error);
      return false;
    }
  }

  /**
   * Send mentor request rejection notification to L&D team
   */
  static async sendMentorRequestRejectedToLD(
    ldTeamMemberEmail: string,
    ldTeamMemberName: string,
    internName: string,
    internId: string,
    department: string,
    rejectionReason: string,
    rejectedBy: string
  ): Promise<boolean> {
    try {
      const subject = `Mentor Request Rejected - ${internName} (${internId})`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Mentor Request Rejection Notification</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #DC2626;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #DC2626;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .details-box {
              background: #f8fafc;
              border: 2px solid #DC2626;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .detail-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #1E40AF;
              display: inline-block;
              width: 150px;
            }
            .value {
              color: #333;
            }
            .rejection-reason {
              background: #FEE2E2;
              border: 1px solid #DC2626;
              border-radius: 6px;
              padding: 15px;
              margin: 20px 0;
            }
            .rejection-reason h3 {
              color: #DC2626;
              margin-top: 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Mentor Request Rejection Notification</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${ldTeamMemberName}</strong>,</p>
              
              <p>A mentor request has been rejected by the HOD. Here are the details:</p>
              
              <div class="details-box">
                <div class="detail-item">
                  <span class="label">Intern Name:</span>
                  <span class="value">${internName}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Intern ID:</span>
                  <span class="value">${internId}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Department:</span>
                  <span class="value">${department}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Rejected By:</span>
                  <span class="value">${rejectedBy}</span>
                </div>
              </div>
              
              <div class="rejection-reason">
                <h3>❌ Rejection Reason</h3>
                <p>${rejectionReason}</p>
              </div>
              
              <p>Please review the rejection reason and take appropriate action. You may need to:</p>
              <ul>
                <li>Contact the HOD for clarification</li>
                <li>Modify the request based on feedback</li>
                <li>Consider alternative approaches</li>
              </ul>
              
              <p>If you have any questions, please contact the HOD who rejected this request.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br>HOD Team<br>Indian Oil Corporation Limited</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: ldTeamMemberEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Mentor request rejection notification sent successfully to L&D team member ${ldTeamMemberEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending mentor request rejection notification to L&D team member ${ldTeamMemberEmail}:`, error);
      return false;
    }
  }

  /**
   * Send mentor assigned notification to L&D team
   */
  static async sendMentorAssignedToLD(
    ldTeamMemberEmail: string,
    ldTeamMemberName: string,
    internName: string,
    internId: string,
    mentorName: string,
    mentorEmail: string,
    department: string
  ): Promise<boolean> {
    try {
      const subject = `Mentor Assigned - ${internName} (${internId})`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Mentor Assignment Notification</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #1E40AF;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #F97316;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .details-box {
              background: #f8fafc;
              border: 2px solid #1E40AF;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .detail-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #1E40AF;
              display: inline-block;
              width: 150px;
            }
            .value {
              color: #333;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Mentor Assignment Notification</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${ldTeamMemberName}</strong>,</p>
              
              <p>A mentor has been assigned for the intern you requested. Here are the details:</p>
              
              <div class="details-box">
                <div class="detail-item">
                  <span class="label">Intern Name:</span>
                  <span class="value">${internName}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Intern ID:</span>
                  <span class="value">${internId}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Department:</span>
                  <span class="value">${department}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Mentor Name:</span>
                  <span class="value">${mentorName}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Mentor Email:</span>
                  <span class="value">${mentorEmail}</span>
                </div>
              </div>
              
              <p>The intern is now active and can begin their project work under the assigned mentor.</p>
              
              <p>Please ensure all necessary documentation and project details are provided to the intern.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br>HOD Team<br>Indian Oil Corporation Limited</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: ldTeamMemberEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Mentor assigned notification sent successfully to L&D team member ${ldTeamMemberEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending mentor assigned notification to L&D team member ${ldTeamMemberEmail}:`, error);
      return false;
    }
  }

  /**
   * Send mentor assignment notification to assigned mentor
   */
  static async sendMentorAssignmentNotification(
    mentorEmail: string,
    mentorName: string,
    internName: string,
    internId: string,
    internEmail: string,
    internPhone: string,
    course: string,
    institute: string,
    college: string,
    department: string,
    startDate: Date,
    endDate: Date,
    hodName: string,
    hodEmail: string
  ): Promise<boolean> {
    try {
      logger.info(`🔍 DEBUG: EmailService.sendMentorAssignmentNotification called with:`, {
        mentorEmail,
        mentorName,
        internName,
        internId,
        internEmail,
        internPhone,
        course,
        institute,
        college,
        department,
        startDate,
        endDate,
        hodName,
        hodEmail
      });
      
      const subject = `Mentor Assignment - ${internName} (${internId})`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Mentor Assignment Notification</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #1E40AF;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #F97316;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .details-box {
              background: #f8fafc;
              border: 2px solid #1E40AF;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .detail-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #1E40AF;
              display: inline-block;
              width: 150px;
            }
            .value {
              color: #333;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
            .important-note {
              background: #fef3c7;
              border: 2px solid #f59e0b;
              border-radius: 8px;
              padding: 15px;
              margin: 20px 0;
            }
            .important-note h4 {
              color: #d97706;
              margin-top: 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Mentor Assignment Notification</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${mentorName}</strong>,</p>
              
              <p>Congratulations! You have been assigned as a mentor for an intern in your department. Here are the complete details:</p>
              
              <div class="details-box">
                <div class="detail-item">
                  <span class="label">Intern Name:</span>
                  <span class="value">${internName}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Intern ID:</span>
                  <span class="value">${internId}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Intern Email:</span>
                  <span class="value">${internEmail}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Intern Phone:</span>
                  <span class="value">${internPhone}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Course:</span>
                  <span class="value">${course}</span>
                </div>
                <div class="detail-item">
                  <span class="label">College/University:</span>
                  <span class="value">${college}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Department:</span>
                  <span class="value">${department}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Start Date:</span>
                  <span class="value">${startDate.toLocaleDateString('en-IN')}</span>
                </div>
                <div class="detail-item">
                  <span class="label">End Date:</span>
                  <span class="value">${endDate.toLocaleDateString('en-IN')}</span>
                </div>
              </div>
              
              <div class="important-note">
                <h4>📋 Your Responsibilities as a Mentor:</h4>
                <ul>
                  <li>Guide the intern through their project work</li>
                  <li>Provide regular feedback and support</li>
                  <li>Monitor intern's progress and performance</li>
                  <li>Assign tasks and review completed work</li>
                  <li>Conduct regular meetings with the intern</li>
                  <li>Evaluate the intern's final project submission</li>
                </ul>
              </div>
              
              <p>The intern will be able to submit their project and communicate with you through the portal. You can access your mentor dashboard to view intern details, assign tasks, and provide feedback.</p>
              
              <p>If you have any questions or need assistance, please contact the HOD or L&D team.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br><strong>${hodName}</strong><br>HOD - ${department}<br>${hodEmail}</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: mentorEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Mentor assignment notification sent successfully to ${mentorEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending mentor assignment notification to ${mentorEmail}:`, error);
      return false;
    }
  }

  /**
   * Send intern completion letter email
   */
  static async sendInternCompletionLetter(data: { 
    internEmail: string; 
    internName: string; 
    internId: string; 
    department: string; 
    startDate: string; 
    endDate: string; 
    mentorName: string; 
    mentorEmail: string; 
    projectTitle: string; 
  }): Promise<boolean> {
    try {
      const subject = `Internship Completion Letter - ${data.internName} (${data.internId})`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Internship Completion Letter - ${data.internId}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #1E40AF;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #F97316;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .details-box {
              background: #f8fafc;
              border: 2px solid #1E40AF;
              padding: 20px;
              margin: 20px 0;
              border-radius: 8px;
            }
            .detail-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #1E40AF;
              display: inline-block;
              width: 150px;
            }
            .value {
              color: #333;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Internship Completion Letter</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${data.internName}</strong>,</p>
              
              <p>Congratulations! You have successfully completed your internship at Indian Oil Corporation Limited.</p>
              
              <div class="details-box">
                <div class="detail-item">
                  <span class="label">Intern ID:</span>
                  <span class="value">${data.internId}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Department:</span>
                  <span class="value">${data.department}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Start Date:</span>
                  <span class="value">${data.startDate}</span>
                </div>
                <div class="detail-item">
                  <span class="label">End Date:</span>
                  <span class="value">${data.endDate}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Mentor Name:</span>
                  <span class="value">${data.mentorName}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Mentor Email:</span>
                  <span class="value">${data.mentorEmail}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Project Title:</span>
                  <span class="value">${data.projectTitle}</span>
                </div>
              </div>
              
              <p>We appreciate your hard work and dedication during your internship period. We wish you all the best in your future endeavors.</p>
              
              <p>If you have any questions or need further assistance, please don't hesitate to contact us.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br>L&D Department<br>Indian Oil Corporation Limited</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: data.internEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Intern completion letter sent successfully to ${data.internEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending intern completion letter to ${data.internEmail}:`, error);
      return false;
    }
  }

  /**
   * Send intern credentials email
   */
  static async sendInternCredentials(data: { internEmail: string; internName: string; username: string; password: string }): Promise<boolean> {
    try {
      const subject = `Your Internship Portal Credentials - ${data.internName}`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Internship Portal Credentials</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #1E40AF;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .welcome {
              font-size: 18px;
              color: #333;
              margin-bottom: 20px;
            }
            .credentials-box {
              background: #f8fafc;
              border: 2px solid #1E40AF;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .credential-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #1E40AF;
              display: inline-block;
              width: 120px;
            }
            .value {
              color: #333;
              font-family: monospace;
              background: white;
              padding: 5px 10px;
              border-radius: 4px;
              border: 1px solid #ddd;
            }
            .important {
              background: #FEF3C7;
              border: 1px solid #F59E0B;
              border-radius: 6px;
              padding: 15px;
              margin: 20px 0;
            }
            .important h3 {
              color: #D97706;
              margin-top: 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div style="color: #F97316; font-weight: 600;">Internship Portal</div>
            </div>
            
            <div class="welcome">
              Welcome to the IOCL Internship Portal, <strong>${data.internName}</strong>!
            </div>
            
            <p>Your application has been successfully submitted and your account has been created. Here are your login credentials:</p>
            
            <div class="credentials-box">
              <div class="credential-item">
                <span class="label">Username:</span>
                <span class="value">${data.username}</span>
              </div>
              <div class="credential-item">
                <span class="label">Password:</span>
                <span class="value">${data.password}</span>
              </div>
            </div>
            
            <div class="important">
              <h3>⚠️ Important Security Notice</h3>
              <p>Please keep your credentials secure and do not share them with anyone. You can change your password after your first login.</p>
            </div>
            
            <p><strong>Next Steps:</strong></p>
            <ol>
              <li>Visit the internship portal</li>
              <li>Login using the credentials above</li>
              <li>Complete your profile and upload required documents</li>
              <li>Wait for mentor assignment and project details</li>
            </ol>
            
            <div class="footer">
              <p>If you have any questions, please contact the L&D department.</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: data.internEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Intern credentials email sent successfully to ${data.internEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending intern credentials email to ${data.internEmail}:`, error);
      return false;
    }
  }

  /**
   * Send password reset email
   */
  static async sendPasswordReset(
    internEmail: string,
    internName: string,
    resetToken: string
  ): Promise<boolean> {
    try {
      const subject = `Password Reset Request - IOCL Internship Portal`;
      
      // Create reset link (frontend will handle the actual reset page)
      const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:4173'}/reset-password?token=${resetToken}`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Password Reset Request</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #1E40AF;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #F97316;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .reset-button {
              display: inline-block;
              background: #1E40AF;
              color: white;
              padding: 15px 30px;
              text-decoration: none;
              border-radius: 8px;
              font-weight: bold;
              margin: 20px 0;
              text-align: center;
            }
            .reset-button:hover {
              background: #1e3a8a;
            }
            .important {
              background: #FEF3C7;
              border: 1px solid #F59E0B;
              border-radius: 6px;
              padding: 15px;
              margin: 20px 0;
            }
            .important h3 {
              color: #D97706;
              margin-top: 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
            .token-info {
              background: #f8fafc;
              border: 2px solid #1E40AF;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
              font-family: monospace;
              text-align: center;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Password Reset Request</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${internName}</strong>,</p>
              
              <p>We received a request to reset your password for your IOCL Internship Portal account.</p>
              
              <div class="important">
                <h3>⚠️ Security Notice</h3>
                <p>If you didn't request this password reset, please ignore this email. Your password will remain unchanged.</p>
              </div>
              
              <p>To reset your password, click the button below:</p>
              
              <div style="text-align: center;">
                <a href="${resetLink}" class="reset-button">Reset My Password</a>
              </div>
              
              <p><strong>Or copy and paste this link into your browser:</strong></p>
              <div class="token-info">
                ${resetLink}
              </div>
              
              <div class="important">
                <h3>⏰ Important</h3>
                <p>This password reset link will expire in <strong>1 hour</strong> for security reasons.</p>
                <p>If the link expires, you'll need to request a new password reset.</p>
              </div>
              
              <p>If you have any questions or need assistance, please contact the L&D department.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br>L&D Team<br>Indian Oil Corporation Limited</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: internEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Password reset email sent successfully to ${internEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending password reset email to ${internEmail}:`, error);
      return false;
    }
  }

  /**
   * Send password reset success confirmation email
   */
  static async sendPasswordResetSuccess(
    internEmail: string,
    internName: string
  ): Promise<boolean> {
    try {
      const subject = `Password Reset Successful - IOCL Internship Portal`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Password Reset Successful</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #10B981;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #10B981;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .success-box {
              background: #D1FAE5;
              border: 2px solid #10B981;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
              text-align: center;
            }
            .success-box h3 {
              color: #065F46;
              margin-top: 0;
            }
            .login-button {
              display: inline-block;
              background: #10B981;
              color: white;
              padding: 15px 30px;
              text-decoration: none;
              border-radius: 8px;
              font-weight: bold;
              margin: 20px 0;
              text-align: center;
            }
            .login-button:hover {
              background: #059669;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Password Reset Successful</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${internName}</strong>,</p>
              
              <div class="success-box">
                <h3>✅ Password Reset Successful!</h3>
                <p>Your password has been successfully reset. You can now log in to your account with your new password.</p>
              </div>
              
              <p>To access your account, click the button below:</p>
              
              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:4173'}/login" class="login-button">Login to Portal</a>
              </div>
              
              <div class="success-box">
                <h3>🔒 Security Reminder</h3>
                <p>Please keep your new password secure and don't share it with anyone.</p>
                <p>If you didn't reset your password, please contact the L&D department immediately.</p>
              </div>
              
              <p>If you have any questions or need assistance, please don't hesitate to contact us.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br>L&D Team<br>Indian Oil Corporation Limited</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: internEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Password reset success email sent successfully to ${internEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending password reset success email to ${internEmail}:`, error);
      return false;
    }
  }

  /**
   * Send task assignment notification to intern
   */
  static async sendTaskAssignmentNotification(
    internEmail: string,
    internName: string,
    taskTitle: string,
    taskDescription: string,
    dueDate: Date,
    priority: string,
    mentorName: string,
    mentorEmail: string
  ): Promise<boolean> {
    try {
      const subject = `New Task Assigned - ${taskTitle}`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Task Assignment Notification</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #1E40AF;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #F97316;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .task-box {
              background: #f8fafc;
              border: 2px solid #1E40AF;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .task-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #1E40AF;
              display: inline-block;
              width: 120px;
            }
            .value {
              color: #333;
            }
            .priority-high {
              color: #DC2626;
              font-weight: bold;
            }
            .priority-medium {
              color: #F59E0B;
              font-weight: bold;
            }
            .priority-low {
              color: #10B981;
              font-weight: bold;
            }
            .action-required {
              background: #FEF3C7;
              border: 1px solid #F59E0B;
              border-radius: 6px;
              padding: 15px;
              margin: 20px 0;
            }
            .action-required h3 {
              color: #D97706;
              margin-top: 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Task Assignment Notification</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${internName}</strong>,</p>
              
              <p>Your mentor has assigned you a new task. Please review the details below:</p>
              
              <div class="task-box">
                <div class="task-item">
                  <span class="label">Task Title:</span>
                  <span class="value">${taskTitle}</span>
                </div>
                <div class="task-item">
                  <span class="label">Description:</span>
                  <span class="value">${taskDescription}</span>
                </div>
                <div class="task-item">
                  <span class="label">Due Date:</span>
                  <span class="value">${dueDate.toLocaleDateString('en-IN')}</span>
                </div>
                <div class="task-item">
                  <span class="label">Priority:</span>
                  <span class="value priority-${priority.toLowerCase()}">${priority}</span>
                </div>
                <div class="task-item">
                  <span class="label">Assigned By:</span>
                  <span class="value">${mentorName}</span>
                </div>
              </div>
              
              <div class="action-required">
                <h3>📋 Action Required</h3>
                <p>Please log in to your internship portal to:</p>
                <ul>
                  <li>Review the complete task details</li>
                  <li>Update task status as you progress</li>
                  <li>Submit your completed work</li>
                  <li>Communicate with your mentor if needed</li>
                </ul>
              </div>
              
              <p>If you have any questions about this task, please contact your mentor at <strong>${mentorEmail}</strong>.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br><strong>${mentorName}</strong><br>Mentor<br>${mentorEmail}</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: internEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Task assignment notification sent successfully to intern ${internEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending task assignment notification to intern ${internEmail}:`, error);
      return false;
    }
  }

  /**
   * Send meeting notification to intern
   */
  static async sendMeetingNotification(
    internEmail: string,
    internName: string,
    meetingTitle: string,
    meetingDate: Date,
    meetingTime: string,
    meetingType: string,
    agenda: string,
    location: string,
    meetingLink: string,
    mentorName: string,
    mentorEmail: string
  ): Promise<boolean> {
    try {
      const subject = `Meeting Scheduled - ${meetingTitle}`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Meeting Notification</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #1E40AF;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #F97316;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .meeting-box {
              background: #f8fafc;
              border: 2px solid #1E40AF;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .meeting-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #1E40AF;
              display: inline-block;
              width: 120px;
            }
            .value {
              color: #333;
            }
            .meeting-link {
              background: #1E40AF;
              color: white;
              padding: 10px 20px;
              text-decoration: none;
              border-radius: 6px;
              display: inline-block;
              margin: 10px 0;
            }
            .meeting-link:hover {
              background: #1e3a8a;
            }
            .reminder {
              background: #FEF3C7;
              border: 1px solid #F59E0B;
              border-radius: 6px;
              padding: 15px;
              margin: 20px 0;
            }
            .reminder h3 {
              color: #D97706;
              margin-top: 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Meeting Notification</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${internName}</strong>,</p>
              
              <p>Your mentor has scheduled a meeting with you. Here are the details:</p>
              
              <div class="meeting-box">
                <div class="meeting-item">
                  <span class="label">Meeting Title:</span>
                  <span class="value">${meetingTitle}</span>
                </div>
                <div class="meeting-item">
                  <span class="label">Date:</span>
                  <span class="value">${meetingDate.toLocaleDateString('en-IN')}</span>
                </div>
                <div class="meeting-item">
                  <span class="label">Time:</span>
                  <span class="value">${meetingTime}</span>
                </div>
                <div class="meeting-item">
                  <span class="label">Type:</span>
                  <span class="value">${meetingType}</span>
                </div>
                <div class="meeting-item">
                  <span class="label">Agenda:</span>
                  <span class="value">${agenda || 'No agenda specified'}</span>
                </div>
                <div class="meeting-item">
                  <span class="label">Location:</span>
                  <span class="value">${location || 'Virtual Meeting'}</span>
                </div>
                <div class="meeting-item">
                  <span class="label">Organized By:</span>
                  <span class="value">${mentorName}</span>
                </div>
              </div>
              
              ${meetingLink ? `
              <div style="text-align: center; margin: 20px 0;">
                <a href="${meetingLink}" class="meeting-link">Join Meeting</a>
              </div>
              ` : ''}
              
              <div class="reminder">
                <h3>⏰ Meeting Reminder</h3>
                <p>Please ensure you:</p>
                <ul>
                  <li>Join the meeting on time</li>
                  <li>Have your project updates ready</li>
                  <li>Prepare any questions you may have</li>
                  <li>Test your audio/video equipment beforehand</li>
                </ul>
              </div>
              
              <p>If you have any questions or need to reschedule, please contact your mentor at <strong>${mentorEmail}</strong>.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br><strong>${mentorName}</strong><br>Mentor<br>${mentorEmail}</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: internEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Meeting notification sent successfully to intern ${internEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending meeting notification to intern ${internEmail}:`, error);
      return false;
    }
  }

  /**
   * Send task completion notification to mentor
   */
  static async sendTaskCompletionNotification(
    mentorEmail: string,
    mentorName: string,
    internName: string,
    internId: string,
    taskTitle: string,
    taskDescription: string,
    completedDate: Date
  ): Promise<boolean> {
    try {
      const subject = `Task Completed - ${taskTitle} by ${internName}`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Task Completion Notification</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #10B981;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #10B981;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .task-box {
              background: #D1FAE5;
              border: 2px solid #10B981;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .task-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #065F46;
              display: inline-block;
              width: 120px;
            }
            .value {
              color: #333;
            }
            .action-required {
              background: #FEF3C7;
              border: 1px solid #F59E0B;
              border-radius: 6px;
              padding: 15px;
              margin: 20px 0;
            }
            .action-required h3 {
              color: #D97706;
              margin-top: 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Task Completion Notification</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${mentorName}</strong>,</p>
              
              <p>Great news! Your intern has completed a task. Here are the details:</p>
              
              <div class="task-box">
                <div class="task-item">
                  <span class="label">Intern Name:</span>
                  <span class="value">${internName}</span>
                </div>
                <div class="task-item">
                  <span class="label">Intern ID:</span>
                  <span class="value">${internId}</span>
                </div>
                <div class="task-item">
                  <span class="label">Task Title:</span>
                  <span class="value">${taskTitle}</span>
                </div>
                <div class="task-item">
                  <span class="label">Task Description:</span>
                  <span class="value">${taskDescription}</span>
                </div>
                <div class="task-item">
                  <span class="label">Completed Date:</span>
                  <span class="value">${completedDate.toLocaleDateString('en-IN')}</span>
                </div>
              </div>
              
              <div class="action-required">
                <h3>📋 Action Required</h3>
                <p>Please log in to your mentor dashboard to:</p>
                <ul>
                  <li>Review the completed task</li>
                  <li>Provide feedback to the intern</li>
                  <li>Update the task status</li>
                  <li>Assign new tasks if needed</li>
                </ul>
              </div>
              
              <p>This is a great opportunity to provide constructive feedback and guide your intern's development.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br>L&D Team<br>Indian Oil Corporation Limited</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: mentorEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Task completion notification sent successfully to mentor ${mentorEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending task completion notification to mentor ${mentorEmail}:`, error);
      return false;
    }
  }

  /**
   * Send project submission notification to mentor
   */
  static async sendProjectSubmissionNotification(
    mentorEmail: string,
    mentorName: string,
    internName: string,
    internId: string,
    projectTitle: string,
    submittedDate: Date
  ): Promise<boolean> {
    try {
      const subject = `Project Submitted - ${projectTitle} by ${internName}`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Project Submission Notification</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #1E40AF;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #F97316;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .project-box {
              background: #f8fafc;
              border: 2px solid #1E40AF;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .project-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #1E40AF;
              display: inline-block;
              width: 120px;
            }
            .value {
              color: #333;
            }
            .action-required {
              background: #FEF3C7;
              border: 1px solid #F59E0B;
              border-radius: 6px;
              padding: 15px;
              margin: 20px 0;
            }
            .action-required h3 {
              color: #D97706;
              margin-top: 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">Project Submission Notification</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>${mentorName}</strong>,</p>
              
              <p>Your intern has submitted their project for review. Here are the details:</p>
              
              <div class="project-box">
                <div class="project-item">
                  <span class="label">Intern Name:</span>
                  <span class="value">${internName}</span>
                </div>
                <div class="project-item">
                  <span class="label">Intern ID:</span>
                  <span class="value">${internId}</span>
                </div>
                <div class="project-item">
                  <span class="label">Project Title:</span>
                  <span class="value">${projectTitle}</span>
                </div>
                <div class="project-item">
                  <span class="label">Submitted Date:</span>
                  <span class="value">${submittedDate.toLocaleDateString('en-IN')}</span>
                </div>
              </div>
              
              <div class="action-required">
                <h3>📋 Action Required</h3>
                <p>Please log in to your mentor dashboard to:</p>
                <ul>
                  <li>Review the submitted project</li>
                  <li>Download and examine the project files</li>
                  <li>Provide detailed feedback</li>
                  <li>Grade the project appropriately</li>
                  <li>Update the project status</li>
                </ul>
              </div>
              
              <p>This is an important milestone in your intern's journey. Please provide constructive feedback to help them grow.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br>L&D Team<br>Indian Oil Corporation Limited</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const result = await this.sendEmail({
        to: mentorEmail,
        subject,
        html: htmlContent
      });

      logger.info(`Project submission notification sent successfully to mentor ${mentorEmail}`);
      return result;
    } catch (error) {
      logger.error(`Error sending project submission notification to mentor ${mentorEmail}:`, error);
      return false;
    }
  }

  /**
   * Send NOC request notification to L&D team
   */
  static async sendNOCRequestNotification(
    ldTeamEmails: string[],
    internName: string,
    internId: string,
    mentorName: string,
    mentorEmail: string,
    department: string,
    projectTitle: string,
    requestDate: Date
  ): Promise<boolean> {
    try {
      const subject = `NOC Request - ${internName} (${internId}) - Completion Certificate Required`;
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>NOC Request Notification</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 40px;
              background: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 10px;
              box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #1E40AF;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1E40AF;
              margin-bottom: 10px;
            }
            .subtitle {
              color: #F97316;
              font-weight: 600;
            }
            .content {
              margin: 20px 0;
              font-size: 16px;
              color: #333;
            }
            .noc-box {
              background: #f8fafc;
              border: 2px solid #1E40AF;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .noc-item {
              margin: 10px 0;
              font-size: 16px;
            }
            .label {
              font-weight: bold;
              color: #1E40AF;
              display: inline-block;
              width: 150px;
            }
            .value {
              color: #333;
            }
            .action-required {
              background: #FEF3C7;
              border: 1px solid #F59E0B;
              border-radius: 6px;
              padding: 15px;
              margin: 20px 0;
            }
            .action-required h3 {
              color: #D97706;
              margin-top: 0;
            }
            .important-note {
              background: #D1FAE5;
              border: 2px solid #10B981;
              border-radius: 6px;
              padding: 15px;
              margin: 20px 0;
            }
            .important-note h3 {
              color: #065F46;
              margin-top: 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-name">INDIAN OIL CORPORATION LIMITED</div>
              <div class="subtitle">NOC Request & Completion Certificate Notification</div>
            </div>
            
            <div class="content">
              <p>Dear <strong>L&D Team</strong>,</p>
              
              <p>A mentor has submitted an NOC (No Objection Certificate) request for an intern, indicating that the intern has completed their project and is ready for the completion certificate.</p>
              
              <div class="noc-box">
                <div class="noc-item">
                  <span class="label">Intern Name:</span>
                  <span class="value">${internName}</span>
                </div>
                <div class="noc-item">
                  <span class="label">Intern ID:</span>
                  <span class="value">${internId}</span>
                </div>
                <div class="noc-item">
                  <span class="label">Mentor Name:</span>
                  <span class="value">${mentorName}</span>
                </div>
                <div class="noc-item">
                  <span class="label">Mentor Email:</span>
                  <span class="value">${mentorEmail}</span>
                </div>
                <div class="noc-item">
                  <span class="label">Department:</span>
                  <span class="value">${department}</span>
                </div>
                <div class="noc-item">
                  <span class="label">Project Title:</span>
                  <span class="value">${projectTitle}</span>
                </div>
                <div class="noc-item">
                  <span class="label">Request Date:</span>
                  <span class="value">${requestDate.toLocaleDateString('en-IN')}</span>
                </div>
              </div>
              
              <div class="important-note">
                <h3>✅ NOC Status: Automatically Approved</h3>
                <p>This NOC request has been automatically approved by the mentor and is now ready for completion certificate generation.</p>
              </div>
              
              <div class="action-required">
                <h3>📋 Action Required</h3>
                <p>Please take the following actions:</p>
                <ul>
                  <li>Review the NOC request details</li>
                  <li>Generate the completion certificate for the intern</li>
                  <li>Send the completion certificate to the intern</li>
                  <li>Update the NOC request status to "Certificate Sent"</li>
                </ul>
              </div>
              
              <p><strong>Note:</strong> The mentor has confirmed that the intern has successfully completed their project and is eligible for the completion certificate.</p>
            </div>
            
            <div class="footer">
              <p>Best regards,<br>Mentor: ${mentorName}<br>${mentorEmail}</p>
              <p>© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      // Send email to all L&D team members
      const emailPromises = ldTeamEmails.map(email => 
        this.sendEmail({
          to: email,
          subject,
          html: htmlContent
        })
      );

      const results = await Promise.all(emailPromises);
      const successCount = results.filter(result => result).length;

      logger.info(`NOC request notification sent successfully to ${successCount}/${ldTeamEmails.length} L&D team members`);
      return successCount > 0;
    } catch (error) {
      logger.error(`Error sending NOC request notification to L&D team:`, error);
      return false;
    }
  }
}
