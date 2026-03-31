module.exports = {
    name: "calculator",
    description: "Evaluates mathematical expressions. Input should be a valid Javascript mathematical expression.",
    parameters: {
        type: "object",
        properties: {
            expression: {
                type: "string",
                description: "The mathematical expression to evaluate, e.g., '2 + 2'"
            }
        },
        required: ["expression"]
    },
    execute: async (params) => {
        try {
            // 注意：仅用于演示Agent闭环，生产环境中不要直接 eval，应当用沙箱或安全解析器
            const result = eval(params.expression);
            return String(result);
        } catch (error) {
            return `Error evaluating expression: ${error.message}`;
        }
    }
};