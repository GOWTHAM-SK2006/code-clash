import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

let monacoLoadPromise = null;

function loadMonaco() {
  if (window.monaco?.editor) return Promise.resolve(window.monaco);
  if (monacoLoadPromise) return monacoLoadPromise;

  monacoLoadPromise = new Promise((resolve) => {
    const initRequire = () => {
      if (typeof window.require !== 'function') {
        resolve(null);
        return;
      }
      window.require.config({
        paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/vs' },
      });
      window.require(
        ['vs/editor/editor.main'],
        () => resolve(window.monaco),
        () => resolve(null)
      );
    };

    if (typeof window.require === 'function') {
      initRequire();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/vs/loader.min.js';
    script.async = true;
    script.onload = initRequire;
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });

  return monacoLoadPromise;
}

function normalizeMonacoLang(language) {
  if (language === 'java') return 'java';
  if (language === 'javascript') return 'javascript';
  if (language === 'c') return 'c';
  if (language === 'cpp') return 'cpp';
  return 'python';
}

export default function MonacoEditor({
  value = '',
  language = 'python',
  height = '600px',
  themeOverride = null,
  fontSize = 15,
  wordWrap = 'off',
  tabSize = 4,
  onChange,
  onRun,
  onSubmit,
}) {
  const containerRef = useRef(null);
  const editorRef = useRef(null);
  const isRemoteRef = useRef(false);
  const { theme } = useTheme();
  const effectiveTheme = themeOverride || theme;
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  const onSubmitRef = useRef(onSubmit);

  onChangeRef.current = onChange;
  onRunRef.current = onRun;
  onSubmitRef.current = onSubmit;

  useEffect(() => {
    let disposed = false;

    loadMonaco().then((monaco) => {
      if (disposed || !monaco || !containerRef.current) return;

      try {
        monaco.editor.defineTheme('codeclash-dark', {
          base: 'vs-dark',
          inherit: true,
          rules: [
            { token: 'keyword', foreground: 'FF7A18', fontStyle: 'bold' },
            { token: 'string', foreground: '00FF99' },
            { token: 'number', foreground: 'FFD54F' },
            { token: 'comment', foreground: '8A8A8A', fontStyle: 'italic' },
          ],
          colors: {
            'editor.background': '#131826',
            'editorLineNumber.foreground': '#63708C',
            'editorLineNumber.activeForeground': '#FF8C32',
            'editor.lineHighlightBackground': '#1C2336',
            'editorCursor.foreground': '#FF7900',
            'editor.selectionBackground': '#8148E844',
          },
        });
      } catch {}

      const editor = monaco.editor.create(containerRef.current, {
        value: value || '',
        language: normalizeMonacoLang(language),
        theme: effectiveTheme === 'light' ? 'vs' : 'codeclash-dark',
        fontSize,
        minimap: { enabled: false },
        automaticLayout: true,
        lineNumbers: 'on',
        renderLineHighlight: 'all',
        autoClosingBrackets: 'always',
        autoClosingQuotes: 'always',
        autoIndent: 'full',
        wordWrap,
        tabSize,
        insertSpaces: true,
        quickSuggestions: true,
        suggestOnTriggerCharacters: true,
        formatOnType: true,
        formatOnPaste: true,
        scrollBeyondLastLine: false,
      });

      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        if (onRunRef.current) onRunRef.current();
      });
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
        if (onSubmitRef.current) onSubmitRef.current();
      });

      editor.onDidChangeModelContent(() => {
        if (isRemoteRef.current) return;
        if (onChangeRef.current) onChangeRef.current(editor.getValue());
      });

      editorRef.current = editor;
    });

    return () => {
      disposed = true;
      if (editorRef.current) {
        editorRef.current.dispose();
        editorRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (window.monaco?.editor && editorRef.current) {
      window.monaco.editor.setTheme(effectiveTheme === 'light' ? 'vs' : 'codeclash-dark');
    }
  }, [effectiveTheme]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.updateOptions({ fontSize, wordWrap, tabSize });
    const model = editor.getModel();
    if (model) {
      model.updateOptions({ tabSize });
    }
  }, [fontSize, wordWrap, tabSize]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !window.monaco?.editor) return;
    const model = editor.getModel();
    if (model) {
      window.monaco.editor.setModelLanguage(model, normalizeMonacoLang(language));
    }
  }, [language]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const nextVal = String(value || '');
    if (editor.getValue() === nextVal) return;
    isRemoteRef.current = true;
    const selection = editor.getSelection();
    const scroll = editor.getScrollTop();
    editor.setValue(nextVal);
    if (selection) editor.setSelection(selection);
    editor.setScrollTop(scroll);
    isRemoteRef.current = false;
  }, [value]);

  return <div ref={containerRef} style={{ height, width: '100%' }} />;
}

