export const initTheme = `try{
const applyTheme=()=>{const t=localStorage.getItem('theme')||'system';document.documentElement.dataset.theme=t==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):t};
applyTheme();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',applyTheme);window.addEventListener('theme',applyTheme)
}catch{}`
