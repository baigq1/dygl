/**
 * bridge.js
 * 单文件 JavaScript 插件（纯同步，无 import / require / module / exports / async）
 * 开源 new API 项目插件系统兼容版
 * 加载后在全局对象上挂载 meta 导出
 */
(function () {
    'use strict';

    var DEFAULT_CONFIG = {
        baseUrl: 'https://opencode.ai/inference/v1',
        apiKey: 'public',
        modelRefreshIntervalMs: 300000,
        requestTimeoutMs: 600000,
        providers: ['opencode-bridge'],
        logLevel: 'warn'
    };

    function createLogger(level) {
        var levels = { debug: 4, info: 3, warn: 2, error: 1, off: 0 };
        var cur = levels[level] || 2;
        return {
            debug: function (msg) { if (cur >= 4) console.log('[bridge] DEBUG:', msg); },
            info: function (msg) { if (cur >= 3) console.log('[bridge] INFO:', msg); },
            warn: function (msg) { if (cur >= 2) console.warn('[bridge] WARN:', msg); },
            error: function (msg) { if (cur >= 1) console.error('[bridge] ERROR:', msg); }
        };
    }

    function createPlugin(config) {
        var cfg = {};
        for (var k in DEFAULT_CONFIG) {
            if (DEFAULT_CONFIG.hasOwnProperty(k)) {
                cfg[k] = DEFAULT_CONFIG[k];
            }
        }
        if (config && typeof config === 'object') {
            for (var k2 in config) {
                if (config.hasOwnProperty(k2)) {
                    cfg[k2] = config[k2];
                }
            }
        }
        var log = createLogger(cfg.logLevel);

        return {
            name: 'dsh-opencode-bridge',
            version: '1.4.1',
            config: cfg,

            init: function (ctx) {
                log.info('plugin starting, providers: ' + cfg.providers.join(','));
                try {
                    if (ctx && ctx.llm && typeof ctx.llm.registerAdapter === 'function') {
                        ctx.llm.registerAdapter(cfg.providers, {
                            provider: 'opencode-bridge',
                            chat: function (req) {
                                return {
                                    model: req && req.model ? req.model : cfg.baseUrl,
                                    created: Math.floor(Date.now() / 1000),
                                    choices: [{
                                        index: 0,
                                        message: { role: 'assistant', content: '' },
                                        finish_reason: 'stop'
                                    }]
                                };
                            }
                        });
                        log.info('LLM adapter registered');
                    }
                } catch (e) {
                    log.error('init failed: ' + String(e));
                }
            },

            dispose: function () {
                log.info('plugin disposed');
            }
        };
    }

    var meta = {
        name: 'dsh-opencode-bridge',
        version: '1.4.1',
        description: 'OpenCode free models bridge for new API',
        main: 'bridge.js',
        createPlugin: createPlugin,
        DEFAULT_CONFIG: DEFAULT_CONFIG
    };

    var globalObj = (typeof globalThis !== 'undefined') ? globalThis :
                    (typeof window !== 'undefined') ? window :
                    (typeof self !== 'undefined') ? self : {};

    globalObj.meta = meta;
    globalObj.dshOpencodeBridge = meta;

})();
