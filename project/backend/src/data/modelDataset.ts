// Define dataset type
export type DatasetType = {
  [department: string]: {
    roles: {
      [role: string]: string[]; // array of skills
    };
  };
};

export const dataset = {
  "Information Technology": {
    roles: {
      "Frontend Developer": ["html", "css", "javascript", "react", "ui", "frontend"],
      "Backend Developer": ["node", "express", "api", "database", "backend"],
      "Full Stack Developer": ["html", "css", "javascript", "react", "node", "mongodb"],
      "Data Analyst": ["python", "pandas", "numpy", "excel", "data analysis"],
      "Machine Learning Engineer": ["python", "machine learning", "scikit", "ai", "model"],
      "DevOps Engineer": ["docker", "kubernetes", "ci/cd", "aws", "linux"],
      "Cyber Security": ["security", "network", "encryption", "ethical hacking"],
    },
  },

  "Human Resources": {
    roles: {
      "HR Executive": ["recruitment", "hiring", "employee", "hr", "interview"],
      "Talent Acquisition": ["talent", "recruitment", "screening", "onboarding"],
      "HR Manager": ["management", "policy", "training", "hr operations"],
    },
  },

  Finance: {
    roles: {
      "Financial Analyst": ["finance", "analysis", "budget", "forecast", "excel"],
      "Accountant": ["accounting", "ledger", "tax", "audit"],
      "Investment Analyst": ["investment", "portfolio", "risk", "returns"],
    },
  },

  Marketing: {
    roles: {
      "Digital Marketing": ["seo", "social media", "ads", "campaign"],
      "Marketing Executive": ["marketing", "branding", "promotion"],
      "Content Strategist": ["content", "writing", "blog", "communication"],
    },
  },

  Operations: {
    roles: {
      "Operations Executive": ["operations", "process", "management"],
      "Supply Chain": ["supply chain", "logistics", "inventory"],
      "Production Manager": ["production", "manufacturing", "planning"],
    },
  },

  "Quality Assurance": {
    roles: {
      "QA Engineer": ["testing", "manual testing", "automation", "bug"],
      "Software Tester": ["test cases", "selenium", "qa", "debug"],
      "Quality Analyst": ["quality", "inspection", "standards"],
    },
  },

  "Pipeline Division": {
    roles: {
      "Pipeline Engineer": ["pipeline", "oil", "gas", "maintenance"],
      "Inspection Engineer": ["inspection", "safety", "pipeline", "monitoring"],
    },
  },

  Refinery: {
    roles: {
      "Refinery Engineer": ["refinery", "petroleum", "processing", "plant"],
      "Process Engineer": ["process", "chemical", "plant", "optimization"],
    },
  },

  Mechanical: {
    roles: {
      "Mechanical Engineer": ["mechanical", "design", "cad", "solidworks"],
      "Maintenance Engineer": ["maintenance", "machines", "repair"],
    },
  },

  Electrical: {
    roles: {
      "Electrical Engineer": ["electrical", "circuits", "power", "control"],
      "Power Systems Engineer": ["power", "grid", "transmission"],
    },
  },

  Civil: {
    roles: {
      "Civil Engineer": ["construction", "structure", "site", "civil"],
      "Site Engineer": ["site", "construction", "project"],
    },
  },

  Management: {
    roles: {
      "Project Manager": ["management", "planning", "project", "team"],
      "Business Analyst": ["business", "analysis", "requirements"],
    },
  },
};