import Fuse from "fuse.js";
import { chatbotData } from "../data/chatbotData";

const fuse = new Fuse(chatbotData, {
  keys: ["keywords"],
  threshold: 0.4, // lower = strict, higher = flexible
});

export const getBotResponse = (message: string): string => {
  const result = fuse.search(message);

  if (result.length > 0) {
    const bestMatch = result[0].item;

    if (bestMatch.responses && bestMatch.responses.length > 0) {
      return bestMatch.responses[
        Math.floor(Math.random() * bestMatch.responses.length)
      ];
    }
  }

  return "🤔 I didn't fully understand that. Try asking about internship, application, mentor, or dashboard.";
};

// import { chatbotData } from "../data/chatbotData";

// const normalize = (text: string) =>
//   text.toLowerCase().replace(/[^a-z0-9 ]/g, "");

// export const getBotResponse = (message: string): string => {
//   const userMsg = normalize(message);

//   let bestMatch: any = null;
//   let maxScore = 0;

//   for (let item of chatbotData) {
//     let score = 0;

//     for (let keyword of item.keywords) {
//       if (userMsg.includes(keyword)) {
//         score++;
//       }
//     }

//     if (score > maxScore) {
//       maxScore = score;
//       bestMatch = item;
//     }
//   }

//   if (bestMatch && bestMatch.responses) {
//     const responses = bestMatch.responses;
//     return responses[Math.floor(Math.random() * responses.length)];
//   }

//   return "I'm not sure 🤔 Please ask something related to internship, application, mentor, or dashboard.";
// };
