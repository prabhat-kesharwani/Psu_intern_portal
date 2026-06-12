import React, { useState } from "react";
import { User, internAPI } from "../utils/api";
import { UserPlus, Save, Upload, FileText, Camera } from "lucide-react";

interface AddInternDetailsProps {
  user: User;
}

const AddInternDetails: React.FC<AddInternDetailsProps> = ({ user }) => {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    collegeName: "",
    course: "",
    semester: "",
    rollNumber: "",
    department: "",
    startDate: "",
    endDate: "",
    address: "",
    photo: null as File | null,
    resume: null as File | null,
    collegeId: null as File | null,
    lastSemester: null as File | null,
    lastSemesterResult: null as File | null,
    noc: null as File | null,
    idProof: null as File | null,
    otherDocument: null as File | null,
    referredBy: user.name,
    referredEmpId: user.empId || "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progressMessage, setProgressMessage] = useState<string | null>(null);

  const departments = [
    "Human Resources",
    "Information Technology",
    "Marketing",
    "Finance",
    "Operations",
    "Engineering",
    "Research & Development",
    "Quality Assurance",
    "Pipelines Division",
    "Refineries",
  ];

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes: Record<string, readonly string[]> = {
      photo: ["image/jpeg", "image/jpg", "image/png"],
      resume: ["application/pdf"],
      collegeId: ["application/pdf", "image/jpeg", "image/jpg", "image/png"],
      lastSemesterResult: ["application/pdf", "image/jpeg", "image/jpg", "image/png"],
      noc: ["application/pdf"],
      idProof: ["application/pdf", "image/jpeg", "image/jpg", "image/png"],
      otherDocument: ["application/pdf", "image/jpeg", "image/jpg", "image/png"],
    };

    if (!allowedTypes[fieldName].includes(file.type)) {
      alert(`Invalid file type for ${fieldName}. Allowed: ${allowedTypes[fieldName].join(", ")}`);
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds 5MB.");
      e.target.value = "";
      return;
    }

    setFormData((prev) => ({ ...prev, [fieldName]: file }));
    if (errors[fieldName]) {
      setErrors((prev) => ({ ...prev, [fieldName]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    if (!formData.phone.trim()) newErrors.phone = "Phone number is required";
    if (!formData.collegeName.trim()) newErrors.collegeName = "College name is required";
    if (!formData.course.trim()) newErrors.course = "Course is required";
    if (!formData.semester.trim()) newErrors.semester = "Semester is required";
    if (!formData.rollNumber.trim()) newErrors.rollNumber = "Roll number is required";
    if (!formData.department) newErrors.department = "Department is required";
    if (!formData.startDate) newErrors.startDate = "Preferred start date is required";
    if (!formData.endDate) newErrors.endDate = "Preferred end date is required";
    if (!formData.address.trim()) newErrors.address = "Address is required";
    if (!formData.photo) newErrors.photo = "Photo is required";
    if (!formData.resume) newErrors.resume = "Resume is required";
    if (!formData.collegeId) newErrors.collegeId = "College ID is required";
    if (!formData.lastSemesterResult) newErrors.lastSemesterResult = "Last semester result is required";
    if (!formData.noc) newErrors.noc = "NOC is required";
    if (!formData.idProof) newErrors.idProof = "ID proof is required";

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = "Invalid email address";
    }

    if (formData.startDate && formData.endDate) {
      if (new Date(formData.endDate) <= new Date(formData.startDate)) {
        newErrors.endDate = "Preferred end date must be after preferred start date";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  //resume parsor and form submit*******************
  const [analysis, setAnalysis] = useState<any>(null);
const [showAnalysis, setShowAnalysis] = useState(false);
const [pendingSubmit, setPendingSubmit] = useState<FormData | null>(null); 
 // 🧠 PDF TEXT EXTRACTOR (ADD THIS ABOVE handleSubmit)
// 🧠 PDF TEXT EXTRACTOR (FINAL WORKING)

///************** */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    // setIsSubmitting(true);
    // setProgressMessage("Submitting your application...");
    setIsSubmitting(true);
setProgressMessage("🤖 AI is analyzing resume...");

    try {
      const multipartFormData = new FormData();

      // Append all text fields:
      multipartFormData.append("fullName", formData.fullName);
      multipartFormData.append("email", formData.email);
      multipartFormData.append("phone", formData.phone);
      multipartFormData.append("collegeName", formData.collegeName);
      multipartFormData.append("course", formData.course);
      multipartFormData.append("semester", formData.semester);
      multipartFormData.append("rollNumber", formData.rollNumber);
      multipartFormData.append("department", formData.department);
      multipartFormData.append("startDate", formData.startDate);
      multipartFormData.append("endDate", formData.endDate);
      multipartFormData.append("address", formData.address);
      multipartFormData.append("referredBy", formData.referredBy);
      multipartFormData.append("referredByEmpId", formData.referredEmpId);

      // Append files if present:
      const fileFields = [
        "photo",
        "resume",
        "collegeId",
        "lastSemesterResult",
        "noc",
        "idProof",
        "otherDocument",
      ] as const;

      fileFields.forEach((field) => {
        const file = formData[field];
        if (file) multipartFormData.append(field, file);
      });

      // Compose URL carefully to avoid duplicate '/api/api'
      const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
      const url = baseUrl.endsWith("/")
        ? `${baseUrl}applications`
        : `${baseUrl}/applications`;

      const token = localStorage.getItem("authToken");
      // Call the resume analysis endpoint first ******************
      // ✅ AFTER creating multipartFormData
// (after fileFields.forEach(...))

// 🚀 STEP 1: AI ANALYSIS FIRST
if (formData.resume) {
  const aiForm = new FormData();
  aiForm.append("resume", formData.resume);

  const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";

  const res = await fetch(`${baseUrl}/resume-analysis`, {
    method: "POST",
    body: aiForm,
  });

  const aiData = await res.json();

// ⏳ delay (optional but recommended)
await new Promise((resolve) => setTimeout(resolve, 1200));

setAnalysis(aiData);
setShowAnalysis(true);

// 🚀 AUTO SELECT DEPARTMENT
setFormData((prev) => ({
  ...prev,
  department: aiData.predictedDepartment || prev.department,
}));

setPendingSubmit(multipartFormData);

setIsSubmitting(false);
setProgressMessage(null);

return;
}

// 🚀 STEP 2: ACTUAL SUBMIT (existing code)


      const response = await fetch(url, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: multipartFormData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to submit application");
      }

      alert(`Application submitted successfully!`);

      // Reset form data and clear files
      setFormData({
        fullName: "",
        email: "",
        phone: "",
        collegeName: "",
        course: "",
        semester: "",
        rollNumber: "",
        department: "",
        startDate: "",
        endDate: "",
        address: "",
        photo: null,
        resume: null,
        collegeId: null,
        lastSemester: null,
        lastSemesterResult: null,
        noc: null,
        idProof: null,
        otherDocument: null,
        referredBy: user.name,
        referredEmpId: user.empId || "",
      });

      // Clear file inputs visually:
      document.querySelectorAll("input[type='file']").forEach((input) => {
        (input as HTMLInputElement).value = "";
      });
    } catch (error: any) {
      alert(error.message || "An error occurred during submission.");
    } finally {
      setIsSubmitting(false);
      setProgressMessage(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4">
      <div className="bg-white shadow rounded p-8">
       
        <div className="flex items-center mb-6 space-x-3">
          <UserPlus className="text-blue-600" size={32} />
          <h2 className="text-2xl font-bold text-gray-700">
            {user.role === "EMPLOYEE" ? "Refer an Intern" : "Add Intern Details"}
          </h2>
        </div>

        <div className="mb-6 border-l-4 border-blue-500 bg-blue-50 p-4 text-blue-700 rounded">
          {user.role === "EMPLOYEE"
            ? "Fill in the intern's details and upload required documents to refer."
            : "Fill complete details and upload documents to onboard a new intern."}
        </div>

        {/* {progressMessage && (
          <div className="mb-4 rounded bg-yellow-100 p-3 text-yellow-800">{progressMessage}</div>
        )} */}

        {/* adding the resume parsing **************** */}
        {progressMessage && (
  <div className="mb-4 flex items-center gap-3 rounded bg-yellow-100 p-3 text-yellow-800">
    
    {/* 🔄 Spinner */}
    <div className="w-5 h-5 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>

    {/* 💬 Message */}
    <span className="font-medium">{progressMessage}</span>
  </div>
)}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Referral Info */}
          <fieldset disabled>
            <legend className="font-semibold text-gray-700 mb-2">Referral Information</legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Referred By</label>
                <input
                  type="text"
                  value={formData.referredBy}
                  readOnly
                  className="w-full bg-gray-100 border border-gray-300 rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee ID</label>
                <input
                  type="text"
                  value={formData.referredEmpId}
                  readOnly
                  className="w-full bg-gray-100 border border-gray-300 rounded px-3 py-2"
                />
              </div>
            </div>
          </fieldset>

          {/* Personal Info */}
          <fieldset>
            <legend className="font-semibold text-gray-700 mb-2">Personal Information</legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Full Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name <sup className="text-red-600">*</sup>
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                    errors.fullName ? "border-red-600 ring-red-600" : "border-gray-300 ring-blue-500"
                  }`}
                  placeholder="Enter full name"
                />
                {errors.fullName && <p className="text-red-600 mt-1 text-sm">{errors.fullName}</p>}
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email <sup className="text-red-600">*</sup>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                    errors.email ? "border-red-600 ring-red-600" : "border-gray-300 ring-blue-500"
                  }`}
                  placeholder="Enter email address"
                />
                {errors.email && <p className="text-red-600 mt-1 text-sm">{errors.email}</p>}
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number <sup className="text-red-600">*</sup>
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                    errors.phone ? "border-red-600 ring-red-600" : "border-gray-300 ring-blue-500"
                  }`}
                  placeholder="Enter phone number"
                />
                {errors.phone && <p className="text-red-600 mt-1 text-sm">{errors.phone}</p>}
              </div>

              {/* Address */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Address <sup className="text-red-600">*</sup>
                </label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  rows={3}
                  className={`w-full resize-y border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                    errors.address ? "border-red-600 ring-red-600" : "border-gray-300 ring-blue-500"
                  }`}
                  placeholder="Enter full address"
                />
                {errors.address && <p className="text-red-600 mt-1 text-sm">{errors.address}</p>}
              </div>

              {/* Photo Upload */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Photo <sup className="text-red-600">*</sup>
                </label>
                <div className="flex cursor-pointer items-center rounded border-2 border-dashed border-gray-300 p-4 hover:border-blue-500 bg-white">
                  <Camera className="mr-3 text-gray-400" size={24} />
                  <label htmlFor="photo" className="text-gray-700">
                    Select Photo
                    <input
                      type="file"
                      id="photo"
                      accept="image/jpeg,image/jpg,image/png"
                      onChange={(e) => handleFileChange(e, "photo")}
                      className="hidden"
                    />
                  </label>
                </div>
                {formData.photo && (
                  <p className="text-green-600 mt-1 truncate text-sm">{formData.photo.name}</p>
                )}
                {errors.photo && <p className="text-red-600 mt-1 text-sm">{errors.photo}</p>}
              </div>
            </div>
          </fieldset>

          {/* Academic Info */}
          <fieldset>
            <legend className="font-semibold text-gray-700 mb-2">Academic Information</legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* College */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  College/University <sup className="text-red-600">*</sup>
                </label>
                <input
                  type="text"
                  name="collegeName"
                  value={formData.collegeName}
                  onChange={handleInputChange}
                  className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                    errors.collegeName ? "border-red-600 ring-red-600" : "border-gray-300 ring-blue-500"
                  }`}
                  placeholder="Enter college/university"
                />
                {errors.collegeName && (
                  <p className="text-red-600 mt-1 text-sm">{errors.collegeName}</p>
                )}
              </div>

              {/* Course */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Course <sup className="text-red-600">*</sup>
                </label>
                <input
                  type="text"
                  name="course"
                  value={formData.course}
                  onChange={handleInputChange}
                  className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                    errors.course ? "border-red-600 ring-red-600" : "border-gray-300 ring-blue-500"
                  }`}
                  placeholder="Enter course"
                />
                {errors.course && <p className="text-red-600 mt-1 text-sm">{errors.course}</p>}
              </div>

              {/* Semester */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Semester/Year <sup className="text-red-600">*</sup>
                </label>
                <input
                  type="text"
                  name="semester"
                  value={formData.semester}
                  onChange={handleInputChange}
                  className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                    errors.semester ? "border-red-600 ring-red-600" : "border-gray-300 ring-blue-500"
                  }`}
                  placeholder="Enter semester/year"
                />
                {errors.semester && <p className="text-red-600 mt-1 text-sm">{errors.semester}</p>}
              </div>

              {/* Roll Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Roll Number <sup className="text-red-600">*</sup>
                </label>
                <input
                  type="text"
                  name="rollNumber"
                  value={formData.rollNumber}
                  onChange={handleInputChange}
                  className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                    errors.rollNumber ? "border-red-600 ring-red-600" : "border-gray-300 ring-blue-500"
                  }`}
                  placeholder="Enter roll number"
                />
                {errors.rollNumber && <p className="text-red-600 mt-1 text-sm">{errors.rollNumber}</p>}
              </div>
            </div>
          </fieldset>

          {/* Internship Details */}
          <fieldset>
            <legend className="font-semibold text-gray-700 mb-2">Internship Details</legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Department */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Department <sup className="text-red-600">*</sup>
                </label>
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleInputChange}
                  className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                    errors.department ? "border-red-600 ring-red-600" : "border-gray-300 ring-blue-500"
                  }`}
                >
                  <option value="">Select Department</option>
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
                {errors.department && <p className="text-red-600 mt-1 text-sm">{errors.department}</p>}
              </div>

              {/* Dates */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Start Date <sup className="text-red-600">*</sup></label>
                <input
                  type="date"
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleInputChange}
                  className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                    errors.startDate ? "border-red-600 ring-red-600" : "border-gray-300 ring-blue-500"
                  }`}
                />
                {errors.startDate && <p className="text-red-600 mt-1 text-sm">{errors.startDate}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Preferred End Date <sup className="text-red-600">*</sup></label>
                <input
                  type="date"
                  name="endDate"
                  value={formData.endDate}
                  onChange={handleInputChange}
                  className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                    errors.endDate ? "border-red-600 ring-red-600" : "border-gray-300 ring-blue-500"
                  }`}
                />
                {errors.endDate && <p className="text-red-600 mt-1 text-sm">{errors.endDate}</p>}
              </div>
            </div>
          </fieldset>

          {/* Document Uploads */}
          <fieldset>
            <legend className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
              <Upload size={20} /> Document Uploads
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: "Resume", key: "resume", required: true, accept: ".pdf" },
                { label: "College ID", key: "collegeId", required: true, accept: ".pdf,image/jpeg,image/jpg,image/png" },
                { label: "Last Semester Result", key: "lastSemesterResult", required: true, accept: ".pdf,image/jpeg,image/jpg,image/png" },
                { label: "NOC", key: "noc", required: true, accept: ".pdf" },
                { label: "ID Proof", key: "idProof", required: true, accept: ".pdf,image/jpeg,image/jpg,image/png" },
                { label: "Other Document (if required)", key: "otherDocument", required: false, accept: ".pdf,image/jpeg,image/jpg,image/png" },
              ].map(({ label, key, required, accept }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {label} {required && <sup className="text-red-600">*</sup>}
                  </label>
                  <div className="flex cursor-pointer items-center rounded border-2 border-dashed border-gray-300 p-4 hover:border-blue-500 bg-white">
                    <FileText className="mr-3 text-gray-400" size={20} />
                    <label htmlFor={key} className="text-gray-700">
                      Select {label}
                      <input
                        type="file"
                        id={key}
                        accept={accept}
                        onChange={(e) => handleFileChange(e, key)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {formData[key as keyof typeof formData] && (
                    <p className="text-green-600 mt-1 truncate text-sm">{(formData[key as keyof typeof formData] as File)?.name}</p>
                  )}
                  {errors[key] && <p className="text-red-600 mt-1 text-sm">{errors[key]}</p>}
                </div>
              ))}
            </div>
          </fieldset>

          <div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded bg-blue-600 px-6 py-3 font-semibold text-white disabled:opacity-50"
            >
              <Save size={18} />
              {isSubmitting
                ? "Submitting..."
                : user.role === "EMPLOYEE"
                ? "Submit Referral"
                : "Submit Application"}
            </button>
          </div>
        </form>
      </div>
      {/* AI Analysis Modal ***********************/}
       {showAnalysis && analysis && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
        <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
          <h2 className="text-xl font-bold mb-4">🤖 AI Resume Analysis</h2>

          <p><strong>Department:</strong> {analysis.predictedDepartment}</p>
          <p><strong>Role:</strong> {analysis.predictedRole}</p>
          <p><strong>Match:</strong> {analysis.matchPercentage}%</p>

          <div className="mt-3">
            <p className="font-semibold text-green-600">Matched Skills:</p>
            <ul className="list-disc ml-5 text-sm">
              {analysis.matchedSkills?.map((s: string) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>

          <div className="mt-3">
            <p className="font-semibold text-red-500">Suggested Skills:</p>
            <ul className="list-disc ml-5 text-sm">
              {analysis.suggestedSkills?.map((s: string) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>

          <div className="flex justify-between mt-6">
            <button
              onClick={() => setShowAnalysis(false)}
              className="px-4 py-2 bg-gray-400 text-white rounded"
            >
              Cancel
            </button>

            <button
              onClick={async () => {
                if (!pendingSubmit) return;

                setIsSubmitting(true);
                setProgressMessage("Final submission in progress...");

                try {
                  const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
                  const url = baseUrl.endsWith("/") ? `${baseUrl}applications` : `${baseUrl}/applications`;
                  const token = localStorage.getItem("authToken");

                  const response = await fetch(url, {
                    method: "POST",
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                    body: pendingSubmit,
                  });

                  const result = await response.json();

                  if (!response.ok || !result.success) {
                    throw new Error(result.error || "Submission failed");
                  }

                  alert("Application submitted successfully!");

                  //adding this resume ******************

    // ✅ ADD THIS BLOCK (RESET FORM)
    setFormData({
      fullName: "",
      email: "",
      phone: "",
      collegeName: "",
      course: "",
      semester: "",
      rollNumber: "",
      department: "",
      startDate: "",
      endDate: "",
      address: "",
      photo: null,
      resume: null,
      collegeId: null,
      lastSemester: null,
      lastSemesterResult: null,
      noc: null,
      idProof: null,
      otherDocument: null,
      referredBy: user.name,
      referredEmpId: user.empId || "",
    });

    // ✅ clear file inputs
    document.querySelectorAll("input[type='file']").forEach((input) => {
      (input as HTMLInputElement).value = "";
    });

    // ✅ reset modal + state
    setPendingSubmit(null);
    setAnalysis(null);
                  setShowAnalysis(false);

                } catch (err: any) {
                  alert(err.message);
                } finally {
                  setIsSubmitting(false);
                  setProgressMessage(null);
                }
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded"
            >
              Confirm Submit
            </button>
          </div>
        </div>
      </div>
    )}

    </div>
  );
};

export default AddInternDetails;
