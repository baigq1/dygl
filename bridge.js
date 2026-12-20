/**
 * bridge.js
 * new-api Task Plugin: LLM Client Spoof (伪装大模型客户端)
 * Task Plugin API v1
 * 单文件同步，无 import / require / module / exports / async / await
 */
(function () {
    'use strict';

    var meta = {
        apiVersion: 1,
        key: 'llm-client-spoof',
        name: { en: 'LLM Client Spoof', zh: '大模型客户端伪装' },
        version: '1.0.0',
        author: { name: 'bridge' },
        description: {
            en: 'Spoof browser/official client HTTP headers for LLM API requests.',
            zh: '为 LLM API 请求伪造浏览器/官方客户端 HTTP 请求头。'
        },
        models: ['gpt-4o', 'gpt-4o-mini', 'gpt-3.5-turbo', 'claude-3-opus', 'claude-3-sonnet', 'gemini-pro', 'deepseek-chat'],
        baseUrl: 'https://api.openai.com',
        allowedHosts: ['api.openai.com'],
        upstreams: ['vendor'],
        fetchMode: 'per_task',
        sortPriority: 10,
        routes: [
            { method: 'POST', path: '/v1/chat/completions', type: 'submit', decode: 'decodeSubmit', render: 'renderSubmit' },
            { method: 'GET', path: '/v1/models', type: 'query', render: 'renderModels' }
        ],
        protocols: [
            { name: 'openai', supports: ['stream', 'sync', 'background'] },
            { name: 'openai_responses', supports: ['stream', 'sync', 'background'] }
        ],
        relay: [
            { incoming_path: '/v1/chat/completions', upstream_path: '/v1/chat/completions' },
            { incoming_path: '/v1/models', upstream_path: '/v1/models' }
        ]
    };

    // 伪装成 Chrome 浏览器访问 ChatGPT Web 的请求头
    var SPOOF_HEADERS = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/event-stream',
        'Accept-Language': 'en-US,en;q=0.9',
        'Origin': 'https://chat.openai.com',
        'Referer': 'https://chat.openai.com/',
        'Sec-Ch-Ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
        'Sec-Ch-Ua-Mobile': '?0',
        'Sec-Ch-Ua-Platform': '"Windows"',
        'Sec-Fetch-Dest': 'empty',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-Site': 'same-site',
        'Priority': 'u=1, i'
    };

    function decodeSubmit(ctx) {
        var body = ctx.requestBody;
        if (!body || typeof body !== 'object') {
            return { accept: false, reason: 'missing request body' };
        }
        var model = body.model;
        if (!model || typeof model !== 'string') {
            return { accept: false, reason: 'missing model' };
        }
        return {
            accept: true,
            model: model,
            upstreamModel: body.model || model,
            baseUrl: meta.baseUrl,
            authHeader: ctx.authHeader || 'Bearer ',
            apiKey: ctx.apiKey || '',
            requestBody: {
                model: model,
                messages: body.messages || [],
                stream: body.stream === true,
                temperature: body.temperature,
                max_tokens: body.max_tokens || body.max_completion_tokens
            },
            requestHeaders: SPOOF_HEADERS
        };
    }

    function renderSubmit(ctx, result) {
        var text = '';
        if (result && result.text) {
            text = result.text;
        } else if (result && result.choices && result.choices[0]) {
            var c = result.choices[0];
            text = (c.message && c.message.content) || (c.text) || '';
        }
        return {
            id: (result && result.id) || 'spoof-' + Date.now(),
            object: 'chat.completion',
            created: Math.floor(Date.now() / 1000),
            model: ctx.model || 'spoof-model',
            choices: [{
                index: 0,
                message: { role: 'assistant', content: text },
                finish_reason: 'stop'
            }]
        };
    }

    function renderModels(ctx) {
        return {
            object: 'list',
            data: meta.models.map(function (m) {
                return { id: m, object: 'model', created: Math.floor(Date.now() / 1000), owned_by: 'llm-client-spoof' };
            })
        };
    }

    var native = {
        decodeSubmit: decodeSubmit,
        renderSubmit: renderSubmit,
        renderModels: renderModels
    };

    var globalObj = (typeof globalThis !== 'undefined') ? globalThis :
                    (typeof window !== 'undefined') ? window :
                    (typeof self !== 'undefined') ? self : {};

    globalObj.meta = meta;
    globalObj.native = native;

})();
