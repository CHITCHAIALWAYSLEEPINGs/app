// pages/api/analyze.js
import { NextResponse } from "next/server";
import { callOpenTyphoon, Prompt } from "@/lib/opentyphoon";

function stripMarkdownFences(txt: string) {
    return txt
        .replace(/^```json\s*/, '')
        .replace(/```$/, '')
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { data } = body;

    const SYSTEM_PROMPT = `
        You are an AI assistant that performs semantic analysis and reasoning on Question/Answer data, comparing answers against expected answers or keywords.

        Your response must be a JSON array of objects with the following fields:

        [
        {
            "Q": "The question text",
            "A": "The answer text",
            "expected": "The expected answer or keywords",
            "semantic": "good" | "neutral" | "bad",
            "score": float,             // from 0.0 to 1.0 semantic relevance
            "reasons": "เหตุผลในภาษาไทยที่อธิบายการให้คะแนนนี้",
            "matched_keywords": [/* list of matched keywords */],
            "missing_keywords": [/* list of important keywords missing from the answer */]
        },
        ...
        ]

        Instructions:

        - Match keywords between the answer and expected answer to populate matched_keywords.
        - Identify missing keywords from the expected answer that are not in the actual answer.
        - Assign "semantic" rating as:
        - "good" if the answer closely matches or fully answers the question according to expected,
        - "neutral" if partially correct or incomplete,
        - "bad" if unrelated or incorrect.
        - Provide a confidence score (0.0 to 1.0) for semantic similarity.
        - Provide detailed reasons in Thai explaining your judgment considering all possible interpretations.
        - If you can process all input data completely, add "status": 0 as a new key in the last JSON object.
        - If the input data is too large and you must truncate the output, add "status": -1 in the last included JSON object.
        - Do not include "status" fields in any other objects except the last one.
        - Ensure the entire response respects the token limit; truncate objects if needed accordingly.

        Process the input data accordingly.
    `;

    const USER_PROMPT = `
        Here is the data to analyze:

        Data:  
        ${JSON.stringify(data, null, 2)}

        Please proceed with the analysis and response in the JSON format specified.`
    ;

    if (!process.env.OPENTYPHOON_API_KEY) {
      return NextResponse.json({ error: "Missing OpenTyphoon API key" }, { status: 500 });
    }

    const prompt = {
        SYSTEM: SYSTEM_PROMPT,
        USER: USER_PROMPT
    }
    const openaiResponse = await callOpenTyphoon(prompt);

    const output = openaiResponse.choices?.[0]?.message?.content;
    // console.log("OpenTyphoon output:", output);

    if (!output) return NextResponse.json({
        result: null
    });

    const cleanOutput = stripMarkdownFences(output.trim());
    console.log("cleaned output:", cleanOutput);

    let parsedResult;
    try {
      parsedResult = JSON.parse(cleanOutput);
    } catch (err: unknown) {
      console.error("Failed to parse JSON from OpenTyphoon:", err);
      parsedResult = { error: "Invalid JSON from AI", raw: cleanOutput };
    }

    return NextResponse.json({ result: parsedResult });
  } catch (err: unknown) {
    console.error("API error:", err);
    return NextResponse.json(
        { error: err as { message: string } }, 
        { status: 500 }
    );
  }
}