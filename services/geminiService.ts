
import { GoogleGenAI, Type } from "@google/genai";
import { ServiceOrder, Customer } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function getAIDiagnostic(os: Partial<ServiceOrder>, customer: Customer | undefined) {
  const prompt = `Você é um consultor técnico sênior da "Repara Fácil". 
  Analise este caso:
  Aparelho: ${os.appliance}
  Sintomas: ${os.symptoms}
  Peças listadas: ${os.items?.map(i => i.insumo.name).join(', ')}
  Mão de obra: R$ ${os.laborPrice}

  Forneça um diagnóstico técnico provável, dicas de segurança e verifique se o lucro parece adequado para o mercado brasileiro.
  Retorne um JSON.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            diagnosticSuggestion: { type: Type.STRING },
            technicalTips: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            estimatedProfit: { type: Type.NUMBER },
            marketPriceComparison: { type: Type.STRING }
          },
          required: ["diagnosticSuggestion", "technicalTips", "marketPriceComparison"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Erro IA:", error);
    return null;
  }
}
