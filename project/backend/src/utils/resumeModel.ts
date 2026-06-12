import { dataset } from "../data/modelDataset";
import { Buffer } from "buffer";
const fuzzyMatch = (text: string, skill: string): boolean => {
  const variations: Record<string, string[]> = {
    html: ["html"],
    css: ["css"],
    javascript: ["javascript", "js"],
    react: ["react"],

    python: ["python"],
    pandas: ["pandas"],
    numpy: ["numpy"],
    matplotlib: ["matplotlib"],
    machine: ["machine learning", "ml"],
    data: ["data analysis", "data"],

    node: ["node"],
  };

  const words = variations[skill.toLowerCase()] || [skill.toLowerCase()];

  return words.some((word) => text.includes(word));
};
// ✅ SIMPLE TEXT EXTRACTION (NO LIBRARY)
const pdfParseLib = require("pdf-parse");

const extractText = async (buffer: Buffer): Promise<string> => {
  try {
    const pdfParse = pdfParseLib.default || pdfParseLib;

    const data = await pdfParse(buffer);

    return data?.text ? data.text.toLowerCase() : "";
  } catch (error) {
    console.error("❌ PDF parse failed:", error);

    // 🔁 FALLBACK (so your AI still works)
    return buffer.toString("utf-8").toLowerCase();
  }
};

export const runModel = async (buffer: Buffer) => {
  try {
    // 🧠 STEP 1: Extract text
   let text = await extractText(buffer);
   text = text
  .replace(/[^a-zA-Z0-9\s]/g, " ")  // remove symbols
  .replace(/\s+/g, " ")             // remove extra spaces
  .toLowerCase();

    console.log("TEXT SAMPLE:", text); // debug

    // 🚨 If no readable text
    if (!text || text.length < 20) {
      return {
        predictedDepartment: "General",
        predictedRole: "Intern",
        matchPercentage: 40,
        matchedSkills: [],
        suggestedSkills: ["Upload proper PDF resume with text"],
      };
    }

    let bestDept = "";
    let bestDeptScore = 0;

    let bestRole = "";
    let bestRoleScore = 0;

    let matchedSkills: string[] = [];
    let suggestedSkills: string[] = [];

    // 🔍 LOOP DEPARTMENTS
    for (const dept in dataset) {
      const rolesObj = (dataset as any)[dept].roles;
      let deptScore = 0;

      // 🔍 LOOP ROLES
      for (const role in rolesObj) {
        const skills = rolesObj[role];
        let score = 0;
        let roleMatches: string[] = [];

        skills.forEach((skill: string) => {
          if (text.includes(skill.toLowerCase()) || fuzzyMatch(text, skill)) {
            score++;
            roleMatches.push(skill);
          }
        });

        // 🎯 BEST ROLE
        if (score > bestRoleScore) {
          bestRoleScore = score;
          bestRole = role;
          matchedSkills = roleMatches;
          suggestedSkills = skills.filter(
            (s: string) => !roleMatches.includes(s)
          );
        }

        deptScore += score;
      }

      // 🎯 BEST DEPT
      if (deptScore > bestDeptScore) {
        bestDeptScore = deptScore;
        bestDept = dept;
      }
    }

    // 📊 PERCENT
    const percentage =
      bestRoleScore === 0
        ? 30
        : Math.min(100, Math.round((bestRoleScore / 5) * 100));

    return {
      predictedDepartment: bestDept || "General",
      predictedRole: bestRole || "Intern",
      matchPercentage: percentage,
      matchedSkills,
      suggestedSkills,
    };
  } catch (error) {
    console.error("❌ AI Error:", error);

    return {
      predictedDepartment: "General",
      predictedRole: "Intern",
      matchPercentage: 0,
      matchedSkills: [],
      suggestedSkills: ["Unable to analyze resume"],
    };
  }
};