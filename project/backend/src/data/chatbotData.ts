interface ChatbotItem {
  keywords: string[];
  responses: string[];
}
export const chatbotData: ChatbotItem[] = [

  // 👋 GREETINGS
  {
    keywords: ["hi", "hello", "hey", "namaste", "hii", "helo"],
    responses: [
      "Hello 👋! Welcome to PSU Intern Portal. How can I assist you today?",
      "Hi there! How can I help you with your internship journey?"
    ]
  },
  {
    keywords: ["how are you", "kaise ho"],
    responses: [
      "I'm doing great 😊 Thanks for asking! How can I help you today?"
    ]           
  },
  {
    keywords: ["who are you", "what are you", "about you"],
    responses: [
      "I am the PSU Smart Assistant 🤖. I help users with internship process, applications, dashboard usage and general queries."
    ]
  },

  // 🙏 THANKS / EXIT
  {
    keywords: ["thanks", "thank you", "ok", "okay", "okk", "bye", "goodbye"],
    responses: [
      "You're welcome 😊! If you need any more help, feel free to ask anytime."
    ]
  },

  // 📌 INTERNSHIP APPLICATION
  {
    keywords: ["apply internship", "how to apply", "internship apply", "apply kaise kare"],
    responses: [
      "To apply for an internship, you need a referral from a PSU employee who can submit your application through the portal."
    ]
  },
  {
    keywords: ["eligibility", "who can apply", "am i eligible"],
    responses: [
      "Eligibility depends on PSU guidelines. Your referring employee will verify your eligibility before submitting your application."
    ]
  },
  {
    keywords: ["deadline", "last date", "submission date"],
    responses: [
      "Deadlines are shown in your dashboard under 'My Tasks'. Please check regularly for updates."
    ]
  },

  // 📊 APPLICATION STATUS
  {
    keywords: ["application status", "track application", "where is my application", "status"],
    responses: [
      "You can track your application in the 'Track Application' section on your dashboard."
    ]
  },
  {
    keywords: ["not showing application", "application missing"],
    responses: [
      "If your application is not visible, it might be rejected or not submitted properly. Please check your email or contact admin."
    ]
  },

  // 👨‍🏫 MENTOR
  {
    keywords: ["mentor", "who is my mentor"],
    responses: [
      "Your mentor is assigned after approval. You can view it in your dashboard/profile."
    ]
  },
  {
    keywords: ["mentor not assigned"],
    responses: [
      "Mentor assignment happens after approval. Please wait or contact your department."
    ]
  },

  // 📅 INTERNSHIP DETAILS
  {
    keywords: ["duration", "internship duration", "how long internship"],
    responses: [
      "Internship duration is defined by PSU guidelines and mentioned in your offer details."
    ]
  },
  {
    keywords: ["end date", "when will internship end"],
    responses: [
      "Your internship end date is available in your dashboard or offer letter."
    ]
  },
  {
    keywords: ["start date", "when internship start"],
    responses: [
      "Start date is assigned after approval. Please check your dashboard."
    ]
  },

  // 📁 PROJECT
  {
    keywords: ["submit project", "project report", "upload report"],
    responses: [
      "You can submit your project in the 'Project Submission' section before the deadline."
    ]
  },
  {
    keywords: ["certificate", "completion certificate"],
    responses: [
      "Certificates are issued after successful completion and approval of your internship."
    ]
  },

  // 🔐 LOGIN / ACCOUNT
  {
    keywords: ["login issue", "cannot login", "login problem"],
    responses: [
      "Please verify your credentials or use 'Forgot Password'. Contact admin if issue persists."
    ]                   
  },
  {
    keywords: ["signup", "register", "create account"],
    responses: [
      "There is no self-registration. You need a PSU employee referral to create an account."
    ]
  },

  // 🧭 DASHBOARD
  {
    keywords: ["dashboard", "how to use dashboard"],
    responses: [
      "Dashboard shows your application, mentor details, tasks, and submissions. Use navigation to explore features."
    ]
  },

  // 🔒 SECURITY / DATA PRIVACY
  {
    keywords: ["my data", "show my data", "internal data", "database", "admin data"],
    responses: [
      "⚠️ I cannot access or display personal or internal data. Please check your dashboard or contact admin."
    ]
  },

  // 🤬 ABUSE HANDLING
  {
    keywords: ["stupid", "idiot", "useless", "bad bot"],
    responses: [
      "I'm here to help 😊. Please ask your question politely so I can assist you better."
    ]
  },

  // ❓ OUT OF SCOPE QUESTIONS
  {
    keywords: ["weather", "news", "movie", "cricket"],
    responses: [
      "I am designed to help with PSU Intern Portal queries only. Please ask something related to internship or portal."
    ]
  },

  // 💼 JOB / CAREER QUESTIONS
  {
    keywords: ["job", "placement", "full time job"],
    responses: [
      "This portal is only for internship management. For job opportunities, please visit official PSU career pages."
    ]
  },

  // ⚠️ ERROR HANDLING
  {
    keywords: ["error", "issue", "problem", "not working"],
    responses: [
      "Please refresh the page or try again later. If the issue continues, contact the system administrator."
    ]
  }
  ,
  {
    keywords: ["weather", "movie", "cricket", "news"],
    responses: [
      "I can only help with PSU Intern Portal queries.",
      "Please ask something related to internship or portal.",
      "I'm designed only for internship-related help."
    ]
  },
   {
    keywords: ["stupid", "idiot", "useless", "bad"],
    responses: [
      "I'm here to help 😊 Please ask politely.",
      "Let's keep things respectful 🙏 How can I assist you?",
      "I understand you're frustrated. Tell me your issue, I'll help."
    ]
  },
   {
    keywords: ["data", "database", "admin", "internal"],
    responses: [
      "⚠️ I cannot access internal or personal data.",
      "For security reasons, I don't have access to private data.",
      "Please check your dashboard for your details."
    ]
  },
  // 🎓 INTERNSHIP PROCESS DEEP QUESTIONS
{
  keywords: ["how process works", "internship process", "steps of internship"],
  responses: [
    "The internship process includes referral → application submission → approval → mentor assignment → internship start → project submission → certificate.",
    "First, a PSU employee refers you, then your application is reviewed and approved before internship begins.",
    "The process includes application, approval, mentor assignment, internship work, and final submission."
  ]
},

// 📩 APPROVAL / REJECTION
{
  keywords: ["approved", "approval", "rejected", "why rejected"],
  responses: [
    "Approval depends on eligibility and availability. If rejected, please check your email for details.",
    "Your application may be rejected due to eligibility criteria or limited seats.",
    "Please contact your referring employee or admin for rejection details."
  ]
},

// 🧑‍💼 EMPLOYEE / REFERRAL
{
  keywords: ["employee", "referral", "who refer me"],
  responses: [
    "A PSU employee must refer you to apply for internship.",
    "Your application is submitted by an authorized PSU employee.",
    "Please contact a PSU employee for referral process."
  ]
},

// 🧾 DOCUMENTS
{
  keywords: ["documents", "required documents", "what to upload"],
  responses: [
    "You may need ID proof, college letter, and academic details during application.",
    "Required documents depend on PSU guidelines. Please check application form.",
    "Ensure all documents are valid and correctly uploaded during application."
  ]
},

// 📬 EMAIL / NOTIFICATIONS
{
  keywords: ["email", "notification", "mail"],
  responses: [
    "Important updates like approval or rejection are sent via email.",
    "Please check your registered email regularly for updates.",
    "Notifications are also available in your dashboard."
  ]
},

// ⏳ DELAYS / WAITING
{
  keywords: ["delay", "not updated", "pending long"],
  responses: [
    "Sometimes approval takes time. Please wait or contact admin.",
    "If your application is pending, it may still be under review.",
    "Please be patient as processing may take some time."
  ]
},

// 🧑‍🎓 STUDENT CONFUSION
{
  keywords: ["what should i do", "i am confused", "guide me"],
  responses: [
    "Don't worry 😊 I can guide you. Ask about application, dashboard, or internship process.",
    "You can start by checking your dashboard or asking about your application status.",
    "Tell me your issue and I will help you step by step."
  ]
},

// 📱 MOBILE / TECH ISSUES
{
  keywords: ["mobile", "phone", "not working on mobile"],
  responses: [
    "Please try using a desktop browser for better experience.",
    "Some features work best on desktop. Try switching device.",
    "Ensure your browser is updated for smooth usage."
  ]
},

// 🌐 NETWORK ISSUES
{
  keywords: ["slow", "loading", "not loading"],
  responses: [
    "Please check your internet connection and refresh the page.",
    "Slow loading may be due to network issues.",
    "Try refreshing or reopening the portal."
  ]
},

// 🔄 PAGE NAVIGATION
{
  keywords: ["where to go", "which section", "how to navigate"],
  responses: [
    "Use the navigation menu at top to access dashboard, applications, and submissions.",
    "Each feature is available through the main navigation bar.",
    "Go to dashboard to see all important sections."
  ]
},

// 📌 MULTIPLE QUESTIONS STYLE
{
  keywords: ["what next", "after that", "then what"],
  responses: [
    "After approval, mentor is assigned and internship begins.",
    "Next step depends on your current stage. Check dashboard for guidance.",
    "Follow the steps shown in your dashboard."
  ]
},

// 🧠 RANDOM USER CHAT
{
  keywords: ["tell me something", "random", "bored"],
  responses: [
    "I'm here to help with internship queries 😊",
    "Ask me about your application or dashboard.",
    "Let’s focus on your internship questions!"
  ]
},

// 💬 SMALL TALK
{
  keywords: ["good morning", "good evening", "good night"],
  responses: [
    "Good day 😊 How can I assist you?",
    "Hope you're having a great day! How can I help?",
    "Hello! Let me know how I can assist you."
  ]
},

// 🧑‍💻 ADMIN CONTACT
{
  keywords: ["contact admin", "admin help", "support"],
  responses: [
    "Please contact your system administrator or referring employee for help.",
    "Admin support is available through your organization.",
    "Reach out to admin for technical or approval issues."
  ]
},

// 🔒 PRIVACY / HACKING TYPE QUESTIONS
{
  keywords: ["hack", "bypass", "see others data"],
  responses: [
    "⚠️ Accessing others' data is not allowed.",
    "I cannot assist with unauthorized access.",
    "Please follow ethical and legal guidelines."
  ]
},

// 🤯 UNKNOWN / CONFUSING INPUT
{
  keywords: ["asdf", "xyz", "???"],
  responses: [
    "I didn’t understand that 🤔 Please rephrase your question.",
    "Can you ask that in a different way?",
    "Try asking something related to internship or portal."
  ]
}
];