const calculator = require('./calculator');
const rag_search = require('./rag_search');

// 统一导出所有启用的工具
const enabledTools = [
    calculator,
    rag_search
];

module.exports = { enabledTools };