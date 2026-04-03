#!/usr/bin/env node
// ==============================================
// OPTIMIZADOR CSS ENTERPRISE CON POSTCSS
// ==============================================

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';
import zlib from 'zlib';
import { promisify } from 'util';
import os from 'os';
import postcss from 'postcss';
import safeParser from 'postcss-safe-parser';
import cssnano from 'cssnano';
import autoprefixer from 'autoprefixer';
import postcssDiscardComments from 'postcss-discard-comments';
import postcssMergeRules from 'postcss-merge-rules';
import postcssMinifySelectors from 'postcss-minify-selectors';
import postcssMinifyParams from 'postcss-minify-params';
import postcssMinifyFontValues from 'postcss-minify-font-values';
import postcssMinifyGradients from 'postcss-minify-gradients';
import postcssNormalizeWhitespace from 'postcss-normalize-whitespace';
import postcssUniqueSelectors from 'postcss-unique-selectors';
import postcssDiscardEmpty from 'postcss-discard-empty';
import postcssReduceInitial from 'postcss-reduce-initial';
import postcssColormin from 'postcss-colormin';
import postcssConvertValues from 'postcss-convert-values';
import postcssDiscardDuplicates from 'postcss-discard-duplicates';
import postcssDiscardOverridden from 'postcss-discard-overridden';
import postcssMergeLonghand from 'postcss-merge-longhand';
import postcssNormalizeString from 'postcss-normalize-string';
import postcssNormalizeTimingFunctions from 'postcss-normalize-timing-functions';
import postcssNormalizeUrl from 'postcss-normalize-url';
import postcssOrderedValues from 'postcss-ordered-values';
import postcssReduceTransforms from 'postcss-reduce-transforms';
import { glob } from 'glob';
import { table } from 'table';
import chalk from 'chalk';
import cliProgress from 'cli-progress';
import Table from 'cli-table3';
import bytes from 'bytes';
import moment from 'moment';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gzip = promisify(zlib.gzip);
const brotli = promisify(zlib.brotliCompress);

// ==============================================
// CONFIGURACIÓN AVANZADA
// ==============================================

const CONFIG = {
    DIRS: {
        LOGS: path.join(__dirname, 'logs-css'),
        REPORTS: path.join(__dirname, 'reports-css'),
        TEMP: path.join(__dirname, 'temp-css'),
        CACHE: path.join(__dirname, 'cache-css'),
        CRITICAL: path.join(__dirname, 'critical-css')
    },
    
    FILES: {
        REPORT_HTML: path.join(__dirname, 'reports-css', 'reporte-optimizacion.html'),
        REPORT_JSON: path.join(__dirname, 'reports-css', 'metricas.json'),
        REPORT_METRICS: path.join(__dirname, 'reports-css', 'metricas-detalladas.json'),
        CACHE_INDEX: path.join(__dirname, 'cache-css', 'indice.json'),
        LOG_MAIN: path.join(__dirname, 'logs-css', 'optimizacion.log'),
        LOG_ERROR: path.join(__dirname, 'logs-css', 'errores.log')
    },
    
    OPTIMIZATION: {
        LEVELS: {
            LIGHT: 1,
            BALANCED: 2,
            AGGRESSIVE: 3,
            EXTREME: 4
        },
        DEFAULT_LEVEL: 3,
        IGNORE_SEMICOLONS: true,
        PRESERVE_LICENSES: false,
        PARALLEL_PROCESSES: 2,  // Cambia esta línea
        TIMEOUT: 60000,
        CACHE_ENABLED: true,
        SOURCE_MAPS: false
    },
    
    THRESHOLDS: {
        MAX_FILE_SIZE: 1024 * 1024 * 50,
        MAX_SELECTOR_COMPLEXITY: 100,
        MIN_SAVINGS: 512,
        REPORT_LIMIT: 1000
    },
    
    PATTERNS: {
        IGNORE: [
            '**/node_modules/**',
            '**/.git/**',
            '**/dist/**',
            '**/build/**',
            '**/coverage/**',
            '**/vendor/**',
            '**/backup/**',
            '**/temp/**',
            '**/cache/**',
            '**/logs/**',
            '**/*.min.css',
            '**/*.min.js',
            '**/*.bundle.*',
            '**/*.chunk.*'
        ],
        
        CSS: [path.resolve(__dirname, '../css/extracted.css')],
        HTML: ['**/*.html', '**/*.htm', '**/*.php', '**/*.asp', '**/*.jsp'],
        JS: ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx', '**/*.vue', '**/*.svelte']
    }
};

// ==============================================
// POSTCSS PLUGINS CONFIGURACIÓN
// ==============================================

