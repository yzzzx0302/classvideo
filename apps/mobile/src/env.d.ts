interface ImportMetaEnv {
  /** 接口基地址；缺省为空表示使用同源相对路径 */
  readonly VITE_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
