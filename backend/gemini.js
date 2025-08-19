const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('./config.json');

// Initialize the Gemini client
const genAI = new GoogleGenerativeAI(config.gemini_api_key);

// Function to generate questions from Gemini
async function generateQuestions() {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });

        const prompt = `
        Generate a comprehensive English grammar test with 8 modules for a web application. The test should be suitable for students studying English as a second language.
        The output should be a valid JSON object that can be directly used in the application.
        The JSON object should be an array of modules, where each module is an object with the following properties: 'id', 'title', 'type', and 'data'.
        The 'type' property can be one of the following: 'gap-filling', 'substitution-table', 'right-form-of-verbs', 'changing-sentences', 'tag-questions', 'suffixes-prefixes', 'prepositions', 'connectors'.
        The 'data' property should contain all the necessary information to render the module.

        Here is an example of the desired JSON structure:
        [
            {
                "id": 1,
                "title": "Gap filling with clues",
                "type": "gap-filling",
                "data": {
                    "clues": ["word1", "word2", ...],
                    "paragraph": "This is a paragraph with (a) ______ and (b) ______.",
                    "answers": ["answer1", "answer2", ...]
                }
            },
            {
                "id": 2,
                "title": "Substitution table",
                "type": "substitution-table",
                "data": {
                    "columns": [
                        ["row1_col1", "row1_col2", ...],
                        ["row2_col1", "row2_col2", ...],
                        ...
                    ],
                    "answers": ["sentence1", "sentence2", ...]
                }
            }
            // ... and so on for the other 6 modules
        ]
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = await response.text();

        // The response from Gemini might be wrapped in ```json ... ```, so we need to extract the JSON part.
        const jsonMatch = text.match(/```json([\s\S]*)```/);
        if (jsonMatch && jsonMatch[1]) {
            return JSON.parse(jsonMatch[1]);
        } else {
            // If no json block is found, try to parse the whole text.
            return JSON.parse(text);
        }

    } catch (error) {
        console.error("Error generating questions from Gemini:", error);
        throw new Error("Failed to generate questions.");
    }
}

module.exports = { generateQuestions };