// Plugin personalizado para optimizar propiedades problemáticas (rendimiento)
const optimizePerformanceProperties = (options = {}) => {
    return {
        postcssPlugin: 'optimize-performance',
        Declaration(decl) {
            const prop = decl.prop;
            const value = decl.value;
            
            if (prop === 'box-shadow' && value.includes('rgba')) {
                decl.value = value.replace(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/g, (_, r, g, b, a) => {
                    const alpha = Math.min(1, Math.max(0, parseFloat(a)));
                    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
                });
            }
            
            if (prop === 'opacity') {
                const num = parseFloat(value);
                if (!isNaN(num)) {
                    if (num <= 0.01) decl.value = '0';
                    else if (num >= 0.99) decl.value = '1';
                }
            }
            
            if ((prop === 'background' || prop === 'background-color') && value.includes('rgba')) {
                decl.value = value.replace(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/g, (_, r, g, b, a) => {
                    const alpha = Math.min(1, Math.max(0, parseFloat(a)));
                    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
                });
            }
            
            if (options.verbose && (prop === 'animation' || prop === 'transition')) {
                const costly = ['box-shadow', 'opacity', 'width', 'height', 'top', 'left', 'right', 'bottom', 'margin', 'padding'];
                if (costly.some(cp => value.includes(cp))) {
                    decl.warn(`⚠️ Animación costosa: ${prop}: ${value}`);
                }
            }
            
            if (options.verbose && decl.parent?.selector?.includes(':hover')) {
                if (prop === 'box-shadow' || prop === 'opacity' || prop === 'transform') {
                    decl.warn(`⚠️ Hover con ${prop} causa repintado: ${decl.parent.selector}`);
                }
            }
        }
    };
};
optimizePerformanceProperties.postcss = true;

const getPostCSSPlugins = (level, options = {}) => {
    const plugins = [optimizePerformanceProperties({ verbose: options.verbose })];
    
    plugins.push(autoprefixer({ overrideBrowserslist: ['> 1%', 'last 2 versions'] }));
    plugins.push(postcssDiscardComments({ removeAll: !CONFIG.OPTIMIZATION.PRESERVE_LICENSES }));
    plugins.push(postcssNormalizeWhitespace());
    plugins.push(postcssDiscardEmpty());
    plugins.push(postcssUniqueSelectors());
    
    if (level >= CONFIG.OPTIMIZATION.LEVELS.LIGHT) {
        plugins.push(postcssColormin());
        plugins.push(postcssConvertValues());
        plugins.push(postcssMinifyFontValues());
        plugins.push(postcssMinifyGradients());
        plugins.push(postcssMinifyParams());
        plugins.push(postcssMinifySelectors());
    }
    
    if (level >= CONFIG.OPTIMIZATION.LEVELS.BALANCED) {
        plugins.push(postcssMergeRules());
        plugins.push(postcssMergeLonghand());
        plugins.push(postcssDiscardDuplicates());
        plugins.push(postcssDiscardOverridden());
        plugins.push(postcssReduceInitial());
        plugins.push(postcssOrderedValues());
    }
    
    if (level >= CONFIG.OPTIMIZATION.LEVELS.AGGRESSIVE) {
        plugins.push(postcssNormalizeString());
        plugins.push(postcssNormalizeTimingFunctions());
        plugins.push(postcssNormalizeUrl());
        plugins.push(postcssReduceTransforms());
        plugins.push(cssnano({
            preset: ['advanced', {
                discardComments: { removeAll: !CONFIG.OPTIMIZATION.PRESERVE_LICENSES },
                normalizeWhitespace: true,
                colormin: true,
                convertValues: true,
                minifyFontValues: true,
                minifyGradients: true,
                minifyParams: true,
                minifySelectors: true,
                mergeRules: true,
                mergeLonghand: true,
                discardDuplicates: true,
                discardOverridden: true,
                reduceInitial: true,
                orderedValues: true,
                normalizeString: true,
                normalizeTimingFunctions: true,
                normalizeUrl: true,
                reduceTransforms: true,
                zindex: false
            }]
        }));
    }
    
    if (level >= CONFIG.OPTIMIZATION.LEVELS.EXTREME) {
        try {
            plugins.push(require('postcss-zindex')({ disable: true }));
            plugins.push(require('postcss-reduce-idents')());
            plugins.push(require('postcss-merge-idents')());
        } catch (e) {}
    }
    
    return plugins;
};

// ==============================================
// CLASE PRINCIPAL - OPTIMIZADOR INTELIGENTE
// ==============================================

class OptimizadorCSS {
    constructor(options = {}) {
        this.id = this.generateId();
        this.startTime = Date.now();
        this.options = {
            level: options.level || CONFIG.OPTIMIZATION.DEFAULT_LEVEL,
            parallel: options.parallel || CONFIG.OPTIMIZATION.PARALLEL_PROCESSES,
            cache: options.cache !== false && CONFIG.OPTIMIZATION.CACHE_ENABLED,
            ignoreSemicolons: options.ignoreSemicolons !== false,
            verbose: options.verbose || false,
            sourceMaps: options.sourceMaps || false
        };
        
        this.metrics = {
            id: this.id,
            timestamp: new Date().toISOString(),
            system: {
                platform: os.platform(),
                release: os.release(),
                cpus: os.cpus().length,
                memory: os.totalmem(),
                hostname: os.hostname(),
                node: process.version
            },
            files: {
                scanned: 0,
                processed: 0,
                optimized: 0,
                failed: 0,
                skipped: 0,
                types: { css: 0, html: 0, js: 0 }
            },
            sizes: {
                original: 0,
                optimized: 0,
                compressed: { gzip: 0, brotli: 0 },
                savings: { bytes: 0, percentage: 0 }
            },
            optimizations: {
                selectors: 0,
                properties: 0,
                values: 0,
                atRules: 0,
                comments: 0,
                whitespace: 0,
                total: 0
            },
            performance: {
                scanTime: 0,
                processTime: 0,
                totalTime: 0,
                speed: 0,
                efficiency: 0
            },
            memory: {
                initial: process.memoryUsage(),
                peak: 0,
                final: null
            },
            operations: [],
            errors: [],
            warnings: []
        };
        
        this.cache = new Map();
        this.processedFiles = new Set();
        this.progressBar = null;
        this.postcss = postcss();
    }

