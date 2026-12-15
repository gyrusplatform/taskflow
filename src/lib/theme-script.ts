export const THEME_KEY = "taskflow:theme";
export const THEME_EVENT = "taskflow:theme-change";

/** Runs before first paint, so the page never flashes the wrong theme. */
export const themeScript = `(function(){var q=matchMedia("(prefers-color-scheme: dark)");function a(){var t="system";try{t=localStorage.getItem("${THEME_KEY}")||"system"}catch(e){}document.documentElement.dataset.theme=t==="dark"||(t!=="light"&&q.matches)?"dark":"light"}a();q.addEventListener("change",a);addEventListener("storage",a);addEventListener("${THEME_EVENT}",a)})()`;
