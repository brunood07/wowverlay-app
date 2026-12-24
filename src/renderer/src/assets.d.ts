// Imports de arquivos estáticos resolvidos pelo Vite para uma URL.
declare module '*.svg' {
  const src: string
  export default src
}

// Conteúdo de um arquivo como texto (import x from './arquivo.md?raw')
declare module '*?raw' {
  const text: string
  export default text
}
