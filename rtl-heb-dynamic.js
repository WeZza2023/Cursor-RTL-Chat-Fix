(function() {
    // Hebrew Unicode range: \u0590-\u05FF (includes letters, vowels, punctuation)
    const HEBREW_REGEX = /[\u0590-\u05FF]/;
    const HEBREW_THRESHOLD = 0.05; // 5% Hebrew chars = RTL

    function getTextContent(el) {
        if (!el) return '';
        // Skip code blocks - they're always LTR
        if (el.closest('pre, code, .markdown-code-outer-container, .cursor-code-block-content, .monaco-editor')) {
            return '';
        }
        return (el.innerText || el.textContent || '').trim();
    }

    function isPredominantlyRTL(text) {
        if (!text || text.length < 2) return false;
        let hebrewCount = 0;
        let totalAlpha = 0;
        for (const c of text) {
            if (/\s/.test(c)) continue;
            if (HEBREW_REGEX.test(c)) hebrewCount++;
            if (/[\u0590-\u05FFa-zA-Z]/.test(c)) totalAlpha++;
        }
        if (totalAlpha === 0) return false;
        return (hebrewCount / totalAlpha) >= HEBREW_THRESHOLD;
    }

    function applySmartDirection(el) {
        if (!el || el.dataset.rtlChecked === '1') return;
        const text = getTextContent(el);
        const rtl = isPredominantlyRTL(text);
        el.style.direction = rtl ? 'rtl' : 'ltr';
        el.style.textAlign = rtl ? 'right' : 'left';
        el.dataset.rtlChecked = '1';
    }

    function processElement(el) {
        if (!el || !el.classList) return;
        const selectors = [
            '.anysphere-markdown-container-root',
            '.markdown-section',
            '.aislash-editor-input',
            '.aislash-editor-input-readonly',
            '.composer-human-message',
            '.composer-questionnaire-toolbar-question-label',
            '.composer-questionnaire-toolbar-option',
            '.composer-questionnaire-toolbar-freeform-input',
            '.markdown-table th',
            '.markdown-table td'
        ];
        for (const sel of selectors) {
            if (el.matches && el.matches(sel)) {
                applySmartDirection(el);
                return;
            }
            const matches = el.querySelectorAll ? el.querySelectorAll(sel) : [];
            matches.forEach(applySmartDirection);
        }
    }

    // Base styles (code always LTR, layout fixes)
    const style = document.createElement('style');
    style.textContent = `
        /* Code blocks - always LTR */
        code, pre, .markdown-code-outer-container, .cursor-code-block-content, .monaco-editor {
            direction: ltr !important;
            text-align: left !important;
            unicode-bidi: plaintext !important;
        }
        .markdown-section code { display: inline-block; direction: ltr; }

        /* Table container */
        .markdown-table-container {
            direction: ltr !important;
            overflow-x: auto !important;
            max-width: 100% !important;
            display: block !important;
            border-radius: 4px;
        }
        table.markdown-table {
            width: max-content !important;
            min-width: 100% !important;
            border-collapse: collapse !important;
        }
        .markdown-table th, .markdown-table td {
            border: 1px solid var(--vscode-textSeparator-foreground) !important;
            padding: 6px 10px !important;
        }

        /* Placeholder - check via JS or default RTL for Hebrew UI */
        .aislash-editor-placeholder {
            right: 15px !important;
            left: auto !important;
        }

        /* Plan mode toolbar layout */
        #composer-toolbar-section, .composer-questionnaire-toolbar,
        .composer-questionnaire-toolbar-header {
            display: flex !important;
            flex-direction: row !important;
            justify-content: space-between !important;
        }
        .composer-questionnaire-toolbar-option {
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
        }
        .composer-questionnaire-toolbar-option-label {
            margin-right: 8px !important;
            margin-left: 0 !important;
        }
        .composer-questionnaire-toolbar-actions {
            display: flex !important;
            flex-direction: row-reverse !important;
            justify-content: flex-end !important;
        }

        /* List padding - adjust based on parent direction if needed */
        .markdown-section ul, .markdown-section ol {
            padding-right: 20px;
            padding-left: 20px;
        }
    `;
    document.head.appendChild(style);

    // Process existing + new content
    function scanAndApply() {
        document.querySelectorAll(
            '.anysphere-markdown-container-root, .markdown-section, .aislash-editor-input, ' +
            '.aislash-editor-input-readonly, .composer-human-message, .composer-questionnaire-toolbar-question-label, ' +
            '.composer-questionnaire-toolbar-option, .composer-questionnaire-toolbar-freeform-input, ' +
            '.markdown-table th, .markdown-table td'
        ).forEach(el => {
            el.dataset.rtlChecked = ''; // Allow re-check on content change
            applySmartDirection(el);
        });
    }

    const observer = new MutationObserver((mutations) => {
        let shouldScan = false;
        for (const m of mutations) {
            if (m.addedNodes.length) {
                shouldScan = true;
                break;
            }
        }
        if (shouldScan) setTimeout(scanAndApply, 100);
    });

    observer.observe(document.body, { childList: true, subtree: true });
    scanAndApply();

    console.log("%c Smart RTL Fix (Hebrew/English detection) ", "background: #e91e63; color: #fff; font-size: 14px; padding: 4px; border-radius: 4px;");
})();