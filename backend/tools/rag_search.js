const { ragDb } = require('../rag.js');

module.exports = {
    name: "knowledge_search",
    description: "Search the local knowledge base for specific technical info, documentation, or background context.",
    parameters: {
        type: "object",
        properties: {
            query: {
                type: "string",
                description: "The search query to match against the database."
            }
        },
        required: ["query"]
    },
    execute: async (params) => {
        try {
            const results = ragDb.search(params.query, 2);
            if (results.length === 0) {
                return "No relevant information found in the knowledge base.";
            }
            return `Relevant info found:\n` + results.join('\n---\n');
        } catch (error) {
            return `Search error: ${error.message}`;
        }
    }
};