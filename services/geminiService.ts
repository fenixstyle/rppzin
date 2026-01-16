import { GoogleGenAI, Type } from "@google/genai";
import { City, Quest, PlayerStats } from '../types';

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API Key not found in environment variables");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateQuestForCity = async (city: City, playerStats: PlayerStats): Promise<Quest | null> => {
  const ai = getAiClient();
  if (!ai) return null;

  const prompt = `
    Crie uma missão de RPG única para um jogador de nível ${playerStats.level} chegando na cidade de ${city.name} (${city.description}).
    A missão deve ser curta e envolvente.
    O bioma é ${city.biome}.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: "Você é um mestre de RPG experiente. Gere missões em português.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Título da missão" },
            description: { type: Type.STRING, description: "Descrição narrativa da missão (máx 2 frases)" },
            rewardGold: { type: Type.INTEGER, description: "Recompensa em ouro (entre 10 e 100 baseada no nível)" },
            rewardXp: { type: Type.INTEGER, description: "Recompensa em XP (entre 20 e 200 baseada no nível)" },
            difficulty: { type: Type.STRING, description: "Fácil, Médio ou Difícil" }
          },
          required: ["title", "description", "rewardGold", "rewardXp", "difficulty"]
        }
      }
    });

    if (response.text) {
      const data = JSON.parse(response.text);
      return {
        id: `quest-${Date.now()}`,
        title: data.title,
        description: data.description,
        rewardGold: data.rewardGold,
        rewardXp: data.rewardXp,
        difficulty: data.difficulty,
        isCompleted: false
      };
    }
  } catch (error) {
    console.error("Erro ao gerar missão com Gemini:", error);
    // Fallback quest if AI fails
    return {
      id: `fallback-${Date.now()}`,
      title: "Exploração Local",
      description: "Explore os arredores da cidade e ajude os locais.",
      rewardGold: 50,
      rewardXp: 100,
      difficulty: "Fácil",
      isCompleted: false
    };
  }
  return null;
};