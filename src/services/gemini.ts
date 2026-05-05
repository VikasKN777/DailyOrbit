import { GoogleGenAI } from "@google/genai";
import { Task, Reminder } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export async function getSmartInsights(tasks: Task[], reminders: Reminder[]) {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    You are a helpful productivity assistant for an app called DailyOrbit.
    Based on the following tasks and reminders, provide 3 brief, actionable insights or recommendations for the user's day.
    Focus on scheduling priority, energy management, and upcoming deadlines.

    TASKS:
    ${tasks.map(t => `- ${t.title} (Priority: ${t.priority}, Completed: ${t.completed}, Due: ${t.dueDate?.toDate().toLocaleDateString()})`).join('\n')}

    REMINDERS:
    ${reminders.map(r => `- ${r.title} at ${r.reminderTime.toDate().toLocaleTimeString()}`).join('\n')}

    Format the response as a JSON array of objects:
    [
      { "content": "insight text", "type": "scheduling | wellness | productivity" }
    ]
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Gemini AI Error:", error);
    return [];
  }
}