    generateId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 8)}`;
    }

    async initialize() {
        await this.showBanner();
        await this.createDirectories();
        await this.loadCache();
    }

    async createDirectories() {
        for (const dir of Object.values(CONFIG.DIRS)) {
            await fs.mkdir(dir, { recursive: true });
        }
    }

    async loadCache() {
        if (!this.options.cache) return;
        try {
            const cacheData = await fs.readFile(CONFIG.FILES.CACHE_INDEX, 'utf-8');
            this.cache = new Map(JSON.parse(cacheData));
        } catch {
            this.cache = new Map();
        }
    }

    async saveCache() {
        if (!this.options.cache) return;
        await fs.writeFile(CONFIG.FILES.CACHE_INDEX, JSON.stringify([...this.cache], null, 2));
    }

    async scanFiles() {
        console.log(chalk.cyan('\n🔍 Escaneando archivos...'));
        const scanStart = Date.now();
        
        try {
            const files = {
                css: await this.globFiles(CONFIG.PATTERNS.CSS),
                html: await this.globFiles(CONFIG.PATTERNS.HTML),
                js: await this.globFiles(CONFIG.PATTERNS.JS)
            };
            
            this.metrics.files.scanned = files.css.length + files.html.length + files.js.length;
            this.metrics.files.types = { css: files.css.length, html: files.html.length, js: files.js.length };
            this.metrics.performance.scanTime = Date.now() - scanStart;
            this.logScanResults(files);
            return files;
        } catch (error) {
            this.metrics.errors.push({ phase: 'scan', error: error.message, timestamp: new Date().toISOString() });
            throw error;
        }
    }

    async globFiles(patterns) {
        const files = [];
        for (const pattern of patterns) {
            try {
                const matches = await glob(pattern, { ignore: CONFIG.PATTERNS.IGNORE, absolute: true, nodir: true });
                files.push(...matches);
            } catch (error) {
                this.metrics.warnings.push({ pattern, error: error.message });
            }
        }
        return [...new Set(files)];
    }

    logScanResults(files) {
        const table = new Table({ head: [chalk.white('Tipo'), chalk.white('Archivos'), chalk.white('Porcentaje')], colWidths: [15, 15, 15] });
        const total = this.metrics.files.scanned;
        table.push(['CSS', files.css.length, `${((files.css.length / total) * 100).toFixed(1)}%`]);
        table.push(['HTML', files.html.length, `${((files.html.length / total) * 100).toFixed(1)}%`]);
        table.push(['JS', files.js.length, `${((files.js.length / total) * 100).toFixed(1)}%`]);
        console.log(table.toString());
    }

    async analyzeFiles(files) {
        console.log(chalk.cyan('\n🔬 Analizando archivos...'));
        const analysis = { selectors: new Map(), properties: new Map(), values: new Map(), mediaQueries: new Map(), imports: new Set(), dependencies: new Map(), complexity: new Map() };
        const progressBar = new cliProgress.SingleBar({ format: 'Análisis |' + chalk.cyan('{bar}') + '| {percentage}% || {value}/{total} archivos', barCompleteChar: '\u2588', barIncompleteChar: '\u2591', hideCursor: true });
        progressBar.start(files.css.length, 0);
        
        let index = 0;
        for (const file of files.css) {
            try {
                await this.analyzeCSSFile(file, analysis);
            } catch (error) {
                this.metrics.warnings.push({ file, phase: 'analysis', error: error.message });
            }
            progressBar.update(++index);
        }
        progressBar.stop();
        this.saveAnalysis(analysis);
        this.logAnalysisResults(analysis);
        return analysis;
    }

    async analyzeCSSFile(file, analysis) {
        const content = await fs.readFile(file, 'utf-8');
        const hash = createHash('sha256').update(content).digest('hex');
        
        let root;
        try {
            root = safeParser(content);
        } catch {
            root = this.basicParse(content);
        }
        
        if (!root) return;
        
        if (root.walkRules) {
            root.walkRules(rule => {
                if (rule.selector) {
                    const count = analysis.selectors.get(rule.selector) || 0;
                    analysis.selectors.set(rule.selector, count + 1);
                    const complexity = this.calculateSelectorComplexity(rule.selector);
                    analysis.complexity.set(rule.selector, complexity);
                }
            });
        }
        
        if (root.walkDecls) {
            root.walkDecls(decl => {
                if (decl.prop) {
                    const count = analysis.properties.get(decl.prop) || 0;
                    analysis.properties.set(decl.prop, count + 1);
                }
                if (decl.value) {
                    const count = analysis.values.get(decl.value) || 0;
                    analysis.values.set(decl.value, count + 1);
                }
            });
        }
        
        if (root.walkAtRules) {
            root.walkAtRules('media', atRule => {
                if (atRule.params) {
                    const count = analysis.mediaQueries.get(atRule.params) || 0;
                    analysis.mediaQueries.set(atRule.params, count + 1);
                }
            });
        }
        
        if (this.options.cache) {
            this.cache.set(file, { hash, size: content.length, timestamp: Date.now() });
        }
        analysis.imports.add(file);
    }

    basicParse(css) {
        return {
            walkRules: (callback) => {
                const rules = css.match(/[^{]+{[^}]+}/g) || [];
                rules.forEach(rule => {
                    const [selector, declarations] = rule.split('{');
                    callback({ selector: selector?.trim(), declarations: declarations?.replace('}', '').trim() });
                });
            },
            walkDecls: (callback) => {
                const decls = css.match(/[a-zA-Z-]+\s*:[^;]+;?/g) || [];
                decls.forEach(decl => {
                    const [prop, value] = decl.split(':');
                    callback({ prop: prop?.trim(), value: value?.replace(';', '').trim() });
                });
            },
            walkAtRules: (name, callback) => {
                const atRules = css.match(/@media[^{]+{[^}]+}/g) || [];
                atRules.forEach(atRule => {
                    const [media, content] = atRule.split('{');
                    callback({ name: 'media', params: media.replace('@media', '').trim(), content: content?.replace('}', '').trim() });
                });
            }
        };
    }

    calculateSelectorComplexity(selector) {
        let complexity = 0;
        complexity += (selector.match(/#/g) || []).length * 100;
        complexity += (selector.match(/\./g) || []).length * 10;
        complexity += (selector.match(/\[.*?\]/g) || []).length * 10;
        complexity += (selector.match(/::?[a-zA-Z-]+/g) || []).length * 5;
        const elements = selector.match(/[a-zA-Z][a-zA-Z0-9]*/g) || [];
        complexity += elements.length;
        return complexity;
    }

    async saveAnalysis(analysis) {
        const analysisData = {
            selectors: Object.fromEntries(analysis.selectors),
            properties: Object.fromEntries(analysis.properties),
            values: Object.fromEntries(analysis.values),
            mediaQueries: Object.fromEntries(analysis.mediaQueries),
            complexity: Object.fromEntries(analysis.complexity),
            imports: Array.from(analysis.imports),
            dependencies: Object.fromEntries(analysis.dependencies),
            timestamp: new Date().toISOString()
        };
        await fs.writeFile(path.join(CONFIG.DIRS.REPORTS, 'analisis.json'), JSON.stringify(analysisData, null, 2));
    }

    logAnalysisResults(analysis) {
        console.log(chalk.green(`\n📊 Resultados del análisis:`));
        console.log(`   ├─ Selectores únicos: ${analysis.selectors.size}`);
        console.log(`   ├─ Propiedades únicas: ${analysis.properties.size}`);
        console.log(`   ├─ Valores únicos: ${analysis.values.size}`);
        console.log(`   └─ Media Queries: ${analysis.mediaQueries.size}`);
    }

    async optimizeFiles(files, analysis) {
        console.log(chalk.cyan('\n⚡ Optimizando archivos con PostCSS...'));
        const processStart = Date.now();
        const filesToProcess = await this.filterFilesForOptimization(files.css);
        this.metrics.files.processed = filesToProcess.length;
        
        this.progressBar = new cliProgress.SingleBar({
            format: 'Optimización |' + chalk.green('{bar}') + '| {percentage}% || {value}/{total} archivos | Velocidad: {speed}',
            barCompleteChar: '\u2588', barIncompleteChar: '\u2591', hideCursor: true
        });
        this.progressBar.start(filesToProcess.length, 0, { speed: 'N/A' });
        
        const batches = this.createBatches(filesToProcess, this.options.parallel);
        for (const batch of batches) {
            await Promise.all(batch.map(file => this.optimizeFile(file, analysis)));
            this.progressBar.update(this.metrics.files.optimized + this.metrics.files.failed);
        }
        this.progressBar.stop();
        
        this.metrics.performance.processTime = Date.now() - processStart;
        this.metrics.performance.speed = this.metrics.sizes.original / this.metrics.performance.processTime;
        this.logOptimizationResults();
    }



async filterFilesForOptimization(files) {
    const filtered = [];
    for (const file of files) {
        try {
            const stats = await fs.stat(file);

            // 1️⃣ Verificar tamaño
            if (stats.size > CONFIG.THRESHOLDS.MAX_FILE_SIZE) {
                this.metrics.warnings.push({ file, reason: 'Archivo demasiado grande', size: stats.size });
                console.log(`⚠️ Omitido por tamaño: ${file} (${stats.size} bytes)`);
                this.metrics.files.skipped++;
                continue;
            }

            // 2️⃣ Verificar cache
            if (this.options.cache && this.cache.has(file)) {
                const cached = this.cache.get(file);
                const currentHash = createHash('sha256').update(await fs.readFile(file, 'utf-8')).digest('hex');
                if (cached.hash === currentHash) {
                    console.log(`ℹ️ Omitido por cache: ${file}`);
                    this.metrics.files.skipped++;
                    continue;
                }
            }

            // 3️⃣ Probar PostCSS para ver si hace cambios
            const originalContent = await fs.readFile(file, 'utf-8');
            const result = await postcss(this.plugins).process(originalContent, { from: file, parser: safeParser });
            if (result.css === originalContent) {
                console.log(`⚠️ PostCSS no aplicó cambios: ${file}`);
                this.metrics.warnings.push({ file, reason: 'PostCSS no aplicó cambios' });
            }

            filtered.push(file);
        } catch (error) {
            this.metrics.errors.push({ file, phase: 'filter', error: error.message });
            console.log(`❌ Error procesando ${file}: ${error.message}`);
        }
    }
    return filtered;
}



    createBatches(items, batchSize) {
        const batches = [];
        for (let i = 0; i < items.length; i += batchSize) batches.push(items.slice(i, i + batchSize));
        return batches;
    }





    async optimizeFile(file, analysis) {
        try {
            const content = await fs.readFile(file, 'utf-8');
            const originalSize = Buffer.byteLength(content, 'utf8');
            const originalHash = createHash('md5').update(content).digest('hex');
            const result = await this.processWithPostCSS(content, file);
            const optimizedContent = result.css;
            const optimizedSize = Buffer.byteLength(optimizedContent, 'utf8');
            const savings = originalSize - optimizedSize;
            const finalContent = this.options.ignoreSemicolons ? this.removeUnnecessarySemicolons(optimizedContent) : optimizedContent;
            
            if (await this.verifyIntegrity(content, finalContent)) {
                if (savings >= CONFIG.THRESHOLDS.MIN_SAVINGS) {
                    await this.saveOptimizedFile(file, content, finalContent, {
                        originalSize, optimizedSize, savings, originalHash,
                        optimizedHash: createHash('md5').update(finalContent).digest('hex'),
                        warnings: result.warnings ? result.warnings() : []
                    });
                    this.metrics.files.optimized++;
                } else {
                    this.metrics.files.skipped++;
                }
            } else {
                this.metrics.warnings.push({ file, reason: 'Verificación de integridad falló' });
                this.metrics.files.failed++;
            }
        } catch (error) {
            this.metrics.errors.push({ file, phase: 'optimization', error: error.message, timestamp: new Date().toISOString() });
            this.metrics.files.failed++;
        }
        this.progressBar.update(this.metrics.files.optimized + this.metrics.files.failed);
    }

    async processWithPostCSS(content, file) {
        const plugins = getPostCSSPlugins(this.options.level, { verbose: this.options.verbose });
        const processor = postcss(plugins);
        const options = { from: file, to: file, parser: safeParser, map: this.options.sourceMaps ? { inline: false } : false };
        try {
            return await processor.process(content, options);
        } catch (error) {
            const simpleProcessor = postcss(plugins);
            return await simpleProcessor.process(content, { ...options, parser: null });
        }
    }

    removeUnnecessarySemicolons(css) {
        return css.replace(/;}/g, '}').replace(/;+/g, ';').replace(/;\s*}/g, '}');
    }

    async verifyIntegrity(original, optimized) {
        try {
            const originalBraces = (original.match(/{/g) || []).length;
            const optimizedBraces = (optimized.match(/{/g) || []).length;
            return originalBraces === optimizedBraces && optimized.includes('{') && optimized.includes('}');
        } catch {
            return false;
        }
    }

    async saveOptimizedFile(file, originalContent, optimizedContent, metadata) {
        await fs.writeFile(file, optimizedContent);
        if (this.options.cache) {
            const hash = createHash('sha256').update(optimizedContent).digest('hex');
            this.cache.set(file, { hash, size: optimizedContent.length, timestamp: Date.now() });
        }
        this.metrics.operations.push({ file, ...metadata, timestamp: new Date().toISOString() });
        this.metrics.sizes.original += metadata.originalSize;
        this.metrics.sizes.optimized += metadata.optimizedSize;
        this.metrics.sizes.savings.bytes += metadata.savings;
        this.extractOptimizationStats(optimizedContent, originalContent);
        
        if (this.options.verbose) {
            console.log(chalk.green(`\n   ✅ ${path.basename(file)}: ${bytes(metadata.originalSize)} → ${bytes(metadata.optimizedSize)} (${metadata.warnings.length} advertencias)`));
            metadata.warnings.forEach(warn => console.log(chalk.yellow(`      ⚠️ ${warn}`)));
        }
    }

    extractOptimizationStats(optimized, original) {
        const originalSelectors = (original.match(/[^{]+{/g) || []).length;
        const optimizedSelectors = (optimized.match(/[^{]+{/g) || []).length;
        this.metrics.optimizations.selectors += (originalSelectors - optimizedSelectors);
        
        const originalProps = (original.match(/[a-zA-Z-]+\s*:/g) || []).length;
        const optimizedProps = (optimized.match(/[a-zA-Z-]+\s*:/g) || []).length;
        this.metrics.optimizations.properties += (originalProps - optimizedProps);
        
        const originalValues = (original.match(/:\s*[^;]+/g) || []).length;
        const optimizedValues = (optimized.match(/:\s*[^;]+/g) || []).length;
        this.metrics.optimizations.values += (originalValues - optimizedValues);
        
        const originalComments = (original.match(/\/\*[\s\S]*?\*\//g) || []).length;
        const optimizedComments = (optimized.match(/\/\*[\s\S]*?\*\//g) || []).length;
        this.metrics.optimizations.comments += (originalComments - optimizedComments);
        
        const originalSpaces = (original.match(/\s/g) || []).length;
        const optimizedSpaces = (optimized.match(/\s/g) || []).length;
        this.metrics.optimizations.whitespace += (originalSpaces - optimizedSpaces);
        
        this.metrics.optimizations.total += (originalSelectors - optimizedSelectors) + (originalProps - optimizedProps) + (originalValues - optimizedValues) + (originalComments - optimizedComments);
    }

    logOptimizationResults() {
        console.log(chalk.green(`\n📈 Resultados de optimización:`));
        console.log(`   ├─ Archivos procesados: ${this.metrics.files.processed}`);
        console.log(`   ├─ Archivos optimizados: ${this.metrics.files.optimized}`);
        console.log(`   ├─ Archivos omitidos: ${this.metrics.files.skipped}`);
        console.log(`   ├─ Archivos con error: ${this.metrics.files.failed}`);
        console.log(`   └─ Ahorro total: ${bytes(this.metrics.sizes.savings.bytes)}`);
    }

    async compressFiles() {
        if (this.metrics.files.optimized === 0) return;
        console.log(chalk.cyan('\n🗜️  Comprimiendo archivos optimizados...'));
        const files = this.metrics.operations.map(op => op.file);
        const progressBar = new cliProgress.SingleBar({ format: 'Compresión |' + chalk.yellow('{bar}') + '| {percentage}% || {value}/{total} archivos', barCompleteChar: '\u2588', barIncompleteChar: '\u2591', hideCursor: true });
        progressBar.start(files.length, 0);
        
        let index = 0;
        for (const file of files) {
            try {
                const content = await fs.readFile(file, 'utf-8');
                const gzipped = await gzip(content, { level: 9 });
                await fs.writeFile(file + '.gz', gzipped);
                const brotlied = await brotli(content, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } });
                await fs.writeFile(file + '.br', brotlied);
                this.metrics.sizes.compressed.gzip += gzipped.length;
                this.metrics.sizes.compressed.brotli += brotlied.length;
            } catch (error) {
                this.metrics.warnings.push({ file, phase: 'compression', error: error.message });
            }
            progressBar.update(++index);
        }
        progressBar.stop();
        console.log(chalk.green(`\n   ✅ GZIP total: ${bytes(this.metrics.sizes.compressed.gzip)}`));
        console.log(chalk.green(`   ✅ Brotli total: ${bytes(this.metrics.sizes.compressed.brotli)}`));
    }

    async generateReports() {
        console.log(chalk.cyan('\n📊 Generando reportes...'));
        this.finalizeMetrics();
        await fs.writeFile(CONFIG.FILES.REPORT_JSON, JSON.stringify(this.metrics, null, 2));
        await fs.writeFile(CONFIG.FILES.REPORT_HTML, this.generateHTMLReport());
        await fs.writeFile(CONFIG.FILES.REPORT_METRICS, JSON.stringify(this.generateDetailedMetrics(), null, 2));
        await fs.appendFile(CONFIG.FILES.LOG_MAIN, JSON.stringify({ timestamp: new Date().toISOString(), id: this.id, metrics: this.metrics }) + '\n');
        console.log(chalk.green(`\n   ✅ Reportes guardados en: ${CONFIG.DIRS.REPORTS}`));
    }

    finalizeMetrics() {
        this.metrics.performance.totalTime = Date.now() - this.startTime;
        this.metrics.sizes.savings.percentage = (this.metrics.sizes.savings.bytes / this.metrics.sizes.original) * 100 || 0;
        this.metrics.memory.final = process.memoryUsage();
        this.metrics.memory.peak = process.memoryUsage().rss;
        this.metrics.performance.efficiency = this.metrics.sizes.savings.bytes / this.metrics.performance.totalTime;
    }

    generateDetailedMetrics() {
        return {
            timestamp: new Date().toISOString(),
            optimization: { level: this.options.level, parallel: this.options.parallel, cache: this.options.cache, ignoreSemicolons: this.options.ignoreSemicolons, verbose: this.options.verbose, sourceMaps: this.options.sourceMaps },
            metrics: { files: this.metrics.files, sizes: this.metrics.sizes, optimizations: this.metrics.optimizations, performance: this.metrics.performance, memory: this.metrics.memory },
            topSavings: this.metrics.operations.sort((a, b) => b.savings - a.savings).slice(0, 10).map(op => ({ file: path.basename(op.file), original: op.originalSize, optimized: op.optimizedSize, savings: op.savings, percentage: (op.savings / op.originalSize * 100).toFixed(2) })),
            errors: this.metrics.errors.slice(0, 20),
            warnings: this.metrics.warnings.slice(0, 20)
        };
    }

    generateHTMLReport() {
        const savingsPercent = this.metrics.sizes.savings.percentage.toFixed(2);
        const savingsColor = savingsPercent > 20 ? '#4caf50' : savingsPercent > 10 ? '#ff9800' : '#f44336';
        return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Optimizador CSS - Reporte</title><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:system-ui,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);min-height:100vh;padding:30px 20px}.container{max-width:1400px;margin:0 auto;background:rgba(255,255,255,0.95);border-radius:20px;padding:30px;box-shadow:0 20px 60px rgba(0,0,0,0.3)}h1{color:#333;margin-bottom:30px;font-size:2.5em;border-bottom:4px solid #667eea;padding-bottom:15px;display:flex;align-items:center;gap:10px}h1 small{font-size:0.4em;color:#999;margin-left:auto}h2{color:#555;margin:30px 0 15px;font-size:1.5em}.stats-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:25px;margin:30px 0}.stat-card{background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);color:#fff;padding:25px;border-radius:15px}.stat-card h3{font-size:.9em;opacity:.9;margin-bottom:15px;text-transform:uppercase}.stat-card .number{font-size:3em;font-weight:700;margin-bottom:5px}.progress-container{background:rgba(255,255,255,0.2);border-radius:10px;height:10px;margin:15px 0}.progress-bar{background:linear-gradient(90deg,#4facfe 0%,#00f2fe 100%);height:100%;border-radius:10px;width:${Math.min(100, savingsPercent)}%}.optimizations-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:15px;margin:20px 0}.optimization-item{background:#f8f9fa;padding:20px;border-radius:12px;border-left:5px solid #667eea}.optimization-item .value{font-size:2em;font-weight:700;color:#333}table{width:100%;border-collapse:collapse;margin:20px 0;background:#fff;border-radius:10px;overflow:hidden}th{background:#667eea;color:#fff;padding:15px;text-align:left}td{padding:12px 15px;border-bottom:1px solid #eee}.badge{display:inline-block;padding:5px 12px;border-radius:20px;font-size:.85em;font-weight:600}.badge-success{background:#d4edda;color:#155724}.badge-warning{background:#fff3cd;color:#856404}.badge-danger{background:#f8d7da;color:#721c24}.footer{margin-top:40px;text-align:center;color:#999;border-top:1px solid #eee;padding-top:20px}</style></head><body><div class="container"><h1>🚀 Optimizador CSS Enterprise <small>ID: ${this.id}</small></h1><div class="stats-grid"><div class="stat-card"><h3>📁 Archivos</h3><div class="number">${this.metrics.files.processed}</div><div class="unit">procesados</div></div><div class="stat-card"><h3>📊 Optimizaciones</h3><div class="number">${this.metrics.optimizations.total.toLocaleString()}</div><div class="unit">totales</div></div><div class="stat-card"><h3>💾 Ahorro</h3><div class="number">${savingsPercent}%</div><div class="unit">${bytes(this.metrics.sizes.savings.bytes)}</div><div class="progress-container"><div class="progress-bar"></div></div></div><div class="stat-card"><h3>⏱️ Tiempo</h3><div class="number">${(this.metrics.performance.totalTime / 1000).toFixed(2)}s</div><div class="unit">total</div></div></div><h2>⚡ Optimizaciones</h2><div class="optimizations-grid"><div class="optimization-item"><div class="label">🎯 Selectores</div><div class="value">${this.metrics.optimizations.selectors}</div></div><div class="optimization-item"><div class="label">📏 Propiedades</div><div class="value">${this.metrics.optimizations.properties}</div></div><div class="optimization-item"><div class="label">💡 Valores</div><div class="value">${this.metrics.optimizations.values}</div></div><div class="optimization-item"><div class="label">📝 Comentarios</div><div class="value">${this.metrics.optimizations.comments}</div></div><div class="optimization-item"><div class="label">🔤 Whitespace</div><div class="value">${this.metrics.optimizations.whitespace}</div></div></div><div class="footer"><p>PostCSS · cssnano · Optimización inteligente</p><p>✨ Reporte generado: ${moment().format('LLLL')}</p></div></div></body></html>`;
    }

    async showResults() {
        console.log(chalk.cyan('\n' + '='.repeat(80)));
        console.log(chalk.bold('🎯 RESUMEN FINAL DE OPTIMIZACIÓN'));
        console.log(chalk.cyan('='.repeat(80)));
        
        const results = [
            [chalk.white('📊 Estadística'), chalk.white('Valor')],
            ['ID Optimización', chalk.green(this.id)],
            ['Tiempo total', chalk.green(`${(this.metrics.performance.totalTime / 1000).toFixed(2)}s`)],
            ['Archivos procesados', chalk.green(this.metrics.files.processed)],
            ['Archivos optimizados', chalk.green(this.metrics.files.optimized)],
            ['Archivos omitidos', chalk.yellow(this.metrics.files.skipped)],
            ['Archivos con error', chalk.red(this.metrics.files.failed)],
            ['Optimizaciones totales', chalk.green(this.metrics.optimizations.total.toLocaleString())],
            ['Tamaño original', chalk.white(bytes(this.metrics.sizes.original))],
            ['Tamaño optimizado', chalk.green(bytes(this.metrics.sizes.optimized))],
            ['Ahorro total', chalk.green(`${bytes(this.metrics.sizes.savings.bytes)} (${this.metrics.sizes.savings.percentage.toFixed(2)}%)`)],
            ['Compresión GZIP', chalk.blue(bytes(this.metrics.sizes.compressed.gzip))],
            ['Compresión Brotli', chalk.blue(bytes(this.metrics.sizes.compressed.brotli))]
        ];
        
        console.log(table(results));
        
        if (this.metrics.errors.length > 0) {
            console.log(chalk.red(`\n❌ Errores: ${this.metrics.errors.length}`));
            this.metrics.errors.slice(0, 5).forEach(err => console.log(chalk.red(`   • ${err.file || err.phase}: ${err.error || err.reason}`)));
        }
        if (this.metrics.warnings.length > 0) {
            console.log(chalk.yellow(`\n⚠️  Advertencias: ${this.metrics.warnings.length}`));
            this.metrics.warnings.slice(0, 5).forEach(warn => console.log(chalk.yellow(`   • ${warn.file || warn.phase}: ${warn.error || warn.reason || 'Ver detalles'}`)));
        }
        
        console.log(chalk.cyan('\n' + '='.repeat(80)));
        console.log(chalk.green('✅ OPTIMIZACIÓN COMPLETADA CON ÉXITO'));
        console.log(chalk.cyan('='.repeat(80)));
        console.log(chalk.gray(`\n📁 Reportes: ${CONFIG.DIRS.REPORTS}`));
    }

    async showBanner() {
        console.log(chalk.cyan(`\n╔══════════════════════════════════════════════════════════════════════════╗
║                    🚀 OPTIMIZADOR CSS ENTERPRISE v3.0                   ║
║            PostCSS · cssnano · safe-parser · Optimización IA            ║
╚══════════════════════════════════════════════════════════════════════════╝`));
        console.log(chalk.white(`   📋 Configuración:`));
        console.log(chalk.white(`   ├─ Nivel: ${['Light', 'Balanced', 'Aggressive', 'Extreme'][this.options.level - 1]}`));
        console.log(chalk.white(`   ├─ Paralelismo: ${this.options.parallel} procesos`));
        console.log(chalk.white(`   ├─ Cache: ${this.options.cache ? '✅' : '❌'}`));
        console.log(chalk.white(`   ├─ Verbose: ${this.options.verbose ? '✅' : '❌'}`));
        console.log(chalk.white(`   └─ Source Maps: ${this.options.sourceMaps ? '✅' : '❌'}`));
        console.log(chalk.cyan('='.repeat(80)));
    }

    async handleError(error) {
        console.error(chalk.red('\n🔥 ERROR CRÍTICO:'), error);
        await fs.writeFile(CONFIG.FILES.LOG_ERROR, JSON.stringify({ timestamp: new Date().toISOString(), id: this.id, error: error.message, stack: error.stack, metrics: this.metrics }, null, 2));
        console.log(chalk.gray(`\n❌ Error guardado en: ${CONFIG.FILES.LOG_ERROR}`));
    }

    async run() {
        try {
            await this.initialize();
            const files = await this.scanFiles();
            const analysis = await this.analyzeFiles(files);
            await this.optimizeFiles(files, analysis);
            await this.compressFiles();
            await this.generateReports();
            await this.saveCache();
            await this.showResults();
        } catch (error) {
            await this.handleError(error);
            process.exit(1);
        }
    }
}

