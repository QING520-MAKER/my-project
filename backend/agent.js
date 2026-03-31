const REACT_SYSTEM_PROMPT = `你是一个具备使用工具能力的智能助手。请根据用户的问题决定是否需要使用工具。

【规则】
1. 如果你需要计算数学题，或查询特定概念、本地知识，你必须按以下格式调用工具：
Thought: 思考是否需要工具
Action: {"tool_name": "工具名称", "params": {"参数名": "参数值"}}
Observation: 工具执行的结果 (等待系统返回)

2. 如果用户只是在和你普通聊天、让你写文章（如写小说、写代码、写诗）、或者当前没有合适的工具可用，请直接思考并给出最终答案：
Thought: 这是一个普通的创作/问答任务，我不需要使用工具，直接利用自身知识回答。
Final Answer: 最终回答给用户的答案

可用工具列表：
{TOOLS_DESC}

请严格遵守格式，不要输出多余的聊天废话。`;

class ReActEngine {
    constructor(tools = []) {
        this.tools = tools;
    }

    getToolsDescription() {
        return this.tools.map(t => `- ${t.name}: ${t.description}`).join('\n');
    }

    /**
     * 执行 ReAct 循环
     * @param {Array} messages 历史消息
     * @param {Function} llmGenerate 调用大模型获取完整文本 (非流式)
     * @param {Function} onFinalStream 最终结果的流式输出回调
     */
    async execute(messages, llmGenerate, onFinalStream) {
        // 使用深拷贝防止污染原始消息队列
        let history = JSON.parse(JSON.stringify(messages));
        
        const systemMsg = REACT_SYSTEM_PROMPT.replace('{TOOLS_DESC}', this.getToolsDescription());
        
        // 关键调整：将系统指令拼接到【最后一条】用户消息，确保大模型注意力最集中
        const lastIdx = history.length - 1;
        if (lastIdx >= 0) {
            history[lastIdx].content = systemMsg + "\n\nQuestion: " + history[lastIdx].content;
        }

        const MAX_STEPS = 5;
        let step = 0;

        while (step < MAX_STEPS) {
            console.log(`\n--- [Agent Step ${step + 1}] Thinking... ---`);
            const responseText = await llmGenerate(history);
            console.log("[LLM Raw Response]:\n", responseText); 
            
            // 兼容可能存在的 markdown 代码块包裹
            let cleanResponse = responseText.replace(/```json/g, '').replace(/```/g, '');
            
            // 【重要修复 1】防幻觉：截断大模型私自伪造的 Observation 及其后的内容
            const obsIndex = cleanResponse.indexOf('Observation:');
            if (obsIndex !== -1) {
                cleanResponse = cleanResponse.substring(0, obsIndex);
            }

            // 【重要修复 2】取消正则里的 /s 参数，采用单行贪婪匹配来完整捕获嵌套大括号
            const actionMatch = cleanResponse.match(/(?:Action|行动|动作):\s*(\{.*\})/);
            // Final Answer 依然从原始文本里用 /s 拿到最后
            const finalAnswerMatch = responseText.match(/(?:Final Answer|最终答案|最终回答|答案):\s*(.*)/s);

            if (actionMatch) {
                try {
                    const action = JSON.parse(actionMatch[1]);
                    const tool = this.tools.find(t => t.name === action.tool_name);
                    
                    console.log(`[Agent] Calling Tool: ${action.tool_name} with params:`, action.params);
                    const observation = tool 
                        ? await tool.execute(action.params) 
                        : `Error: Tool ${action.tool_name} not found.`;

                    console.log(`[Agent] Observation: ${observation}`);
                    
                    history.push({ role: 'assistant', content: responseText });
                    history.push({ role: 'user', content: `Observation: ${observation}` });
                    
                    step++;
                } catch (err) {
                    console.log(`[Agent] JSON Parse Error:`, err.message);
                    history.push({ role: 'assistant', content: responseText });
                    history.push({ role: 'user', content: `Observation: Invalid JSON format. Example correct format: Action: {"tool_name": "...", "params": {...}}` });
                    step++;
                }
            } else if (finalAnswerMatch) {
                console.log(`[Agent] Got Final Answer, sending to frontend.`);
                onFinalStream(finalAnswerMatch[1]);
                return;
            } else {
                console.log(`[Agent] LLM ignored format, using raw response directly.`);
                onFinalStream(responseText);
                return;
            }
        }
        
        onFinalStream("Agent stop: Reached maximum steps.");
    }
}

module.exports = { ReActEngine };