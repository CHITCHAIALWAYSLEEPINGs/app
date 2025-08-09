// src/lib/opentyphoon.ts

import OpenAI from "openai";

export const MAX_MODEL_TOKEN = 4096;
export const RESERVED_COMPLETION_TOKENS =  500;  

export interface Prompt {
  SYSTEM: string,
  USER: string
}

const openai = new OpenAI({
  apiKey  : process.env.OPENTYPHOON_API_KEY,
  baseURL : 'https://api.opentyphoon.ai/v1'
})

export async function callOpenTyphoon(prompt: Prompt): Promise<any> {
  return openai.chat.completions.create({
    model: 'typhoon-v2.1-12b-instruct',
    messages: [
      { role: 'system', content: prompt.SYSTEM},
      { role: 'user',   content: prompt.USER }
    ],
    max_tokens: MAX_MODEL_TOKEN,
    temperature: 0.6,
  })
}