const parseArgs = () => {
    const args = process.argv.slice(2);
    const options = { level: CONFIG.OPTIMIZATION.DEFAULT_LEVEL, parallel: CONFIG.OPTIMIZATION.PARALLEL_PROCESSES, cache: true, ignoreSemicolons: true, verbose: false, sourceMaps: false };
    for (let i = 0; i < args.length; i++) {
        switch (args[i]) {
            case '--level': case '-l': options.level = parseInt(args[++i]) || CONFIG.OPTIMIZATION.DEFAULT_LEVEL; break;
            case '--parallel': case '-p': options.parallel = parseInt(args[++i]) || CONFIG.OPTIMIZATION.PARALLEL_PROCESSES; break;
            case '--no-cache': options.cache = false; break;
            case '--semicolons': options.ignoreSemicolons = false; break;
            case '--verbose': case '-v': options.verbose = true; break;
            case '--source-maps': options.sourceMaps = true; break;
            case '--help': case '-h': console.log(`\nUso: node optimizer.js [opciones]\n\nOpciones:\n  --level, -l <n>     Nivel (1-4) [default: 3]\n  --parallel, -p <n>  Procesos paralelos\n  --no-cache          Desactivar caché\n  --semicolons        No ignorar ;\n  --verbose, -v       Mostrar advertencias de rendimiento\n  --source-maps       Generar source maps\n  --help, -h          Ayuda\n\nEjemplos:\n  node optimizer.js --level 4 --verbose\n  node optimizer.js -l 2 -v\n`); process.exit(0);
        }
    }
    return options;
};

process.on('SIGINT', () => { console.log(chalk.yellow('\n\n⚠️ Proceso interrumpido')); process.exit(0); });
process.on('uncaughtException', (error) => { console.error(chalk.red('\n🔥 Excepción:', error)); process.exit(1); });

const options = parseArgs();
const optimizer = new OptimizadorCSS(options);
optimizer.run();
