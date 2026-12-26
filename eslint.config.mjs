// بوابة الفحص الثابت لمِرصاد — ESLint فلات كونفِق (قواعد جوهرية بلا استيرادات خارجية)
export default [
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: {
        window:"readonly", document:"readonly", localStorage:"readonly", navigator:"readonly",
        location:"readonly", history:"readonly", fetch:"readonly", alert:"readonly",
        setTimeout:"readonly", clearTimeout:"readonly", setInterval:"readonly", clearInterval:"readonly",
        requestAnimationFrame:"readonly", cancelAnimationFrame:"readonly",
        console:"readonly", URL:"readonly", URLSearchParams:"readonly", FormData:"readonly",
        Blob:"readonly", File:"readonly", FileReader:"readonly", Image:"readonly",
        Audio:"readonly", AudioContext:"readonly", webkitAudioContext:"readonly",
        CanvasRenderingContext2D:"readonly", HTMLElement:"readonly", Element:"readonly", Node:"readonly",
        devicePixelRatio:"readonly", performance:"readonly", getComputedStyle:"readonly",
        matchMedia:"readonly", addEventListener:"readonly", removeEventListener:"readonly",
        CustomEvent:"readonly", Event:"readonly", MutationObserver:"readonly", IntersectionObserver:"readonly",
        ResizeObserver:"readonly", visualViewport:"readonly", screen:"readonly", open:"readonly",
        close:"readonly", crypto:"readonly", btoa:"readonly", atob:"readonly",
        TextEncoder:"readonly", TextDecoder:"readonly", XMLHttpRequest:"readonly",
        WebSocket:"readonly", Worker:"readonly", MediaRecorder:"readonly",
        OffscreenCanvas:"readonly", Path2D:"readonly", AbortController:"readonly",
        speechSynthesis:"readonly", SpeechSynthesisUtterance:"readonly",
        confirm:"readonly", prompt:"readonly",
        __html:"readonly"
      }
    },
    rules: {
      "no-undef":"error",
      "no-unreachable":"error",
      "no-dupe-keys":"error",
      "no-dupe-args":"error",
      "no-dupe-else-if":"error",
      "no-self-assign":"error",
      "no-constant-condition":"warn",
      "no-cond-assign":"warn",
      "no-fallthrough":"warn",
      "no-redeclare":"warn",
      "no-unused-vars":["warn",{args:"none",caughtErrors:"none"}],
      "no-empty":["warn",{allowEmptyCatch:true}],
      "no-useless-escape":"warn",
      "valid-typeof":"error",
      "use-isnan":"error",
      "no-obj-calls":"error",
      "no-async-promise-executor":"warn",
      "no-shadow-restricted-names":"error",
      "no-unsafe-negation":"error",
      "no-global-assign":"error"
    }
  }
];
