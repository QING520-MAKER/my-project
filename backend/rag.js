const fs = require('fs');

class SimpleRAG {
    constructor() {
        this.documents = []; // 存储结构: { id, content, embedding: [] }
    }

    // 1. 简单的文本切片 (Chunking)
    chunkText(text, chunkSize = 300) {
        const chunks = [];
        for (let i = 0; i < text.length; i += chunkSize) {
            chunks.push(text.slice(i, i + chunkSize));
        }
        return chunks;
    }

    // 2. 模拟 Embedding 向量化 (实际生产中请替换为调用大模型 Embedding API)
    // 这里用极简的基于字符编码频率的哈希数组替代，以便直接可跑
    mockEmbedding(text) {
        const vec = new Array(64).fill(0);
        for (let i = 0; i < text.length; i++) {
            vec[text.charCodeAt(i) % 64] += 1;
        }
        // 归一化
        const mag = Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0)) || 1;
        return vec.map(v => v / mag);
    }

    // 计算余弦相似度
    cosineSimilarity(vecA, vecB) {
        let dotProduct = 0;
        for (let i = 0; i < vecA.length; i++) {
            dotProduct += vecA[i] * vecB[i];
        }
        return dotProduct;
    }

    // 添加并处理文档
    addDocument(text) {
        const chunks = this.chunkText(text);
        chunks.forEach((chunk, index) => {
            this.documents.push({
                id: `chunk_${Date.now()}_${index}`,
                content: chunk,
                embedding: this.mockEmbedding(chunk)
            });
        });
        console.log(`[RAG] Added document, chunked into ${chunks.length} pieces.`);
    }

    // 向量检索 Top-K
    search(query, topK = 2) {
        const queryVec = this.mockEmbedding(query);
        const results = this.documents.map(doc => ({
            ...doc,
            score: this.cosineSimilarity(queryVec, doc.embedding)
        }));
        
        // 【新增处理】只保留相似度大于 0.8 的结果，防止硬塞不相干的知识
        const filteredResults = results.filter(r => r.score > 0.8);
        
        // 按相似度降序并截取
        filteredResults.sort((a, b) => b.score - a.score);
        return filteredResults.slice(0, topK).map(r => r.content);
    }
}

// 预先给 RAG 内部塞一些测试知识库
const ragDb = new SimpleRAG();
ragDb.addDocument("Qing-Chat 是一个基于 Vue3 和 Node.js 的智能对话系统。它的核心优化包括使用 rAF 进行流式渲染控制，以及基于 ReAct 的 Agent 控制闭环。");
ragDb.addDocument("Vue Virtual Scroller 能够有效处理长列表渲染内存泄漏问题，在我们系统中，它被用于保持对话列表在55-60帧左右的流畅度。");

module.exports = { ragDb };