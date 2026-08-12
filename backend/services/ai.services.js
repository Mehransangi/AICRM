import { GoogleGenAI } from "@google/genai"
import { ApiError } from "../utils/ApiError.js"
import { Lead } from "../models/Lead.js"

let client = null

const getClient = () => {
    const apiKey = process.env.GEMINI_API_KEY
    if(!apiKey) {
        throw new ApiError(503, "Gemini API key is not configured. Add GEMINI_API_KEY to the backend .env file.")
    }
    if(!client) client = new GoogleGenAI({apiKey})
    return client
}

const MODEL = () => process.env.GEMINI_MODEL || "gemini-2.5-flash"

export const isAIConfigured = () => Boolean(process.env.GEMINI_API_KEY)

const generateJSON = async (prompt, schema) => {
    const ai = getClient()
    try {
        const response = await ai.models.generateContent({
            model: MODEL(),
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: schema,
                temperature: 0.6
            }
        })
        return JSON.parse(response.text)
    } catch (error) {
        console.error("Gemini JSON error: ", error?.message || error)
        throw new ApiError(502, "AI request failed in generating JSON. Please try again.")
    }
}

const generateText = async (prompt, temperature = 0.7) => {
    const ai = getClient()
    try {
        const response = await ai.models.generateContent({
            model: MODEL(),
            contents: prompt,
            config: {temperature}
        })
        return response.text.trim()
    } catch (error) {
         console.error("Gemini JSON error: ", error?.message || error)
        throw new ApiError(502, "AI request failed in generating text. Please try again.")
    }
}

export const generateLeadSummary = async (lead) => {
    const prompt = `You are an expert B2B sales analyst for a CRM called AI CRM. Analyse the following sales lead and produce a concise assessment.
    Lead details:
    - Name: ${lead.name || "N/A"}
    - Company: ${lead.company || "N/A"}
    - Email: ${lead.email || "N/A"}
    - Current pipline stage: ${lead.status || "New"}
    - Potential deal value: ${lead.value || 0}
    - Source: ${lead.source || "Unknown"}
    - Notes: ${lead.notes || "None"}

    Return JSON only.
    `

    const schema = {
        type: "object",
        properties: {
            summary: {
                type: "string",
                description: "2-3 sentence executive summary of the lead"
            },
            riskScore: {
                type: "integer",
                description: "Risk of losing this deal, 0 (safe) to 100 (high risk)"
            },
            suggestedPriority: {
                type: "string",
                enum: ["Low", "Medium", "High"]
            },
            nextBestAction: {
                type: "string",
                description: "One concrete recommended next step"
            }
        },
        required: ["summary", "riskScore", "suggestedPriority", "nextBestAction"]
    }

    return generateJSON(prompt, schema)
}

export const generateEmail = async ({ lead, purpose, tone, sender}) => {
    const prompt = `You are a senior sales rep writing on behalf of ${
        sender?.name || "The AI-CRM Team"
    }`

    const schema = {
        type: "object",
        properties: {
            subject: { type: "string"},
            body: { type: "string"}
        },
        required: ["subjects", "body"]
    }

    return generateJSON(prompt, schema)
}

export const generateSalesInsights = async (piplineStats) => {
    const prompt = `You are a revenue-operations advisor. Given this snapshots of a sales pipline, Identify what is working, what is at risk, and concrete actions to improve conversions.
    
    Pipeline snapshot (JSON): ${JSON.stringify(piplineStats, null, 2)}
    
    Return JSON only.`

    const schema = {
        type: "object",
        properties: {
            headline: {
                type: "string",
                description: "One-sentence summary of pipeline health"
            },
            insights:{
                type: "array",
                description: "3-5 specifics, data-driven observations",
                items: { type: "string"}
            },
            recommendations: {
                type: "array",
                description: "3-5 prioritized, actionable recommendations",
                items: { type: "string"}
            },
            healthScore: {
                type: "integer",
                description: "Overall pipline health, 0-100"
            },
        },
        required: ["headline", "insights", "recommendations", "healthScore"]
    }

    return generateJSON(prompt, schema)
}