/*
  「CMS 配置」页面的外挂中文标注。

  Sveltia 的配置编辑器直接渲染 config.yml 的键名和取值，这些是文件内容，
  翻译后会写坏配置，所以只能在显示层加一层中文，不能改表单值。

  这里的做法是给键名/取值元素加一个 data-cba-zh 属性，再用 CSS ::after
  把中文画出来：
  - 不动 textContent，Sveltia 的表单状态和保存逻辑完全不受影响
  - 不改 input/select 的 value，写回 config.yml 的仍是英文键名和取值
  - 只在「CMS 配置」页、界面语言为中文时生效

  要移除这个外挂，删掉 index.html 里的 <script src="/admin/config-zh.js">
  即可，其余代码不依赖它。
*/
(() => {
  'use strict';

  const ATTR = 'data-cba-zh';
  const STYLE_ID = 'cba-config-zh-style';

  // config.yml 的键名 → 中文
  const KEY_ZH = {
    $schema: 'Schema 地址',
    accept: '接受的文件类型',
    access_key_id: '访问密钥 ID',
    account_id: '账户 ID',
    account_name: '存储账户名',
    add_to_top: '新项加到顶部',
    after_input: '输入框后说明',
    ai_providers: '自定义 AI 服务',
    aliases_field: '别名存储字段',
    all: '全部（默认选项）',
    allowInput: '允许手动输入',
    allow_add: '允许添加',
    allow_duplicate: '允许复制',
    allow_incomplete_drafts: '允许草稿缺必填项',
    allow_language_selection: '允许切换语言',
    allow_nested_components: '允许嵌套组件',
    allow_remove: '允许删除',
    allow_reorder: '允许排序',
    apiKey: '使用 API 密钥',
    apiType: '默认 API 类型',
    api_root: 'API 地址',
    app_id: '应用 ID',
    app_title: '后台标题',
    asset_collections: '资源集合',
    asset_library: '资源库',
    auth_endpoint: '登录接口路径',
    auth_methods: '登录方式',
    auth_scope: '授权范围',
    auth_type: '授权类型',
    autoFilename: 'URL 附带文件名',
    auto_increment: '自动编号',
    auto_now: '保存时自动填当前时间',
    avif: 'AVIF 转换选项',
    aws_s3: 'Amazon S3',
    azure_blob_storage: 'Azure Blob 存储',
    backblaze_b2: 'Backblaze B2',
    backend: '后端',
    base_url: '服务地址',
    before_input: '输入框前说明',
    block_quote: '多行字符串写法',
    body_field: '正文字段',
    branch: '分支',
    bucket: '存储桶',
    bulk_edit: '批量编辑',
    bunny_storage: 'Bunny 存储',
    buttons: '工具栏按钮',
    canonical_slug: '规范链接字段',
    captioned_images: '图片说明',
    center: '默认中心坐标',
    choose_url: '显示 URL 输入框',
    clean_accents: '去除变音符号',
    cloudflare_r2: 'Cloudflare R2',
    cloudinary: 'Cloudinary',
    cms_label_prefix: 'PR 标签前缀',
    code: '代码字段',
    collapsed: '默认折叠',
    collection: '关联集合',
    collections: '集合列表',
    comment: '文件注释',
    commit_messages: '提交信息',
    config: '默认媒体配置',
    container: 'Blob 容器',
    contextWindow: '上下文窗口（忽略）',
    create: '新建时的提交信息',
    date_format: '日期存储格式',
    decimals: '坐标小数位',
    default: '默认值',
    defaultOperations: '默认转换操作',
    default_language: '默认代码语言',
    default_locale: '默认语言',
    default_localized: '各语言默认值',
    default_sort: '默认排序字段',
    delete: '删除时的提交信息',
    deleteMedia: '删除文件时的提交信息',
    depth: '目录层级',
    description: '描述',
    digitalocean_spaces: 'DigitalOcean Spaces',
    direct_publish: '直接发布',
    direction: '排序方向',
    display_fields: '显示字段',
    display_url: '站点跳转地址',
    divider: '作为分隔线',
    dropdown_threshold: '下拉框阈值',
    duplicate: '允许复制条目',
    editTools: '编辑工具（忽略）',
    editable: '允许修改文件名',
    editor: '编辑器',
    editor_components: '富文本组件',
    empty: '必须为空',
    enableAlpha: '保存透明度',
    encode_file_path: '路径 URL 编码',
    encoding: '编码',
    endpoint: '自定义端点',
    eq: '等于',
    exclude: '排除匹配项',
    extension: '文件扩展名',
    fallback_placeholders: '用默认语言填充占位',
    field: '字段',
    field_defaults: '字段默认选项',
    fields: '字段列表',
    file: '文件路径',
    filename_template: '文件名模板',
    files: '文件列表',
    filter: '条目筛选',
    filters: '筛选选项',
    folder: '目录',
    folders: '可选目录',
    force_path_style: '使用路径式 URL',
    format: '格式',
    frontmatter_delimiter: 'front matter 分隔符',
    gif: 'GIF 转换选项',
    graphql_api_root: 'GraphQL 地址',
    group: '分组字段',
    groups: '分组列表',
    gt: '大于',
    gte: '大于等于',
    heic: 'HEIC 转换选项',
    height: '最大高度',
    hide: '在界面隐藏',
    hint: '提示',
    hint_localized: '各语言提示',
    i18n: '多语言',
    icon: '图标',
    id: '模型 ID',
    identifier_field: '标题字段',
    imagekit: 'ImageKit',
    in: '属于',
    include_credentials: '携带凭据',
    indent_sequences: '缩进列表项',
    indent_size: '缩进宽度',
    indent_style: '缩进方式',
    index_file: '索引文件名',
    initial_locales: '初始语言',
    inline: '正文写入 front matter',
    input_timezone: '输入时区',
    jpeg: 'JPEG 转换选项',
    json: 'JSON 选项',
    jurisdiction: '区域',
    key: '排序字段名',
    key_label: '键列标题',
    keys: '输出字段名',
    label: '显示名称',
    label_localized: '各语言名称',
    label_singular: '单数名称',
    label_singular_localized: '各语言单数名称',
    lang: '语言',
    limit: '条目上限',
    linked_images: '关联图片',
    load_config_file: '加载配置文件',
    locales: '语言列表',
    localize_format: '本地化日期格式',
    logo: '图标',
    logo_url: '图标地址',
    logout_redirect_url: '退出后跳转地址',
    lowercase: '转为小写',
    lt: '小于',
    lte: '小于等于',
    map_key_field: '作为键的子字段',
    max: '最多项数',
    maxInputTokens: '输入 token 上限（忽略）',
    maxOutputTokens: '输出 token 上限',
    max_file_size: '单文件大小上限',
    maxlength: '文件名长度上限',
    media_folder: '资源目录',
    media_libraries: '媒体存储',
    media_library: '媒体存储（旧版）',
    meta: '嵌套条目元数据',
    metadata: '保存资源元数据',
    min: '最少项数',
    minimal: '紧凑编辑器',
    minimize_collapsed: '折叠整个列表',
    minlength: '最少字符数',
    modelOptions: '模型请求参数',
    models: '模型列表',
    modes: '编辑器模式',
    multiline: '允许多段落',
    multiple: '允许多个值',
    name: '名称',
    ne: '不等于',
    neon_object_storage: 'Neon 对象存储',
    nested: '嵌套条目',
    not_in: '不属于',
    omit_default_locale_from_file_path: '文件路径省略默认语言',
    omit_default_locale_from_preview_path: '预览路径省略默认语言',
    omit_empty_optional_fields: '省略空的可选字段',
    openAuthoring: '派生仓库提交信息',
    open_authoring: '开放协作',
    optimize: '优化图片',
    options: '选项',
    output: '数据输出',
    output_code_only: '只输出代码字符串',
    output_filename_only: '只输出文件名',
    output_utc: '转为 UTC',
    path: '条目路径',
    pattern: '匹配规则',
    permalink_field: '固定链接字段',
    picker_utc: '日期使用 UTC',
    png: 'PNG 转换选项',
    prefix: '前缀',
    preview: '显示预览',
    preview_context: '预览环境名称',
    preview_path: '预览地址模板',
    preview_path_date_field: '预览日期字段',
    private_config: '私有配置文件',
    project_id: '项目 ID',
    prompt_commit_messages: '提交前询问信息',
    providers: '图库来源',
    public_folder: '资源访问路径',
    public_url: '资源公开地址',
    publish: '显示发布控件',
    publish_mode: '发布模式',
    quality: '图片质量',
    quote: '引号',
    raster_image: '位图转换选项',
    read_only: '只读',
    readonly: '整个后台只读',
    reasoningEffortFormat: '推理参数格式',
    region: '区域',
    reorder: '允许拖动排序',
    repo: '仓库',
    requestHeaders: '请求头',
    required: '必填',
    richtext: '富文本默认选项',
    root: '保存到顶层',
    root_dir: '仓库根目录',
    sanitize_preview: '过滤预览 HTML',
    sanitize_replacement: '替换字符',
    scaleway_object_storage: 'Scaleway 对象存储',
    search_fields: '搜索字段',
    second_pane: '显示第二栏',
    select_folder: '选择文件夹',
    settings: '集成设置',
    show_in_header: '在页头显示图标',
    show_preview_links: '显示预览链接',
    signoff_commits: '添加签名',
    singletons: '单例文件',
    site_domain: '站点域名',
    site_url: '站点地址',
    skip_ci: '跳过 CI',
    slug: '文件名规则',
    slugify_filename: '重命名上传文件',
    sort_by: '关联排序',
    sortable_fields: '可排序字段',
    squash_merges: '压缩合并',
    src: '图标地址',
    stages: '审核阶段',
    statefulResponses: '有状态响应（忽略）',
    step: '步长',
    stock_assets: '图库素材',
    streaming: '流式响应（忽略）',
    structure: '文件结构',
    subfolders: '使用子目录',
    suffix: '后缀',
    summary: '折叠摘要',
    summary_fields: '摘要字段',
    supabase_storage: 'Supabase 存储',
    supportsReasoningEffort: '支持的推理强度',
    svg: 'SVG 转换选项',
    table_columns: '表格列',
    tags: '标签集合',
    template: '文件名模板',
    thinking: '思考模式',
    thumbnail: '缩略图字段',
    time_format: '时间存储格式',
    timezone: '时区',
    toolCalling: '工具调用（忽略）',
    transformations: '文件转换',
    transliterate_locale: '音译规则语言',
    trim: '去除首尾替换字符',
    type: '类型',
    typeKey: '类型字段名',
    types: '对象类型',
    unique: '值唯一',
    update: '更新时的提交信息',
    updateMedia: '更新文件时的提交信息',
    uploadMedia: '上传文件时的提交信息',
    uploadcare: 'Uploadcare',
    url: '模型地址',
    url_endpoint: '服务地址',
    use_b32_encoding: '使用 Base32 编码',
    use_emoji_autocomplete: 'emoji 自动补全',
    use_markdown_shortcuts: 'Markdown 快捷输入',
    use_transformations: '输出转换参数',
    value: '值',
    value_field: '值字段',
    value_label: '值列标题',
    value_type: '值类型',
    values: '匹配值',
    vendor: '服务商',
    view_filters: '视图筛选',
    view_groups: '视图分组',
    vision: '视觉（忽略）',
    webp: 'WebP 转换选项',
    widget: '字段类型',
    width: '最大宽度',
    wrap: '自动换行',
    yaml: 'YAML 选项',
    zeroDataRetentionEnabled: '零数据保留（忽略）',
    zoom: '默认缩放',
  };

  // 下拉框里的取值 → 中文（只影响显示，保存的仍是英文值）
  const VALUE_ZH = {
    Ascending: '升序',
    Descending: '降序',
    ascending: '升序',
    descending: '降序',
    LineString: '线',
    None: '无',
    Point: '点',
    Polygon: '多边形',
    additions: '附加服务',
    align: '对齐',
    ascii: 'ASCII',
    bold: '加粗',
    boolean: '布尔值',
    'bulleted-list': '无序列表',
    'chat-completions': 'Chat Completions',
    code: '代码',
    collection: '集合',
    color: '颜色',
    compute: '计算',
    create: '新建',
    customendpoint: '自定义端点',
    date: '日期',
    datetime: '日期时间',
    'datetime-local': '本地日期时间',
    default: '默认',
    double: '双精度',
    draft: '草稿',
    editorial_workflow: '审核流程',
    email: '邮箱',
    entry: '条目',
    eu: '欧盟',
    fedramp: 'FedRAMP',
    field: '字段',
    file: '文件',
    float: '浮点数',
    'float/string': '浮点数或字符串',
    global: '全局',
    'heading-one': '一级标题',
    'heading-two': '二级标题',
    'heading-three': '三级标题',
    'heading-four': '四级标题',
    'heading-five': '五级标题',
    'heading-six': '六级标题',
    hidden: '隐藏',
    high: '高',
    html: 'HTML',
    image: '图片',
    int: '整数',
    'int/string': '整数或字符串',
    italic: '斜体',
    keyvalue: '键值对',
    link: '链接',
    list: '列表',
    local: '本地',
    low: '低',
    map: '映射',
    markdown: 'Markdown',
    max: '最大',
    medium: '中',
    messages: 'Messages',
    minimal: '紧凑',
    multiple_files: '多文件',
    multiple_folders: '多文件夹',
    multiple_root_folders: '多根文件夹',
    none: '无',
    number: '数字',
    'numbered-list': '有序列表',
    oauth: 'OAuth',
    object: '对象',
    pending_publish: '待发布',
    pending_review: '待审核',
    pkce: 'PKCE',
    preview: '预览',
    public_repo: '公开仓库',
    quote: '引用',
    raw: '纯文本',
    relation: '关联',
    repo: '仓库',
    responses: 'Responses',
    rich_text: '富文本',
    richtext: '富文本',
    select: '下拉选择',
    simple: '简单',
    single: '单个',
    single_file: '单文件',
    single_file_default_root: '单文件（默认根目录）',
    space: '空格',
    strikethrough: '删除线',
    string: '字符串',
    tab: '制表符',
    'task-list': '任务列表',
    text: '文本',
    time: '时间',
    token: '访问令牌',
    underline: '下划线',
    unicode: 'Unicode',
    update: '更新',
    url: 'URL',
    utc: 'UTC',
    uuid: 'UUID',
    workflow: '工作流',
    xhigh: '极高',
    yaml: 'YAML',
    yml: 'YAML',
    json: 'JSON',
    toml: 'TOML',
    frontmatter: 'front matter（文件头）',
    md: 'Markdown',
    mdx: 'MDX',
    asc: '升序',
    desc: '降序',
    true: '是',
    false: '否',
  };

  const onConfigPage = () =>
    /(^|\/)config(\/|$)/.test(location.hash.replace(/^#/, ''));

  const isChinese = () => {
    try {
      const { locale } = JSON.parse(
        localStorage.getItem('sveltia-cms.prefs') || '{}',
      );
      return !locale || locale === 'zh-CN' || locale.startsWith('zh');
    } catch {
      return true;
    }
  };

  const setZh = (el, text) => {
    if (el && text && el.getAttribute(ATTR) !== text) {
      el.setAttribute(ATTR, text);
    }
  };

  const clearZh = (el) => {
    if (el && el.hasAttribute(ATTR)) el.removeAttribute(ATTR);
  };

  const cleanKey = (text) =>
    (text || '').replace(/\s*\*+\s*$/, '').replace(/\s+/g, ' ').trim();

  const apply = () => {
    if (!onConfigPage()) return;

    if (!isChinese()) {
      document.querySelectorAll(`[${ATTR}]`).forEach(clearZh);
      return;
    }

    document.querySelectorAll('code[id$="-label"]').forEach((el) => {
      const zh = KEY_ZH[cleanKey(el.textContent)];
      if (zh) setZh(el, zh);
      else clearZh(el);
    });

    document.querySelectorAll('button[id$="-header"]').forEach((el) => {
      const text = (el.textContent || '')
        .replace(/\b(expand_more|expand_less)\b/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      const zh = KEY_ZH[cleanKey(text)];
      if (zh) setZh(el, zh);
      else clearZh(el);
    });

    // 下拉框当前选中的值
    document.querySelectorAll('[role="combobox"] .label').forEach((el) => {
      const zh = VALUE_ZH[cleanKey(el.textContent)];
      if (zh) setZh(el, zh);
      else clearZh(el);
    });

    // 下拉框展开后的选项
    document.querySelectorAll('[role="option"]').forEach((option) => {
      const label = option.querySelector('.label');
      if (!label) return;
      const zh = VALUE_ZH[option.getAttribute('data-value')];
      if (zh) setZh(label, zh);
      else clearZh(label);
    });
  };

  const installStyle = () => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      [data-cba-zh]::after {
        content: "· " attr(data-cba-zh);
        margin-left: 5px;
        font-family: "CBA Sans", "Source Sans 3", system-ui, sans-serif;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0;
        white-space: nowrap;
        opacity: 0.7;
      }
      code[data-cba-zh]::after {
        font-family: "CBA Sans", "Source Sans 3", system-ui, sans-serif;
      }

      /* 下拉框里中文放前面、英文值放后面，避免换行把控件撑高 */
      [role="combobox"] .label[data-cba-zh],
      [role="option"] .label[data-cba-zh] {
        display: flex;
        align-items: baseline;
        gap: 4px;
        min-width: 0;
        overflow: hidden;
      }
      [role="combobox"] .label[data-cba-zh]::after,
      [role="option"] .label[data-cba-zh]::after {
        content: none;
      }
      [role="combobox"] .label[data-cba-zh]::before,
      [role="option"] .label[data-cba-zh]::before {
        content: attr(data-cba-zh);
        white-space: nowrap;
        font-family: "CBA Sans", "Source Sans 3", system-ui, sans-serif;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0;
        opacity: 0.85;
      }
      [role="combobox"] .label[data-cba-zh] > .truncated-text,
      [role="option"] .label[data-cba-zh] > .truncated-text {
        min-width: 0;
        flex: 0 1 auto;
      }
    `;
    document.head.append(style);
  };

  let scheduled = false;
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      apply();
    }, 100);
  };

  const start = () => {
    installStyle();
    apply();
    new MutationObserver(schedule).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    window.addEventListener('hashchange', schedule);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
